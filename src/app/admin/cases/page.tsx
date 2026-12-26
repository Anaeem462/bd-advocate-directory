import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateDDMMYYYY } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminCasesPage() {
  await requireAdmin();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const cases = await prisma.case.findMany({
    include: {
      advocate: { select: { fullNameBn: true, fullNameEn: true } },
      court: { select: { nameBn: true, nameEn: true } },
      caseType: { select: { code: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t.admin.cases}</h1>
      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-xs">
          <thead className="bg-slate-50 text-left font-semibold text-slate-600">
            <tr>
              <th className="px-3 py-2.5">Case</th>
              <th className="px-3 py-2.5">Advocate</th>
              <th className="px-3 py-2.5">Court</th>
              <th className="px-3 py-2.5">Next Date</th>
              <th className="px-3 py-2.5">Visibility</th>
              <th className="px-3 py-2.5">Sensitivity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {cases.map((c) => {
              const sensitive =
                c.involvesChild || c.isSexualOffence || c.isFamilyMatter || c.isClosedHearing;
              return (
                <tr key={c.id}>
                  <td className="whitespace-nowrap px-3 py-2.5 font-semibold">
                    {c.caseType.code} {c.caseNumber}/{c.caseYear}
                  </td>
                  <td className="px-3 py-2.5">
                    {pickLocalized(locale, c.advocate.fullNameBn, c.advocate.fullNameEn)}
                  </td>
                  <td className="px-3 py-2.5">
                    {pickLocalized(locale, c.court.nameBn, c.court.nameEn)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2.5">
                    {formatDateDDMMYYYY(c.nextDate, locale, { isDateOnly: true })}
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`badge ${c.isPublic ? "bg-civic-50 text-civic-800" : "bg-slate-100 text-slate-700"}`}>
                      {c.isPublic ? "Public" : "Private"}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    {sensitive ? (
                      <span className="badge bg-rose-50 text-rose-800">Locked Private</span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
