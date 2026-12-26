import { getDictionary, getServerLocale } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTimeDhaka } from "@/lib/utils";
import { AdminRequestAction } from "@/components/admin/AdminRequestAction";

export const dynamic = "force-dynamic";

export default async function AdminRequestsPage() {
  await requireAdmin();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const requests = await prisma.correctionRequest.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 100,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-900">{t.admin.requests}</h1>
      {requests.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-500">{t.common.noData}</div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <div key={r.id} className="card space-y-2 p-5 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge bg-slate-100 text-slate-800">{r.requestType}</span>
                  <span className="badge bg-blue-50 text-blue-800">{r.targetType}</span>
                  <span className="badge bg-amber-50 text-amber-800">{r.status}</span>
                </div>
                <span className="text-xs text-slate-500">{formatDateTimeDhaka(r.createdAt, locale)}</span>
              </div>
              <p className="text-slate-800">{r.details}</p>
              <p className="text-xs text-slate-600">
                By: {r.requesterName} ({r.requesterContact})
                {r.targetId ? ` • Target: ${r.targetId}` : ""}
              </p>
              <AdminRequestAction id={r.id} status={r.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
