import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { prisma } from "@/lib/db";
import { formatDateDDMMYYYY } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const content = await prisma.siteContent.findUnique({ where: { slug: "privacy-policy" } });

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="card p-6 sm:p-8">
        {(!content || content.isDraft) && (
          <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
            {t.common.legalReviewNotice}
          </div>
        )}
        <h1 className="text-2xl font-bold text-slate-900">
          {content ? pickLocalized(locale, content.titleBn, content.titleEn) : t.common.privacy}
        </h1>
        {content && (
          <p className="mt-1 text-xs text-slate-500">
            {t.courts.lastUpdated}: {formatDateDDMMYYYY(content.updatedAt, locale)}
          </p>
        )}
        <div className="mt-6 whitespace-pre-line text-sm leading-relaxed text-slate-700">
          {content ? pickLocalized(locale, content.bodyBn, content.bodyEn) : t.common.noData}
        </div>
      </div>
    </div>
  );
}
