/**
 * [বাংলা নোট] বাংলাদেশ সময় (`Asia/Dhaka`), `DD/MM/YYYY` তারিখ ফরম্যাট, বাংলা সংখ্যা রূপান্তর, মোবাইল নম্বর নরম্যালাইজেশন ও নিরাপদ CSV/URL হেল্পার।
 */

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const BD_TIMEZONE = "Asia/Dhaka";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatNum(input: string | number, locale: "bn" | "en"): string {
  return locale === "bn" ? toBanglaDigits(input) : String(input);
}

/**
 * Returns today's calendar date string `YYYY-MM-DD` in Asia/Dhaka timezone.
 */
export function getDhakaTodayISO(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: BD_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(now); // YYYY-MM-DD
}

/**
 * Returns tomorrow's calendar date string `YYYY-MM-DD` in Asia/Dhaka timezone.
 */
export function getDhakaOffsetDateISO(offsetDays: number, baseDate?: string): string {
  const iso = baseDate ?? getDhakaTodayISO();
  const d = isoToUtcDate(iso);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return utcDateToISO(d);
}

/**
 * Parses a calendar date `YYYY-MM-DD` as a UTC midnight Date suitable for Prisma @db.Date columns.
 */
export function isoToUtcDate(iso: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) {
    throw new Error(`Invalid date format (expected YYYY-MM-DD): ${iso}`);
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date: ${iso}`);
  }
  return dt;
}

/**
 * Formats a Prisma @db.Date (UTC midnight) back to `YYYY-MM-DD`.
 */
export function utcDateToISO(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Formats a date as DD/MM/YYYY (Asia/Dhaka for timestamps; UTC calendar date for @db.Date).
 */
export function formatDateDDMMYYYY(
  date: Date | string | null | undefined,
  locale: "bn" | "en" = "bn",
  options?: { isDateOnly?: boolean }
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";

  let dd: string;
  let mm: string;
  let yyyy: string;

  if (options?.isDateOnly) {
    dd = String(d.getUTCDate()).padStart(2, "0");
    mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    yyyy = String(d.getUTCFullYear());
  } else {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: BD_TIMEZONE,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).formatToParts(d);
    dd = parts.find((p) => p.type === "day")?.value ?? "01";
    mm = parts.find((p) => p.type === "month")?.value ?? "01";
    yyyy = parts.find((p) => p.type === "year")?.value ?? "1970";
  }

  const out = `${dd}/${mm}/${yyyy}`;
  return locale === "bn" ? toBanglaDigits(out) : out;
}

export function formatDateTimeDhaka(
  date: Date | string | null | undefined,
  locale: "bn" | "en" = "bn"
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  const datePart = formatDateDDMMYYYY(d, locale);
  const timeStr = new Intl.DateTimeFormat("en-GB", {
    timeZone: BD_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
  return `${datePart}, ${locale === "bn" ? toBanglaDigits(timeStr) : timeStr}`;
}

export function normalizeCaseNumber(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, "").replace(/[^a-z0-9\u0980-\u09ff/-]/g, "");
}

/**
 * Normalizes Bangladesh mobile numbers to E.164 format (+8801XXXXXXXXX).
 */
export function normalizeBdMobile(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "");
  let clean = digits;
  if (clean.startsWith("+8801") && clean.length === 14) {
    return clean;
  }
  if (clean.startsWith("8801") && clean.length === 13) {
    return `+${clean}`;
  }
  if (clean.startsWith("01") && clean.length === 11) {
    return `+88${clean}`;
  }
  if (/^1[3-9]\d{8}$/.test(clean)) {
    return `+880${clean}`;
  }
  return null;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.protocol === "https:" || u.protocol === "http:") {
      return u.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function csvEscape(value: unknown): string {
  const s = value == null ? "" : String(value);
  // Mitigate spreadsheet formula injection (=, +, -, @)
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}
