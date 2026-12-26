import { prisma } from "@/lib/db";
import { PUBLIC_ADVOCATE_CARD_SELECT, sanitizePublicAdvocateCard } from "@/lib/projections";
import { AdvocatesDirectoryClient } from "@/components/advocates/AdvocatesDirectoryClient";

export const dynamic = "force-dynamic";

export default async function AdvocatesDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;

  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const divisionId = typeof sp.divisionId === "string" ? sp.divisionId : "";
  const districtId = typeof sp.districtId === "string" ? sp.districtId : "";
  const group = typeof sp.group === "string" ? sp.group : "";
  const courtId = typeof sp.courtId === "string" ? sp.courtId : "";
  const expertiseId = typeof sp.expertiseId === "string" ? sp.expertiseId : "";
  const sort = sp.sort === "recent" ? "recent" : "name";

  const [rawAdvocates, divisions, districts, courts, expertises] = await Promise.all([
    prisma.advocateProfile.findMany({
      where: {
        verificationStatus: "VERIFIED",
        user: { status: "ACTIVE" },
      },
      select: PUBLIC_ADVOCATE_CARD_SELECT,
      orderBy: [{ fullNameEn: "asc" }],
    }),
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
    prisma.expertiseArea.findMany({
      where: { isActive: true },
      select: { id: true, slug: true, nameBn: true, nameEn: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const advocates = rawAdvocates.map(sanitizePublicAdvocateCard);
  const serializedCourts = courts.map((c) => ({
    id: c.id,
    districtId: c.districtId,
    divisionId: c.district.divisionId,
    nameBn: c.nameBn,
    nameEn: c.nameEn,
    courtType: c.courtType,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <AdvocatesDirectoryClient
        advocates={advocates}
        divisions={divisions}
        districts={districts}
        courts={serializedCourts}
        expertises={expertises}
        initialFilters={{
          q,
          divisionId,
          districtId,
          group,
          courtId,
          expertiseId,
          sort,
        }}
      />
    </div>
  );
}
