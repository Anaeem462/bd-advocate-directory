import Link from "next/link";
import { getDictionary, getServerLocale } from "@/i18n";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isOutcomeStatsPublicEnabled } from "@/lib/cases";
import { formatDateTimeDhaka, formatNum } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  await requireAdmin();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [pendingAdv, verifiedAdv, totalCases, openReqs, statsEnabled, recentLogs] =
    await Promise.all([
      prisma.advocateProfile.count({ where: { verificationStatus: "PENDING" } }),
      prisma.advocateProfile.count({ where: { verificationStatus: "VERIFIED" } }),
      prisma.case.count({ where: { archivedAt: null } }),
      prisma.correctionRequest.count({ where: { status: { in: ["OPEN", "IN_REVIEW"] } } }),
      isOutcomeStatsPublicEnabled(),
      prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">{t.admin.title}</h1>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Link href="/admin/advocates" className="card p-4 hover:border-civic-300">
          <p className="text-xs text-slate-500">{t.common.pending}</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">{formatNum(pendingAdv, locale)}</p>
        </Link>
        <Link href="/admin/advocates" className="card p-4 hover:border-civic-300">
          <p className="text-xs text-slate-500">{t.common.verified}</p>
          <p className="mt-1 text-2xl font-bold text-civic-800">{formatNum(verifiedAdv, locale)}</p>
        </Link>
        <Link href="/admin/cases" className="card p-4 hover:border-civic-300">
          <p className="text-xs text-slate-500">{t.admin.cases}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{formatNum(totalCases, locale)}</p>
        </Link>
        <Link href="/admin/requests" className="card p-4 hover:border-civic-300">
          <p className="text-xs text-slate-500">{t.admin.requests}</p>
          <p className="mt-1 text-2xl font-bold text-rose-700">{formatNum(openReqs, locale)}</p>
        </Link>
      </div>

      <div className="card p-4 text-sm">
        <strong>{t.admin.outcomeSwitchLabel}:</strong>{" "}
        <span className={`badge ${statsEnabled ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700"}`}>
          {statsEnabled ? "ON" : "OFF (default)"}
        </span>{" "}
        <Link href="/admin/content" className="ml-2 text-xs font-semibold text-civic-700 hover:underline">
          {t.common.edit}
        </Link>
      </div>

      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">{t.admin.auditLogs}</h2>
          <Link href="/admin/audit-logs" className="text-xs font-semibold text-civic-700 hover:underline">
            {t.common.all} →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50 text-left font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2">Time</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Action</th>
                <th className="px-3 py-2">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentLogs.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap px-3 py-2">{formatDateTimeDhaka(l.createdAt, locale)}</td>
                  <td className="px-3 py-2">{l.actorRole}</td>
                  <td className="px-3 py-2 font-mono">{l.action}</td>
                  <td className="px-3 py-2">{l.entityType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
