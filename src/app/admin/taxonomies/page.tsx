import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { AdminTaxonomiesClient } from "@/components/admin/AdminTaxonomiesClient";

export const dynamic = "force-dynamic";

export default async function AdminTaxonomiesPage() {
  await requireAdmin();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [caseTypes, expertises] = await Promise.all([
    prisma.caseType.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.expertiseArea.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">{t.admin.taxonomies}</h1>
      <AdminTaxonomiesClient />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-bold text-slate-900">Case Types</h2>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {caseTypes.map((ct) => (
              <li key={ct.id} className="flex justify-between py-2">
                <span className="font-mono font-semibold">{ct.code}</span>
                <span>{pickLocalized(locale, ct.nameBn, ct.nameEn)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-bold text-slate-900">Expertise Areas</h2>
          <ul className="mt-3 divide-y divide-slate-100 text-sm">
            {expertises.map((ex) => (
              <li key={ex.id} className="flex justify-between py-2">
                <span className="font-mono text-xs text-slate-500">{ex.slug}</span>
                <span>{pickLocalized(locale, ex.nameBn, ex.nameEn)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
