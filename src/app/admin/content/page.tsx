import { getDictionary, getServerLocale } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isOutcomeStatsPublicEnabled } from "@/lib/cases";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  await requireAdmin();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [enabled, contents] = await Promise.all([
    isOutcomeStatsPublicEnabled(),
    prisma.siteContent.findMany({ orderBy: { slug: "asc" } }),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t.admin.content}</h1>
      <AdminSettingsClient outcomeStatsEnabled={enabled} contents={contents} />
    </div>
  );
}
