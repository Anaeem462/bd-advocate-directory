import { getDictionary, getServerLocale } from "@/i18n";
import { prisma } from "@/lib/db";
import { CourtsBrowserClient } from "@/components/courts/CourtsBrowserClient";

export const dynamic = "force-dynamic";

export default async function CourtsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const initialDivisionId = typeof sp.divisionId === "string" ? sp.divisionId : "";
  const initialDistrictId = typeof sp.districtId === "string" ? sp.districtId : "";
  const initialGroup = typeof sp.group === "string" ? sp.group : "";
  const initialCourtId = typeof sp.courtId === "string" ? sp.courtId : "";

  const [divisions, districts, courts] = await Promise.all([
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
        slug: true,
        districtId: true,
        nameBn: true,
        nameEn: true,
        courtType: true,
        unitNumber: true,
        address: true,
        lastUpdatedAt: true,
        district: { select: { divisionId: true } },
        parentCourt: { select: { nameBn: true, nameEn: true } },
        _count: {
          select: {
            advocates: {
              where: {
                advocate: { verificationStatus: "VERIFIED", user: { status: "ACTIVE" } },
              },
            },
          },
        },
      },
      orderBy: [
        { district: { division: { sortOrder: "asc" } } },
        { district: { nameEn: "asc" } },
        { courtType: "asc" },
        { unitNumber: "asc" },
        { nameEn: "asc" },
      ],
    }),
  ]);

  const serializedCourts = courts.map((c) => ({
    id: c.id,
    slug: c.slug,
    districtId: c.districtId,
    divisionId: c.district.divisionId,
    nameBn: c.nameBn,
    nameEn: c.nameEn,
    courtType: c.courtType,
    unitNumber: c.unitNumber,
    address: c.address,
    lastUpdatedAt: c.lastUpdatedAt.toISOString(),
    verifiedAdvocatesCount: c._count.advocates,
    parentCourtNameBn: c.parentCourt?.nameBn ?? null,
    parentCourtNameEn: c.parentCourt?.nameEn ?? null,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">{t.courts.title}</h1>
      <p className="mt-1 text-sm text-slate-600">{t.courts.subtitle}</p>
      <p className="mt-2 mb-5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-700">
        {t.courts.noScrapeNote}
      </p>

      <CourtsBrowserClient
        divisions={divisions}
        districts={districts}
        courts={serializedCourts}
        initialDivisionId={initialDivisionId}
        initialDistrictId={initialDistrictId}
        initialGroup={initialGroup}
        initialCourtId={initialCourtId}
      />
    </div>
  );
}
