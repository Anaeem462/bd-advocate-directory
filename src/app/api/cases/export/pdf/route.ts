import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdvocate } from "@/lib/auth";
import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { withSerialNumbers } from "@/lib/cases";
import { buildDailyCauseListHtml, renderHtmlToPdfBuffer } from "@/lib/pdf";
import { getDhakaTodayISO, isoToUtcDate } from "@/lib/utils";
import { handleApiError, jsonError } from "@/lib/api-helpers";

export async function GET(request: Request) {
  try {
    const session = await requireAdvocate();
    const { searchParams } = new URL(request.url);
    const dateISO = searchParams.get("date") || getDhakaTodayISO();
    const includeNotes = searchParams.get("notes") !== "false";

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
      return jsonError("Invalid date parameter (expected YYYY-MM-DD)", 400);
    }

    const locale =
      searchParams.get("lang") === "en"
        ? "en"
        : searchParams.get("lang") === "bn"
        ? "bn"
        : await getServerLocale();
    const t = getDictionary(locale);

    const rawCases = await prisma.case.findMany({
      where: {
        advocateId: session.advocateProfile.id,
        archivedAt: null,
        nextDate: isoToUtcDate(dateISO),
      },
      include: {
        court: { select: { nameBn: true, nameEn: true } },
        caseType: { select: { code: true, nameBn: true, nameEn: true } },
      },
    });

    const ordered = withSerialNumbers(rawCases);
    const html = buildDailyCauseListHtml({
      locale,
      advocateName: pickLocalized(
        locale,
        session.advocateProfile.fullNameBn,
        session.advocateProfile.fullNameEn
      ),
      dateISO,
      includeNotes,
      rows: ordered.map((c) => ({
        serialNo: c.serialNo,
        caseLabel: `${c.caseType.code} ${c.caseNumber}/${c.caseYear}`,
        courtName: pickLocalized(locale, c.court.nameBn, c.court.nameEn),
        parties: `${c.partyOneShortName} vs ${c.partyTwoShortName}`,
        sideLabel: t.case.sides[c.sideRepresented],
        previousDate: c.previousDate,
        previousStage: c.previousStage,
        nextStage: c.nextStage,
        isPublic: c.isPublic,
        privateNotes: c.privateNotes,
      })),
    });

    try {
      const pdf = await renderHtmlToPdfBuffer(html);
      return new NextResponse(new Uint8Array(pdf), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="cause-list-${dateISO}.pdf"`,
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch (pdfErr) {
      console.warn("[pdf-export] Headless Chromium unavailable in this runtime:", pdfErr);
      return jsonError(
        locale === "bn"
          ? "এই সার্ভারলেস পরিবেশে স্বয়ংক্রিয় Chromium PDF ইঞ্জিন চালু নেই। অনুগ্রহ করে প্রিন্ট পেজ থেকে ব্রাউজারের ‘Print → Save as PDF’ ব্যবহার করুন (সম্পূর্ণ বাংলা ফন্টসহ সঠিক PDF পাবেন)।"
          : "Headless Chromium PDF rendering is unavailable in this serverless runtime. Please use the Print page and choose 'Save as PDF' in your browser for accurate Unicode Bangla output.",
        503
      );
    }
  } catch (err) {
    return handleApiError(err);
  }
}
