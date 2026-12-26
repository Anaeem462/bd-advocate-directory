import type { Prisma } from "@prisma/client";
import { getDictionary, getServerLocale } from "@/i18n";
import { prisma } from "@/lib/db";
import { PUBLIC_CASE_SELECT, PUBLIC_CASE_WHERE } from "@/lib/projections";
import { isoToUtcDate, normalizeCaseNumber, utcDateToISO } from "@/lib/utils";
import { PublicCauseListClient } from "@/components/cause-list/PublicCauseListClient";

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
  const party = typeof sp.party === "string" ? sp.party.trim() : "";
  const caseTypeId = typeof sp.caseTypeId === "string" ? sp.caseTypeId : "";
  const caseNumber = typeof sp.caseNumber === "string" ? sp.caseNumber.trim() : "";
  const caseYearRaw = typeof sp.caseYear === "string" ? sp.caseYear.trim() : "";
  const caseYearNum = /^[1-9]\d*$/.test(caseYearRaw) ? Number(caseYearRaw) : 0;
  const divisionId = typeof sp.divisionId === "string" ? sp.divisionId : "";
  const districtId = typeof sp.districtId === "string" ? sp.districtId : "";
  const group = typeof sp.group === "string" ? sp.group : "";
  const courtId = typeof sp.courtId === "string" ? sp.courtId : "";

  const filters: Prisma.CaseWhereInput[] = [PUBLIC_CASE_WHERE];
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    filters.push({ nextDate: isoToUtcDate(date) });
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
  else if (districtId) filters.push({ court: { districtId } });
  else if (divisionId) filters.push({ court: { district: { divisionId } } });

  if (caseYearNum >= 1 && caseYearNum <= 2100) filters.push({ caseYear: caseYearNum });
  if (caseNumber) {
    filters.push({
      caseNumberNorm: { contains: normalizeCaseNumber(caseNumber), mode: "insensitive" },
    });
  }

  const [divisions, districts, courts, caseTypes, cases] = await Promise.all([
    prisma.division.findMany({
      select: { id: true, nameBn: true, nameEn: true },
      orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    }),
    prisma.district.findMany({
      select: { id: true, divisionId: true, nameBn: true, nameEn: true },
      orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
    }),
    prisma.court.findMany({
      where: { isActive: true },
      select: {
        id: true,
        districtId: true,
        nameBn: true,
        nameEn: true,
        courtType: true,
        district: { select: { divisionId: true } },
      },
      orderBy: [{ courtType: "asc" }, { unitNumber: "asc" }, { nameEn: "asc" }],
    }),
    prisma.caseType.findMany({
      where: { isActive: true },
      select: { id: true, code: true, nameBn: true, nameEn: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.case.findMany({
      where: { AND: filters },
      select: PUBLIC_CASE_SELECT,
      orderBy: [{ nextDate: "asc" }, { court: { nameEn: "asc" } }],
      take: 100,
    }),
  ]);

  const serializedCourts = courts.map((c) => ({
    id: c.id,
    districtId: c.districtId,
    divisionId: c.district.divisionId,
    nameBn: c.nameBn,
    nameEn: c.nameEn,
    courtType: c.courtType,
  }));

  const serializedRows = cases.map((c) => ({
    id: c.id,
    caseNumber: c.caseNumber,
    caseYear: c.caseYear,
    sideRepresented: c.sideRepresented,
    partyOneShortName: c.partyOneShortName,
    partyTwoShortName: c.partyTwoShortName,
    nextDate: c.nextDate ? utcDateToISO(c.nextDate) : null,
    nextStage: c.nextStage,
    court: c.court,
    caseType: c.caseType,
    advocate: c.advocate,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-slate-900">{t.nav.causeList}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.case.sensitiveLockWarning}</p>
      </div>

      <PublicCauseListClient
        divisions={divisions}
        districts={districts}
        courts={serializedCourts}
        caseTypes={caseTypes}
        initialRows={serializedRows}
        initialFilters={{
          caseTypeId,
          caseNumber,
          caseYear: caseYearRaw,
          divisionId,
          districtId,
          group,
          courtId,
          date,
          party,
        }}
      />
    </div>
  );
}
