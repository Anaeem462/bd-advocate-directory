import { getDictionary, getServerLocale } from "@/i18n";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminBackupsPage() {
  await requireAdmin();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const entities = [
    { key: "courts", label: "Courts" },
    { key: "advocates", label: "Advocate Profiles" },
    { key: "audit-logs", label: "Audit Logs (latest 1,000)" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">{t.admin.backups}</h1>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {entities.map((e) => (
          <div key={e.key} className="card space-y-3 p-5">
            <h2 className="text-base font-bold text-slate-900">{e.label}</h2>
            <div className="flex gap-2">
              <a href={`/api/admin/export/${e.key}?format=csv`} className="btn-secondary flex-1 !py-2 !text-xs">
                CSV
              </a>
              <a href={`/api/admin/export/${e.key}?format=json`} className="btn-primary flex-1 !py-2 !text-xs">
                JSON
              </a>
            </div>
          </div>
        ))}
      </div>

      <div className="card space-y-2 p-5 text-sm text-slate-700">
        <h2 className="font-bold text-slate-900">Automated Daily Database Backup</h2>
        <p>
          Schedule <code>npm run db:backup</code> daily via cron/systemd timer or Windows Task Scheduler.
          Backups use PostgreSQL <code>pg_dump --format=custom</code> and retain the most recent 30 snapshots.
          See <code>DEPLOYMENT.md</code> for encryption and restore verification instructions.
        </p>
      </div>
    </div>
  );
}
