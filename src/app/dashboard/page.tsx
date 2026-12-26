import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, CalendarDays, Plus, Printer } from "lucide-react";
import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getAdvocateWarnings, withSerialNumbers } from "@/lib/cases";
import {
  formatDateDDMMYYYY,
  formatNum,
  getDhakaOffsetDateISO,
  getDhakaTodayISO,
  isoToUtcDate,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardHomePage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (!session.advocateProfile) {
    if (session.role === "ADMIN") redirect("/admin");
    redirect("/auth/register");
  }
  const advocateProfile = session.advocateProfile;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const todayISO = getDhakaTodayISO();
  const tomorrowISO = getDhakaOffsetDateISO(1, todayISO);

  const [todayRaw, tomorrowCount, warnings] = await Promise.all([
    prisma.case.findMany({
      where: {
        advocateId: advocateProfile.id,
        archivedAt: null,
        status: "OPEN",
        nextDate: isoToUtcDate(todayISO),
      },
      include: {
        court: { select: { nameBn: true, nameEn: true } },
        caseType: { select: { code: true } },
      },
    }),
    prisma.case.count({
      where: {
        advocateId: advocateProfile.id,
        archivedAt: null,
        status: "OPEN",
        nextDate: isoToUtcDate(tomorrowISO),
      },
    }),
    getAdvocateWarnings(advocateProfile.id),
  ]);

  const todayCases = withSerialNumbers(todayRaw);
  const totalWarnings =
    warnings.duplicates.length + warnings.clashes.length + warnings.overdue.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t.dashboard.welcome},{" "}
            {pickLocalized(
              locale,
              advocateProfile.fullNameBn,
              advocateProfile.fullNameEn
            )}
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            {formatDateDDMMYYYY(isoToUtcDate(todayISO), locale, { isDateOnly: true })} •{" "}
            {t.common.timezoneLabel}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/dashboard/cases/print?date=${todayISO}`} className="btn-secondary">
            <Printer className="h-4 w-4" aria-hidden="true" />
            {t.common.print} / PDF
          </Link>
          <Link href="/dashboard/cases/new" className="btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t.case.addCase}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500">{t.dashboard.todayHearings}</p>
          <p className="mt-1 text-3xl font-bold text-civic-900">
            {formatNum(todayCases.length, locale)}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500">{t.dashboard.tomorrowReminders}</p>
          <p className="mt-1 text-3xl font-bold text-civic-900">
            {formatNum(tomorrowCount, locale)}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium text-slate-500">{t.dashboard.activeWarnings}</p>
          <p className="mt-1 text-3xl font-bold text-amber-700">
            {formatNum(totalWarnings, locale)}
          </p>
        </div>
      </div>

      {totalWarnings > 0 && (
        <section className="card border-amber-200 bg-amber-50/60 p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
            {t.dashboard.activeWarnings}
          </h2>
          <ul className="mt-3 space-y-2 text-xs text-amber-950">
            {warnings.duplicates.map((d) => (
              <li key={d.key}>
                <strong>{t.case.warningDuplicate}:</strong> {d.label} (
                {pickLocalized(locale, d.courtNameBn, d.courtNameEn)})
              </li>
            ))}
            {warnings.clashes.map((cl) => (
              <li key={cl.date}>
                <strong>{t.case.warningClash}:</strong>{" "}
                <Link
                  href={`/dashboard/calendar?date=${cl.date}`}
                  className="underline hover:text-amber-800"
                >
                  {formatDateDDMMYYYY(isoToUtcDate(cl.date), locale, { isDateOnly: true })} (
                  {formatNum(cl.count, locale)})
                </Link>
              </li>
            ))}
            {warnings.overdue.map((o) => (
              <li key={o.id}>
                <strong>{t.case.warningOverdue}:</strong>{" "}
                <Link
                  href={`/dashboard/cases/${o.id}`}
                  className="underline hover:text-amber-800"
                >
                  {o.caseNumber}/{o.caseYear} —{" "}
                  {pickLocalized(locale, o.courtNameBn, o.courtNameEn)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <CalendarDays className="h-4 w-4 text-civic-700" aria-hidden="true" />
            {t.dashboard.todayHearings}
          </h2>
          <Link href="/dashboard/calendar" className="text-xs font-semibold text-civic-700 hover:underline">
            {t.nav.calendar} →
          </Link>
        </div>

        {todayCases.length === 0 ? (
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
                  <th className="px-3 py-2">{t.case.nextStage}</th>
                  <th className="px-3 py-2">{t.common.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {todayCases.map((c) => (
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
                    <td className="px-3 py-2.5">{c.nextStage || "—"}</td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`badge ${
                          c.isPublic ? "bg-civic-50 text-civic-800" : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {c.isPublic ? t.case.publicLabel : t.case.privateLabel}
                      </span>
                    </td>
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
