/**
 * [বাংলা নোট] হেডলেস Chromium (HarfBuzz) দিয়ে সঠিক বাংলা যুক্তাক্ষরসহ দৈনিক কজ লিস্টের PDF তৈরি। সার্ভারলেসে Chromium না থাকলে ব্রাউজার Print → Save as PDF ব্যবহার করা হয়।
 */

import fs from "fs";
import { chromium } from "playwright-core";
import type { AppLocale } from "@/i18n";
import { formatDateDDMMYYYY, formatNum } from "./utils";

export interface PdfCaseRow {
  serialNo: number;
  caseLabel: string;
  courtName: string;
  parties: string;
  sideLabel: string;
  previousDate: Date | null;
  previousStage: string | null;
  nextStage: string | null;
  isPublic: boolean;
  privateNotes: string | null;
}

function escapeHtml(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function findChromiumExecutable(): string | undefined {
  const configured = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  if (configured && fs.existsSync(configured)) return configured;

  const candidates = [
    // Windows Chrome / Edge
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    // Linux Chromium / Chrome
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    // macOS Chrome
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

export function buildDailyCauseListHtml(params: {
  locale: AppLocale;
  advocateName: string;
  dateISO: string;
  rows: PdfCaseRow[];
  includeNotes: boolean;
}): string {
  const { locale, advocateName, dateISO, rows, includeNotes } = params;
  const isBn = locale === "bn";
  const dateDisplay = formatDateDDMMYYYY(new Date(`${dateISO}T00:00:00Z`), locale, {
    isDateOnly: true,
  });

  const title = isBn ? "দৈনিক কজ লিস্ট (কেস ডায়েরি)" : "Daily Cause List (Case Diary)";
  const colSerial = isBn ? "ক্রমিক" : "SL";
  const colCase = isBn ? "মামলার বিবরণ" : "Case";
  const colCourt = isBn ? "আদালত" : "Court";
  const colParties = isBn ? "পক্ষদ্বয় ও প্রতিনিধিত্ব" : "Parties & Side";
  const colPrev = isBn ? "পূর্ববর্তী তারিখ / পর্যায়" : "Previous Date / Stage";
  const colStage = isBn ? "ধার্য পর্যায়" : "Stage Fixed";
  const colNotes = isBn ? "ব্যক্তিগত নোট" : "Private Notes";
  const privacyTag = isBn ? "ব্যক্তিগত" : "Private";
  const publicTag = isBn ? "প্রকাশিত" : "Public";
  const emptyText = isBn
    ? "এই তারিখে কোনো মামলা তালিকাভুক্ত নেই।"
    : "No cases listed for this date.";
  const footerNote = isBn
    ? "বাংলাদেশ সময় (Asia/Dhaka) • শুধুমাত্র সংশ্লিষ্ট আইনজীবীর ব্যবহারের জন্য"
    : "Bangladesh Time (Asia/Dhaka) • Generated for the advocate's diary";

  const rowsHtml =
    rows.length === 0
      ? `<tr><td colspan="${includeNotes ? 7 : 6}" class="empty">${escapeHtml(emptyText)}</td></tr>`
      : rows
          .map(
            (r) => `
          <tr>
            <td class="num">${escapeHtml(formatNum(r.serialNo, locale))}</td>
            <td>
              <strong>${escapeHtml(r.caseLabel)}</strong><br />
              <span class="badge ${r.isPublic ? "pub" : "priv"}">${escapeHtml(r.isPublic ? publicTag : privacyTag)}</span>
            </td>
            <td>${escapeHtml(r.courtName)}</td>
            <td>
              ${escapeHtml(r.parties)}<br />
              <span class="muted">${escapeHtml(r.sideLabel)}</span>
            </td>
            <td>
              ${escapeHtml(formatDateDDMMYYYY(r.previousDate, locale, { isDateOnly: true }))}
              ${r.previousStage ? `<br /><span class="muted">${escapeHtml(r.previousStage)}</span>` : ""}
            </td>
            <td>${escapeHtml(r.nextStage || "—")}</td>
            ${includeNotes ? `<td class="notes">${escapeHtml(r.privateNotes || "—")}</td>` : ""}
          </tr>`
          )
          .join("");

  return `<!DOCTYPE html>
<html lang="${isBn ? "bn" : "en"}">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)} - ${escapeHtml(dateDisplay)}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&family=Inter:wght@400;600;700&display=swap');
    @page { size: A4 landscape; margin: 14mm 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Noto Sans Bengali", "Nirmala UI", "Vrinda", "SolaimanLipi", "Inter", sans-serif;
      color: #0f172a;
      font-size: 11px;
      line-height: 1.45;
      margin: 0;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 2px solid #1d4237;
      padding-bottom: 8px;
      margin-bottom: 12px;
    }
    h1 { margin: 0 0 2px; font-size: 18px; color: #18372e; }
    .sub { margin: 0; color: #475569; font-size: 12px; }
    .date-box { text-align: right; font-size: 13px; font-weight: 700; color: #18372e; }
    table { width: 100%; border-collapse: collapse; }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 6px 8px;
      vertical-align: top;
      text-align: left;
    }
    th {
      background: #f0f7f4;
      color: #18372e;
      font-weight: 700;
      font-size: 10.5px;
    }
    .num { width: 42px; text-align: center; font-weight: 600; }
    .muted { color: #475569; font-size: 10px; }
    .notes { max-width: 180px; white-space: pre-wrap; font-size: 10px; }
    .badge {
      display: inline-block;
      margin-top: 2px;
      padding: 1px 5px;
      border-radius: 3px;
      font-size: 9px;
      font-weight: 600;
    }
    .badge.priv { background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; }
    .badge.pub { background: #daece4; color: #18372e; border: 1px solid #89beaa; }
    .empty { text-align: center; padding: 24px; color: #64748b; }
    .footer {
      margin-top: 12px;
      font-size: 9.5px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(title)}</h1>
      <p class="sub">${escapeHtml(advocateName)}</p>
    </div>
    <div class="date-box">${escapeHtml(dateDisplay)}</div>
  </div>
  <table>
    <thead>
      <tr>
        <th class="num">${escapeHtml(colSerial)}</th>
        <th>${escapeHtml(colCase)}</th>
        <th>${escapeHtml(colCourt)}</th>
        <th>${escapeHtml(colParties)}</th>
        <th>${escapeHtml(colPrev)}</th>
        <th>${escapeHtml(colStage)}</th>
        ${includeNotes ? `<th>${escapeHtml(colNotes)}</th>` : ""}
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="footer">
    <span>${escapeHtml(footerNote)}</span>
    <span>${escapeHtml(isBn ? "মোট মামলা" : "Total Cases")}: ${escapeHtml(formatNum(rows.length, locale))}</span>
  </div>
</body>
</html>`;
}

/**
 * Renders HTML containing Unicode Bangla to PDF using headless Chromium (HarfBuzz shaping).
 */
export async function renderHtmlToPdfBuffer(html: string): Promise<Buffer> {
  const executablePath = findChromiumExecutable();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.setContent(html, { waitUntil: "networkidle", timeout: 15000 }).catch(async () => {
      await page.setContent(html, { waitUntil: "load" });
    });
    const pdf = await page.pdf({
      format: "A4",
      landscape: true,
      printBackground: true,
      margin: { top: "10mm", right: "10mm", bottom: "12mm", left: "10mm" },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
