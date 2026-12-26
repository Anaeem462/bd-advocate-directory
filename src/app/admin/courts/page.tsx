import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateDDMMYYYY } from "@/lib/utils";
import { AdminCourtsManager } from "@/components/AdminCourtsManager";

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
      include: { district: { include: { division: true } } },
      orderBy: { lastUpdatedAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">{t.admin.courts}</h1>
      <AdminCourtsManager divisions={divisions} districts={districts} />
      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-xs">
          <thead className="bg-slate-50 text-left font-semibold text-slate-600">
            <tr>
              <th className="px-3 py-2">{t.case.court}</th>
              <th className="px-3 py-2">{t.advocate.division}</th>
              <th className="px-3 py-2">{t.advocate.district}</th>
              <th className="px-3 py-2">{t.courts.source}</th>
              <th className="px-3 py-2">{t.courts.lastUpdated}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {courts.map((c) => (
              <tr key={c.id}>
                <td className="px-3 py-2 font-semibold">
                  {pickLocalized(locale, c.nameBn, c.nameEn)}
                </td>
                <td className="px-3 py-2">
                  {pickLocalized(locale, c.district.division.nameBn, c.district.division.nameEn)}
                </td>
                <td className="px-3 py-2">
                  {pickLocalized(locale, c.district.nameBn, c.district.nameEn)}
                </td>
                <td className="px-3 py-2 text-slate-600">{c.source}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  {formatDateDDMMYYYY(c.lastUpdatedAt, locale)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
