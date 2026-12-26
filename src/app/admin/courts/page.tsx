import { getDictionary, getServerLocale } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminCourtsManager } from "@/components/admin/AdminCourtsManager";

export const dynamic = "force-dynamic";

export default async function AdminCourtsPage() {
  await requireAdmin();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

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
      include: {
        district: {
          include: {
            division: { select: { id: true, nameBn: true, nameEn: true } },
          },
        },
        parentCourt: { select: { id: true, nameBn: true, nameEn: true } },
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
    ...c,
    lastUpdatedAt: c.lastUpdatedAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.admin.courts}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.courts.noScrapeNote}</p>
      </div>
      <AdminCourtsManager
        divisions={divisions}
        districts={districts}
        courts={serializedCourts}
      />
    </div>
  );
}
