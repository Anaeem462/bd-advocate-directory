import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { prisma } from "@/lib/db";
import { PUBLIC_CASE_SELECT, PUBLIC_CASE_WHERE } from "@/lib/projections";
import { formatDateDDMMYYYY, formatNum, isoToUtcDate, normalizeCaseNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PublicCauseListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const date = typeof sp.date === "string" ? sp.date : "";
  const from = typeof sp.from === "string" ? sp.from : "";
  const to = typeof sp.to === "string" ? sp.to : "";
  const party = typeof sp.party === "string" ? sp.party.trim() : "";
  const caseTypeId = typeof sp.caseTypeId === "string" ? sp.caseTypeId : "";
  const caseNumber = typeof sp.caseNumber === "string" ? sp.caseNumber.trim() : "";
  const caseYear = Number(typeof sp.caseYear === "string" ? sp.caseYear : 0);
  const courtId = typeof sp.courtId === "string" ? sp.courtId : "";

  const filters: Prisma.CaseWhereInput[] = [PUBLIC_CASE_WHERE];
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    filters.push({ nextDate: isoToUtcDate(date) });
  } else if ((from && /^\d{4}-\d{2}-\d{2}$/.test(from)) || (to && /^\d{4}-\d{2}-\d{2}$/.test(to))) {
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
      select: PUBLIC_CASE_SELECT,
      orderBy: [{ nextDate: "asc" }, { court: { nameEn: "asc" } }],
      take: 100,
    }),
    prisma.court.findMany({ where: { isActive: true }, orderBy: { nameEn: "asc" } }),
    prisma.caseType.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.nav.causeList}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.case.sensitiveLockWarning}</p>
        </div>
        <span className="badge bg-civic-50 text-civic-800">
          {formatNum(cases.length, locale)}
        </span>
      </div>

      <form method="GET" className="card mt-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="pl-date" className="label-text !text-xs">{t.case.nextDate}</label>
          <input id="pl-date" type="date" name="date" defaultValue={date} className="input-field !py-2" />
        </div>
        <div>
          <label htmlFor="pl-from" className="label-text !text-xs">From</label>
          <input id="pl-from" type="date" name="from" defaultValue={from} className="input-field !py-2" />
        </div>
        <div>
          <label htmlFor="pl-to" className="label-text !text-xs">To</label>
          <input id="pl-to" type="date" name="to" defaultValue={to} className="input-field !py-2" />
        </div>
        <div>
          <label htmlFor="pl-party" className="label-text !text-xs">{t.case.parties}</label>
          <input id="pl-party" name="party" defaultValue={party} className="input-field !py-2" />
        </div>
        <div>
          <label htmlFor="pl-type" className="label-text !text-xs">{t.case.caseType}</label>
          <select id="pl-type" name="caseTypeId" defaultValue={caseTypeId} className="input-field !py-2">
            <option value="">{t.common.all}</option>
            {caseTypes.map((ct) => (
              <option key={ct.id} value={ct.id}>{ct.code} — {pickLocalized(locale, ct.nameBn, ct.nameEn)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="pl-num" className="label-text !text-xs">{t.case.caseNumber}</label>
          <input id="pl-num" name="caseNumber" defaultValue={caseNumber} className="input-field !py-2" />
        </div>
        <div>
          <label htmlFor="pl-year" className="label-text !text-xs">{t.case.year}</label>
          <input id="pl-year" name="caseYear" type="number" defaultValue={caseYear || ""} className="input-field !py-2" />
        </div>
        <div>
          <label htmlFor="pl-court" className="label-text !text-xs">{t.case.court}</label>
          <select id="pl-court" name="courtId" defaultValue={courtId} className="input-field !py-2">
            <option value="">{t.common.all}</option>
            {courts.map((c) => (
              <option key={c.id} value={c.id}>{pickLocalized(locale, c.nameBn, c.nameEn)}</option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-4">
          <Link href="/cause-list" className="btn-secondary !py-2">{t.common.reset}</Link>
          <button type="submit" className="btn-primary !py-2">{t.common.search}</button>
        </div>
      </form>

      <div className="card mt-6 overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3">{t.case.nextDate}</th>
              <th className="px-4 py-3">{t.case.caseType}</th>
              <th className="px-4 py-3">{t.case.court}</th>
              <th className="px-4 py-3">{t.case.parties}</th>
              <th className="px-4 py-3">{t.case.nextStage}</th>
              <th className="px-4 py-3">{t.nav.advocates}</th>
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
                  <td className="whitespace-nowrap px-4 py-3 font-medium">
                    {formatDateDDMMYYYY(c.nextDate, locale, { isDateOnly: true })}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                    {c.caseType.code} {c.caseNumber}/{c.caseYear}
                  </td>
                  <td className="px-4 py-3">{pickLocalized(locale, c.court.nameBn, c.court.nameEn)}</td>
                  <td className="px-4 py-3">
                    {c.partyOneShortName} vs {c.partyTwoShortName}
                    <div className="text-xs text-slate-500">{t.case.sides[c.sideRepresented]}</div>
                  </td>
                  <td className="px-4 py-3">{c.nextStage || "—"}</td>
                  <td className="px-4 py-3">
                    <Link href={`/advocates/${c.advocate.slug}`} className="font-medium text-civic-700 hover:underline">
                      {pickLocalized(locale, c.advocate.fullNameBn, c.advocate.fullNameEn)}
                    </Link>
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
