import { getDictionary, getServerLocale } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTimeDhaka } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage() {
  await requireAdmin();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const logs = await prisma.auditLog.findMany({
    include: { actor: { select: { mobile: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t.admin.auditLogs}</h1>
      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-xs">
          <thead className="bg-slate-50 text-left font-semibold text-slate-600">
            <tr>
              <th className="px-3 py-2">Time</th>
              <th className="px-3 py-2">Actor</th>
              <th className="px-3 py-2">Action</th>
              <th className="px-3 py-2">Entity</th>
              <th className="px-3 py-2">Details (Redacted)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap px-3 py-2">{formatDateTimeDhaka(l.createdAt, locale)}</td>
                <td className="px-3 py-2">
                  {l.actor?.mobile || "system"} ({l.actorRole})
                </td>
                <td className="px-3 py-2 font-mono font-semibold">{l.action}</td>
                <td className="px-3 py-2">
                  {l.entityType}
                  {l.entityId ? <div className="font-mono text-[10px] text-slate-400">{l.entityId}</div> : null}
                </td>
                <td className="max-w-xs truncate px-3 py-2 font-mono text-[10px] text-slate-600">
                  {l.diffJson ? JSON.stringify(l.diffJson) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
