import { getDictionary, getServerLocale } from "@/i18n";
import { requireAdvocate } from "@/lib/auth";
import { getAdvocateOutcomeStats, isOutcomeStatsPublicEnabled } from "@/lib/cases";
import { formatNum } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardStatisticsPage() {
  const session = await requireAdvocate();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [stats, publicEnabled] = await Promise.all([
    getAdvocateOutcomeStats(session.advocateProfile.id),
    isOutcomeStatsPublicEnabled(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.nav.statistics}</h1>
        <p className="mt-1 text-sm text-slate-600">{t.advocate.selfReportedStatsDisclaimer}</p>
        <p className="mt-2 inline-flex rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
          {locale === "bn"
            ? `পাবলিক প্রোফাইলে প্রদর্শন: ${publicEnabled ? "চালু (অ্যাডমিন দ্বারা)" : "বন্ধ (ডিফল্ট)"}`
            : `Public profile display: ${publicEnabled ? "ON (enabled by Admin)" : "OFF (default)"}`}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {(
          [
            { title: t.advocate.claimantSide, data: stats.claimant },
            { title: t.advocate.defenceSide, data: stats.defence },
          ] as const
        ).map((group) => (
          <section key={group.title} className="card p-5">
            <h2 className="text-base font-bold text-slate-900">{group.title}</h2>
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              {(
                [
                  "DECIDED_FOR_CLIENT",
                  "DECIDED_AGAINST",
                  "COMPROMISED",
                  "WITHDRAWN",
                  "TRANSFERRED",
                  "PENDING_APPEAL",
                ] as const
              ).map((k) => (
                <div key={k} className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-600">{t.case.outcomes[k]}</dt>
                  <dd className="font-bold text-slate-900">{formatNum(group.data[k], locale)}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between pt-3 font-bold text-civic-900">
                <dt>{t.common.all}</dt>
                <dd>{formatNum(group.data.total, locale)}</dd>
              </div>
            </dl>
          </section>
        ))}
      </div>
    </div>
  );
}
