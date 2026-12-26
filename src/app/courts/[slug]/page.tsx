import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, MapPin, Phone, Mail, Building2 } from "lucide-react";
import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { prisma } from "@/lib/db";
import { formatDateDDMMYYYY, safeExternalUrl } from "@/lib/utils";
import { MapEmbed } from "@/components/MapEmbed";

export const dynamic = "force-dynamic";

export default async function CourtDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const court = await prisma.court.findFirst({
    where: { slug, isActive: true },
    include: {
      district: { include: { division: true } },
      parentCourt: { select: { id: true, slug: true, nameBn: true, nameEn: true } },
      subCourts: {
        where: { isActive: true },
        select: { id: true, slug: true, nameBn: true, nameEn: true, courtType: true, unitNumber: true },
        orderBy: [{ courtType: "asc" }, { unitNumber: "asc" }, { nameEn: "asc" }],
      },
      advocates: {
        where: {
          advocate: { verificationStatus: "VERIFIED", user: { status: "ACTIVE" } },
        },
        select: {
          advocate: {
            select: {
              id: true,
              slug: true,
              fullNameBn: true,
              fullNameEn: true,
              barAssociationName: true,
            },
          },
        },
        orderBy: { advocate: { fullNameEn: "asc" } },
      },
    },
  });
  if (!court) notFound();

  const links = Array.isArray(court.officialLinks)
    ? (court.officialLinks as Array<{ labelBn?: string; labelEn?: string; url?: string }>)
    : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/courts" className="inline-flex items-center gap-1.5 text-sm font-medium text-civic-700 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t.common.back}
      </Link>

      <div className="card mt-4 p-6">
        {court.parentCourt && (
          <p className="mb-2 text-xs text-slate-600">
            <Link
              href={`/courts/${court.parentCourt.slug}`}
              className="font-medium text-civic-700 hover:underline"
            >
              {pickLocalized(locale, court.parentCourt.nameBn, court.parentCourt.nameEn)}
            </Link>{" "}
            ›
          </p>
        )}
        <h1 className="text-2xl font-bold text-slate-900">
          {pickLocalized(locale, court.nameBn, court.nameEn)}
        </h1>
        <p className="mt-1 text-sm font-medium text-civic-700">{t.courts.types[court.courtType]}</p>
        <p className="mt-1 text-sm text-slate-600">
          {pickLocalized(locale, court.district.nameBn, court.district.nameEn)},{" "}
          {pickLocalized(locale, court.district.division.nameBn, court.district.division.nameEn)}
        </p>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-3 text-sm">
            {court.address && (
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-civic-700" aria-hidden="true" />
                <span>{court.address}</span>
              </p>
            )}
            {court.phone && (
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-civic-700" aria-hidden="true" />
                <span>{court.phone}</span>
              </p>
            )}
            {court.email && (
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-civic-700" aria-hidden="true" />
                <span>{court.email}</span>
              </p>
            )}

            {links.length > 0 && (
              <div className="pt-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t.courts.officialLinks}
                </h2>
                <ul className="mt-2 space-y-1.5">
                  {links.map((lk, i) => {
                    const safe = safeExternalUrl(lk.url);
                    if (!safe) return null;
                    return (
                      <li key={i}>
                        <a
                          href={safe}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-civic-700 hover:underline"
                        >
                          {pickLocalized(locale, lk.labelBn, lk.labelEn) || safe}
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {court.latitude != null && court.longitude != null && (
            <MapEmbed
              latitude={court.latitude}
              longitude={court.longitude}
              label={pickLocalized(locale, court.nameBn, court.nameEn)}
              openLabel={t.advocate.openMap}
              loadLabel={t.advocate.mapLocation}
            />
          )}
        </div>

        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <p>
            <strong>{t.courts.source}:</strong> {court.source}
          </p>
          <p className="mt-1">
            <strong>{t.courts.lastUpdated}:</strong>{" "}
            {formatDateDDMMYYYY(court.lastUpdatedAt, locale)}
          </p>
        </div>
      </div>

      {court.subCourts.length > 0 && (
        <section className="card mt-6 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Building2 className="h-5 w-5 text-civic-700" aria-hidden="true" />
            {locale === "bn" ? "অধীনস্থ আদালত ও বেঞ্চসমূহ" : "Sub-Courts & Benches"}
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {court.subCourts.map((sc) => (
              <li key={sc.id}>
                <Link
                  href={`/courts/${sc.slug}`}
                  className="block rounded-lg border border-slate-200 p-3.5 transition hover:border-civic-300 hover:bg-civic-50/40"
                >
                  <p className="font-semibold text-slate-900">
                    {pickLocalized(locale, sc.nameBn, sc.nameEn)}
                  </p>
                  <p className="mt-0.5 text-xs text-civic-700">
                    {t.courts.types[sc.courtType]}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card mt-6 p-6">
        <h2 className="text-lg font-bold text-slate-900">{t.courts.practisingAdvocates}</h2>
        {court.advocates.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">{t.common.noData}</p>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {court.advocates.map(({ advocate }) => (
              <li key={advocate.id}>
                <Link
                  href={`/advocates/${advocate.slug}`}
                  className="block rounded-lg border border-slate-200 p-3.5 transition hover:border-civic-300 hover:bg-civic-50/40"
                >
                  <p className="font-semibold text-slate-900">
                    {pickLocalized(locale, advocate.fullNameBn, advocate.fullNameEn)}
                  </p>
                  {advocate.barAssociationName && (
                    <p className="mt-0.5 text-xs text-slate-600">{advocate.barAssociationName}</p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
