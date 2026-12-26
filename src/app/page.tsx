import Link from "next/link";
import { Search, Users, Building2, CalendarDays, ShieldCheck, ArrowRight } from "lucide-react";
import { getDictionary, getServerLocale } from "@/i18n";
import { prisma } from "@/lib/db";
import { PUBLIC_CASE_WHERE } from "@/lib/projections";
import { formatNum, getDhakaTodayISO, isoToUtcDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const today = isoToUtcDate(getDhakaTodayISO());

  const [verifiedCount, courtCount, todayPublicCount] = await Promise.all([
    prisma.advocateProfile.count({
      where: { verificationStatus: "VERIFIED", user: { status: "ACTIVE" } },
    }),
    prisma.court.count({ where: { isActive: true } }),
    prisma.case.count({ where: { AND: [PUBLIC_CASE_WHERE, { nextDate: today }] } }),
  ]);

  return (
    <div>
      <section className="border-b border-civic-800 bg-gradient-to-b from-civic-900 to-civic-800 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-civic-100 ring-1 ring-white/20">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {t.common.timezoneLabel}
          </span>
          <h1 className="mt-4 max-w-3xl text-2xl font-bold leading-snug sm:text-4xl">
            {t.home.heroTitle}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-civic-100 sm:text-base">
            {t.home.heroSubtitle}
          </p>

          <form
            action="/advocates"
            method="GET"
            className="mt-7 flex max-w-2xl flex-col gap-2 sm:flex-row"
          >
            <label htmlFor="home-search" className="sr-only">
              {t.home.searchPlaceholder}
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="home-search"
                name="q"
                type="search"
                placeholder={t.home.searchPlaceholder}
                className="w-full rounded-lg border-0 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 shadow-sm placeholder:text-slate-400"
              />
            </div>
            <button type="submit" className="btn-primary !bg-brass-600 !py-3 hover:!bg-brass-700">
              {t.common.search}
            </button>
          </form>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link href="/advocates" className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-civic-900 hover:bg-civic-50">
              <Users className="h-4 w-4" aria-hidden="true" />
              {t.home.browseAdvocates}
            </Link>
            <Link href="/courts" className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              {t.home.browseCourts}
            </Link>
            <Link href="/cause-list" className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20">
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              {t.home.openCauseList}
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="card p-5">
            <p className="text-xs font-medium text-slate-500">{t.home.statsVerifiedAdvocates}</p>
            <p className="mt-1 text-3xl font-bold text-civic-900">
              {formatNum(verifiedCount, locale)}
            </p>
          </div>
          <div className="card p-5">
            <p className="text-xs font-medium text-slate-500">{t.home.statsCourts}</p>
            <p className="mt-1 text-3xl font-bold text-civic-900">
              {formatNum(courtCount, locale)}
            </p>
          </div>
          <div className="card p-5">
            <p className="text-xs font-medium text-slate-500">{t.home.statsPublicHearings}</p>
            <p className="mt-1 text-3xl font-bold text-civic-900">
              {formatNum(todayPublicCount, locale)}
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            { title: t.home.featureDirectoryTitle, desc: t.home.featureDirectoryDesc, icon: Users },
            { title: t.home.featureDiaryTitle, desc: t.home.featureDiaryDesc, icon: CalendarDays },
            { title: t.home.featurePrivacyTitle, desc: t.home.featurePrivacyDesc, icon: ShieldCheck },
            { title: t.home.featureCourtsTitle, desc: t.home.featureCourtsDesc, icon: Building2 },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="card p-5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-civic-50 text-civic-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h2 className="mt-3 text-base font-bold text-slate-900">{feat.title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feat.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 card flex flex-col items-start justify-between gap-4 border-civic-200 bg-civic-50 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-bold text-civic-950">{t.home.advocateLogin}</h2>
            <p className="mt-1 text-sm text-civic-900/80">{t.auth.newAdvocateNote}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/auth/login" className="btn-primary">
              {t.nav.login}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/auth/register" className="btn-secondary">
              {t.nav.register}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
