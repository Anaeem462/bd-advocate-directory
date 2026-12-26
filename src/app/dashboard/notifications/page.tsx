import Link from "next/link";
import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { requireAdvocate } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTimeDhaka } from "@/lib/utils";
import { NotificationActions } from "@/components/dashboard/NotificationActions";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const session = await requireAdvocate();
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const items = await prisma.notification.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-slate-900">{t.nav.notifications}</h1>
        {items.some((i) => !i.readAt) && <NotificationActions markAll />}
      </div>

      <div className="card divide-y divide-slate-100">
        {items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">{t.common.noData}</p>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start ${
                !n.readAt ? "bg-civic-50/50" : ""
              }`}
            >
              <div className="space-y-1">
                <p className="text-sm font-bold text-slate-900">
                  {pickLocalized(locale, n.titleBn, n.titleEn)}
                </p>
                <p className="text-sm text-slate-700">
                  {pickLocalized(locale, n.bodyBn, n.bodyEn)}
                </p>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span>{formatDateTimeDhaka(n.createdAt, locale)}</span>
                  {n.linkUrl && (
                    <Link href={n.linkUrl} className="font-semibold text-civic-700 hover:underline">
                      {t.common.view} →
                    </Link>
                  )}
                </div>
              </div>
              {!n.readAt && <NotificationActions id={n.id} />}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
