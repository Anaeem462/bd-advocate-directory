import { getDictionary, getServerLocale } from "@/i18n";
import { requireAdvocate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CaseForm } from "@/components/cases/CaseForm";

export const dynamic = "force-dynamic";

export default async function NewCasePage() {
  await requireAdvocate();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [courts, caseTypes] = await Promise.all([
    prisma.court.findMany({
      where: { isActive: true },
      select: { id: true, nameBn: true, nameEn: true },
      orderBy: { nameEn: "asc" },
    }),
    prisma.caseType.findMany({
      where: { isActive: true },
      select: { id: true, code: true, nameBn: true, nameEn: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t.case.addCase}</h1>
      <CaseForm mode="create" courts={courts} caseTypes={caseTypes} />
    </div>
  );
}
