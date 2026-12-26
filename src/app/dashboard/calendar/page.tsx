import Link from "next/link";
import { ChevronLeft, ChevronRight, Printer } from "lucide-react";
import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { requireAdvocate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { withSerialNumbers } from "@/lib/cases";
import {
  formatDateDDMMYYYY,
  formatNum,
  getDhakaTodayISO,
  isoToUtcDate,
  utcDateToISO,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

const BN_DAYS = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"];
const EN_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAdvocate();
  const sp = await searchParams;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const todayISO = getDhakaTodayISO();
  const selectedDateISO =
    typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date)
      ? sp.date
      : todayISO;
  const view = sp.view === "day" ? "day" : "month";

  const [yStr, mStr] = selectedDateISO.split("-");
  const year = Number(yStr);
  const month = Number(mStr); // 1..12

  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 0));
  const daysInMonth = monthEnd.getUTCDate();
  const startWeekday = monthStart.getUTCDay();

  const prevMonthDate = new Date(Date.UTC(year, month - 2, 1));
  const nextMonthDate = new Date(Date.UTC(year, month, 1));
  const prevMonthISO = utcDateToISO(prevMonthDate);
  const nextMonthISO = utcDateToISO(nextMonthDate);

  const monthCases = await prisma.case.findMany({
    where: {
      advocateId: session.advocateProfile.id,
      archivedAt: null,
      nextDate: { gte: monthStart, lte: monthEnd },
    },
    include: {
      court: { select: { nameBn: true, nameEn: true } },
      caseType: { select: { code: true } },
    },
  });

  const countByDate = new Map<string, number>();
  for (const c of monthCases) {
    if (!c.nextDate) continue;
    const key = utcDateToISO(c.nextDate);
    countByDate.set(key, (countByDate.get(key) ?? 0) + 1);
  }

  const dayCases = withSerialNumbers(
    monthCases.filter((c) => c.nextDate && utcDateToISO(c.nextDate) === selectedDateISO)
  );

  const monthLabel = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(monthStart);

  const cells: Array<{ day: number | null; iso?: string }> = [];
  for (let i = 0; i < startWeekday; i++) cells.push({ day: null });
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({ day: d, iso });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">{t.nav.calendar}</h1>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/dashboard/calendar?view=month&date=${selectedDateISO}`}
            className={view === "month" ? "btn-primary !py-1.5 !text-xs" : "btn-secondary !py-1.5 !text-xs"}
          >
            {t.dashboard.monthView}
          </Link>
          <Link
            href={`/dashboard/calendar?view=day&date=${selectedDateISO}`}
            className={view === "day" ? "btn-primary !py-1.5 !text-xs" : "btn-secondary !py-1.5 !text-xs"}
          >
            {t.dashboard.dayView}
          </Link>
          <Link
            href={`/dashboard/cases/print?date=${selectedDateISO}`}
            className="btn-secondary !py-1.5 !text-xs"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            {t.common.print} / PDF
          </Link>
        </div>
      </div>

      {view === "month" && (
        <section className="card p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <Link
              href={`/dashboard/calendar?view=month&date=${prevMonthISO}`}
              className="btn-secondary !p-2"
              aria-label={t.common.previous}
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <h2 className="text-base font-bold text-slate-900">{monthLabel}</h2>
            <Link
              href={`/dashboard/calendar?view=month&date=${nextMonthISO}`}
              className="btn-secondary !p-2"
              aria-label={t.common.next}
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500">
            {(locale === "bn" ? BN_DAYS : EN_DAYS).map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((cell, idx) => {
              if (!cell.day || !cell.iso) {
                return <div key={`empty-${idx}`} className="h-14 rounded-lg bg-slate-50/60 sm:h-16" />;
              }
              const cnt = countByDate.get(cell.iso) ?? 0;
              const isSelected = cell.iso === selectedDateISO;
              const isToday = cell.iso === todayISO;
              return (
                <Link
                  key={cell.iso}
                  href={`/dashboard/calendar?view=month&date=${cell.iso}`}
                  className={`flex h-14 flex-col items-center justify-between rounded-lg border p-1.5 text-xs transition sm:h-16 ${
                    isSelected
                      ? "border-civic-700 bg-civic-700 font-bold text-white"
                      : isToday
                      ? "border-civic-400 bg-civic-50 text-civic-950"
                      : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  <span>{formatNum(cell.day, locale)}</span>
                  {cnt > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        isSelected
                          ? "bg-white text-civic-800"
                          : "bg-civic-100 text-civic-900"
                      }`}
                    >
                      {formatNum(cnt, locale)}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            {formatDateDDMMYYYY(isoToUtcDate(selectedDateISO), locale, { isDateOnly: true })} —{" "}
            {formatNum(dayCases.length, locale)} {t.nav.cases}
          </h2>
          <a
            href={`/api/cases/export/pdf?date=${selectedDateISO}&lang=${locale}`}
            className="btn-primary !py-1.5 !text-xs"
          >
            {t.common.exportPdf}
          </a>
        </div>

        {dayCases.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2">{t.case.serialNo}</th>
                  <th className="px-3 py-2">{t.case.caseType}</th>
                  <th className="px-3 py-2">{t.case.court}</th>
                  <th className="px-3 py-2">{t.case.parties}</th>
                  <th className="px-3 py-2">{t.case.previousDate}</th>
                  <th className="px-3 py-2">{t.case.nextStage}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dayCases.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2.5 font-semibold">
                      {formatNum(c.serialNo, locale)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <Link
                        href={`/dashboard/cases/${c.id}`}
                        className="font-semibold text-civic-700 hover:underline"
                      >
                        {c.caseType.code} {c.caseNumber}/{c.caseYear}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5">
                      {pickLocalized(locale, c.court.nameBn, c.court.nameEn)}
                    </td>
                    <td className="px-3 py-2.5">
                      {c.partyOneShortName} vs {c.partyTwoShortName}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {formatDateDDMMYYYY(c.previousDate, locale, { isDateOnly: true })}
                    </td>
                    <td className="px-3 py-2.5">{c.nextStage || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
