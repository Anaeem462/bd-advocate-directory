import Link from "next/link";
import { notFound } from "next/navigation";
import { User, Phone, Mail, MapPin, Building2, ShieldCheck, ArrowLeft } from "lucide-react";
import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { prisma } from "@/lib/db";
import {
  PUBLIC_ADVOCATE_DETAIL_SELECT,
  PUBLIC_CASE_SELECT,
  PUBLIC_CASE_WHERE,
  sanitizePublicAdvocateDetail,
} from "@/lib/projections";
import { getAdvocateOutcomeStats, isOutcomeStatsPublicEnabled } from "@/lib/cases";
import { formatDateDDMMYYYY, formatNum, getDhakaTodayISO, isoToUtcDate } from "@/lib/utils";
import { MapEmbed } from "@/components/shared/MapEmbed";

export const dynamic = "force-dynamic";

export default async function AdvocateProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const raw = await prisma.advocateProfile.findFirst({
    where: {
      slug,
      verificationStatus: "VERIFIED",
      user: { status: "ACTIVE" },
    },
    select: PUBLIC_ADVOCATE_DETAIL_SELECT,
  });
  if (!raw) notFound();

  const adv = sanitizePublicAdvocateDetail(raw);
  const name = pickLocalized(locale, adv.fullNameBn, adv.fullNameEn);
  const bio = pickLocalized(locale, adv.bioBn, adv.bioEn);
  const today = isoToUtcDate(getDhakaTodayISO());

  const [publishedCases, statsEnabled] = await Promise.all([
    prisma.case.findMany({
      where: {
        AND: [
          PUBLIC_CASE_WHERE,
          { advocateId: adv.id },
          { nextDate: { gte: today } },
        ],
      },
      select: PUBLIC_CASE_SELECT,
      orderBy: [{ nextDate: "asc" }],
      take: 30,
    }),
    isOutcomeStatsPublicEnabled(),
  ]);

  const outcomeStats = statsEnabled ? await getAdvocateOutcomeStats(adv.id) : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/advocates" className="inline-flex items-center gap-1.5 text-sm font-medium text-civic-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t.common.back}
      </Link>

      <div className="card mt-4 p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {adv.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={adv.photoUrl}
              alt={name}
              className="h-24 w-24 shrink-0 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-civic-50 text-civic-700">
              <User className="h-10 w-10" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">{name}</h1>
              <span className="badge bg-civic-50 text-civic-800 ring-1 ring-civic-200">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t.common.verified}
              </span>
            </div>
            {adv.barAssociationName && (
              <p className="mt-1 text-sm text-slate-700">{adv.barAssociationName}</p>
            )}
            <p className="mt-1 text-sm text-slate-600">
              {t.advocate.yearsOfPractice}: {formatNum(adv.yearsOfPractice, locale)}{" "}
              {t.advocate.yearsSuffix} • {t.advocate.language}: {adv.languages.join(", ")}
            </p>
            <p className="mt-2 text-xs text-slate-500">{t.advocate.enrolmentPrivacyNote}</p>
          </div>
        </div>

        {bio && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h2 className="text-sm font-bold text-slate-900">{t.advocate.biography}</h2>
            <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700">{bio}</p>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 md:grid-cols-2">
          <div className="space-y-3 text-sm">
            {adv.mobile && (
              <p className="flex items-center gap-2 text-slate-800">
                <Phone className="h-4 w-4 text-civic-700" aria-hidden="true" />
                <a href={`tel:${adv.mobile}`} className="font-semibold text-civic-800 hover:underline">
                  {adv.mobile}
                </a>
              </p>
            )}
            {adv.email && (
              <p className="flex items-center gap-2 text-slate-800">
                <Mail className="h-4 w-4 text-civic-700" aria-hidden="true" />
                <span>{adv.email}</span>
              </p>
            )}
            {adv.chamberAddress && (
              <div className="flex items-start gap-2 text-slate-800">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-civic-700" aria-hidden="true" />
                <div>
                  <span className="block text-xs font-semibold text-slate-500">
                    {t.advocate.chamberAddress}
                  </span>
                  <span>{adv.chamberAddress}</span>
                </div>
              </div>
            )}
            {adv.homeAddress && (
              <div className="flex items-start gap-2 text-slate-800">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <div>
                  <span className="block text-xs font-semibold text-slate-500">
                    {t.advocate.homeAddress}
                  </span>
                  <span>{adv.homeAddress}</span>
                </div>
              </div>
            )}
          </div>

          <div>
            {adv.chamberLat != null && adv.chamberLng != null && (
              <MapEmbed
                latitude={adv.chamberLat}
                longitude={adv.chamberLng}
                label={t.advocate.chamberAddress}
                openLabel={t.advocate.openMap}
                loadLabel={t.advocate.mapLocation}
              />
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 md:grid-cols-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Building2 className="h-4 w-4 text-civic-700" aria-hidden="true" />
              {t.advocate.courtsOfPractice}
            </h2>
            <ul className="mt-2 space-y-1.5 text-sm">
              {adv.courts.map((c) => (
                <li key={c.id}>
                  <Link href={`/courts/${c.slug}`} className="text-civic-700 hover:underline">
                    {pickLocalized(locale, c.nameBn, c.nameEn)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">{t.advocate.expertise}</h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {adv.expertiseAreas.map((e) => (
                <span key={e.id} className="badge bg-slate-100 text-slate-800">
                  {pickLocalized(locale, e.nameBn, e.nameEn)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Published Cause List (public cases only, NO private notes) */}
      <section className="card mt-6 p-6">
        <h2 className="text-lg font-bold text-slate-900">{t.advocate.publishedCauseList}</h2>
        {publishedCases.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">{t.advocate.noPublishedCases}</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-3 py-2.5">{t.case.nextDate}</th>
                  <th className="px-3 py-2.5">{t.case.caseType}</th>
                  <th className="px-3 py-2.5">{t.case.court}</th>
                  <th className="px-3 py-2.5">{t.case.parties}</th>
                  <th className="px-3 py-2.5">{t.case.nextStage}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {publishedCases.map((c) => (
                  <tr key={c.id}>
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium">
                      {formatDateDDMMYYYY(c.nextDate, locale, { isDateOnly: true })}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {c.caseType.code} {c.caseNumber}/{c.caseYear}
                    </td>
                    <td className="px-3 py-2.5">
                      {pickLocalized(locale, c.court.nameBn, c.court.nameEn)}
                    </td>
                    <td className="px-3 py-2.5">
                      {c.partyOneShortName} vs {c.partyTwoShortName}
                    </td>
                    <td className="px-3 py-2.5">{c.nextStage || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Self-Reported Outcome Stats — ONLY shown when Admin switch is ON */}
      {statsEnabled && outcomeStats && (
        <section className="card mt-6 border-amber-200 bg-amber-50/40 p-6">
          <h2 className="text-base font-bold text-slate-900">
            {t.advocate.selfReportedStatsHeading}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-amber-900">
            {t.advocate.selfReportedStatsDisclaimer}
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {(
              [
                { label: t.advocate.claimantSide, bucket: outcomeStats.claimant },
                { label: t.advocate.defenceSide, bucket: outcomeStats.defence },
              ] as const
            ).map((group) => (
              <div key={group.label} className="rounded-lg border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-bold text-slate-800">{group.label}</h3>
                <dl className="mt-3 space-y-1.5 text-sm">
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
                    <div key={k} className="flex justify-between">
                      <dt className="text-slate-600">{t.case.outcomes[k]}</dt>
                      <dd className="font-semibold text-slate-900">
                        {formatNum(group.bucket[k], locale)}
                      </dd>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold">
                    <dt>{t.common.all}</dt>
                    <dd>{formatNum(group.bucket.total, locale)}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
