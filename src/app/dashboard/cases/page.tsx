import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Plus } from "lucide-react";
import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { requireAdvocate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateDDMMYYYY, formatNum, isoToUtcDate, normalizeCaseNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardCasesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requireAdvocate();
  const sp = await searchParams;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const archived = sp.archived === "true";
  const date = typeof sp.date === "string" ? sp.date : "";
  const from = typeof sp.from === "string" ? sp.from : "";
  const to = typeof sp.to === "string" ? sp.to : "";
  const party = typeof sp.party === "string" ? sp.party.trim() : "";
  const caseTypeId = typeof sp.caseTypeId === "string" ? sp.caseTypeId : "";
  const caseNumber = typeof sp.caseNumber === "string" ? sp.caseNumber.trim() : "";
  const caseYear = Number(typeof sp.caseYear === "string" ? sp.caseYear : 0);
  const courtId = typeof sp.courtId === "string" ? sp.courtId : "";

  const filters: Prisma.CaseWhereInput[] = [
    { advocateId: session.advocateProfile.id },
    archived ? { archivedAt: { not: null } } : { archivedAt: null },
  ];
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) filters.push({ nextDate: isoToUtcDate(date) });
  else if ((from && /^\d{4}-\d{2}-\d{2}$/.test(from)) || (to && /^\d{4}-\d{2}-\d{2}$/.test(to))) {
    filters.push({
      nextDate: {
        ...(from && /^\d{4}-\d{2}-\d{2}$/.test(from) ? { gte: isoToUtcDate(from) } : {}),
        ...(to && /^\d{4}-\d{2}-\d{2}$/.test(to) ? { lte: isoToUtcDate(to) } : {}),
      },
    });
  }
  if (party) {
    filters.push({
      OR: [
        { partyOneShortName: { contains: party, mode: "insensitive" } },
        { partyTwoShortName: { contains: party, mode: "insensitive" } },
      ],
    });
  }
  if (caseTypeId) filters.push({ caseTypeId });
  if (courtId) filters.push({ courtId });
  if (caseYear >= 1947 && caseYear <= 2100) filters.push({ caseYear });
  if (caseNumber) {
    filters.push({
      caseNumberNorm: { contains: normalizeCaseNumber(caseNumber), mode: "insensitive" },
    });
  }

  const [cases, courts, caseTypes] = await Promise.all([
    prisma.case.findMany({
      where: { AND: filters },
      include: {
        court: { select: { nameBn: true, nameEn: true } },
        caseType: { select: { code: true } },
        _count: { select: { hearings: true } },
      },
      orderBy: [{ nextDate: "asc" }, { createdAt: "desc" }],
    }),
    prisma.court.findMany({ where: { isActive: true }, orderBy: { nameEn: "asc" } }),
    prisma.caseType.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-slate-900">{t.nav.cases}</h1>
          <span className="badge bg-civic-50 text-civic-800">{formatNum(cases.length, locale)}</span>
        </div>
        <div className="flex gap-2">
          <Link
            href={archived ? "/dashboard/cases" : "/dashboard/cases?archived=true"}
            className="btn-secondary !py-2 !text-xs"
          >
            {archived ? t.case.active : t.case.archived}
          </Link>
          <Link href="/dashboard/cases/new" className="btn-primary !py-2 !text-xs">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t.case.addCase}
          </Link>
        </div>
      </div>

      <form method="GET" className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        {archived && <input type="hidden" name="archived" value="true" />}
        <div>
          <label className="label-text !text-xs">{t.case.nextDate}</label>
          <input type="date" name="date" defaultValue={date} className="input-field !py-2" />
        </div>
        <div>
          <label className="label-text !text-xs">From</label>
          <input type="date" name="from" defaultValue={from} className="input-field !py-2" />
        </div>
        <div>
          <label className="label-text !text-xs">To</label>
          <input type="date" name="to" defaultValue={to} className="input-field !py-2" />
        </div>
        <div>
          <label className="label-text !text-xs">{t.case.parties}</label>
          <input name="party" defaultValue={party} className="input-field !py-2" />
        </div>
        <div>
          <label className="label-text !text-xs">{t.case.caseType}</label>
          <select name="caseTypeId" defaultValue={caseTypeId} className="input-field !py-2">
            <option value="">{t.common.all}</option>
            {caseTypes.map((ct) => (
              <option key={ct.id} value={ct.id}>
                {ct.code} — {pickLocalized(locale, ct.nameBn, ct.nameEn)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-text !text-xs">{t.case.caseNumber}</label>
          <input name="caseNumber" defaultValue={caseNumber} className="input-field !py-2" />
        </div>
        <div>
          <label className="label-text !text-xs">{t.case.year}</label>
          <input name="caseYear" type="number" defaultValue={caseYear || ""} className="input-field !py-2" />
        </div>
        <div>
          <label className="label-text !text-xs">{t.case.court}</label>
          <select name="courtId" defaultValue={courtId} className="input-field !py-2">
            <option value="">{t.common.all}</option>
            {courts.map((c) => (
              <option key={c.id} value={c.id}>
                {pickLocalized(locale, c.nameBn, c.nameEn)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
          <Link href={archived ? "/dashboard/cases?archived=true" : "/dashboard/cases"} className="btn-secondary !py-1.5 !text-xs">
            {t.common.reset}
          </Link>
          <button type="submit" className="btn-primary !py-1.5 !text-xs">
            {t.common.search}
          </button>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3">{t.case.caseType}</th>
              <th className="px-4 py-3">{t.case.court}</th>
              <th className="px-4 py-3">{t.case.parties}</th>
              <th className="px-4 py-3">{t.case.nextDate}</th>
              <th className="px-4 py-3">{t.case.nextStage}</th>
              <th className="px-4 py-3">{t.common.status}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cases.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  {t.common.noData}
                </td>
              </tr>
            ) : (
              cases.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3">
                    <Link
                      href={`/dashboard/cases/${c.id}`}
                      className="font-semibold text-civic-700 hover:underline"
                    >
                      {c.caseType.code} {c.caseNumber}/{c.caseYear}
                    </Link>
                    <div className="text-[11px] text-slate-500">
                      {t.case.hearingHistory}: {formatNum(c._count.hearings, locale)}
                    </div>
                  </td>
                  <td className="px-4 py-3">{pickLocalized(locale, c.court.nameBn, c.court.nameEn)}</td>
                  <td className="px-4 py-3">
                    {c.partyOneShortName} vs {c.partyTwoShortName}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {formatDateDDMMYYYY(c.nextDate, locale, { isDateOnly: true })}
                  </td>
                  <td className="px-4 py-3">{c.nextStage || "—"}</td>
                  <td className="space-x-1 whitespace-nowrap px-4 py-3">
                    <span
                      className={`badge ${
                        c.isPublic ? "bg-civic-50 text-civic-800" : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {c.isPublic ? t.case.publicLabel : t.case.privateLabel}
                    </span>
                    <span
                      className={`badge ${
                        c.status === "CLOSED"
                          ? "bg-amber-50 text-amber-800"
                          : "bg-blue-50 text-blue-800"
                      }`}
                    >
                      {c.status === "CLOSED" ? t.case.closed : t.case.open}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
