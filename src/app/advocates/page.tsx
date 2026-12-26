import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { User, Briefcase, MapPin } from "lucide-react";
import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { prisma } from "@/lib/db";
import { PUBLIC_ADVOCATE_CARD_SELECT } from "@/lib/projections";
import { getPublicFileUrl } from "@/lib/storage";
import { formatNum } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdvocatesDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const divisionId = typeof sp.divisionId === "string" ? sp.divisionId : "";
  const districtId = typeof sp.districtId === "string" ? sp.districtId : "";
  const courtId = typeof sp.courtId === "string" ? sp.courtId : "";
  const expertiseId = typeof sp.expertiseId === "string" ? sp.expertiseId : "";
  const sort = sp.sort === "recent" ? "recent" : "name";

  const where: Prisma.AdvocateProfileWhereInput = {
    verificationStatus: "VERIFIED",
    user: { status: "ACTIVE" },
    ...(q
      ? {
          OR: [
            { fullNameBn: { contains: q, mode: "insensitive" } },
            { fullNameEn: { contains: q, mode: "insensitive" } },
            { barAssociationName: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(courtId ? { courts: { some: { courtId } } } : {}),
    ...(districtId
      ? { courts: { some: { court: { districtId } } } }
      : divisionId
      ? { courts: { some: { court: { district: { divisionId } } } } }
      : {}),
    ...(expertiseId ? { expertiseAreas: { some: { expertiseAreaId: expertiseId } } } : {}),
  };

  // Strictly neutral sorting ONLY (never by outcome stats)
  const orderBy: Prisma.AdvocateProfileOrderByWithRelationInput[] =
    sort === "recent"
      ? [{ verifiedAt: "desc" }, { fullNameEn: "asc" }]
      : [{ fullNameEn: "asc" }];

  const [advocates, divisions, districts, courts, expertises] = await Promise.all([
    prisma.advocateProfile.findMany({ where, select: PUBLIC_ADVOCATE_CARD_SELECT, orderBy }),
    prisma.division.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.district.findMany({ orderBy: { nameEn: "asc" } }),
    prisma.court.findMany({ where: { isActive: true }, orderBy: { nameEn: "asc" } }),
    prisma.expertiseArea.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.advocate.directoryTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.advocate.directorySubtitle}</p>
        </div>
        <span className="badge bg-civic-50 text-civic-800 ring-1 ring-civic-200">
          {formatNum(advocates.length, locale)} {t.common.verified}
        </span>
      </div>

      <form method="GET" className="card mt-6 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label htmlFor="adv-q" className="label-text !text-xs">
            {t.common.search}
          </label>
          <input
            id="adv-q"
            name="q"
            defaultValue={q}
            placeholder={t.home.searchPlaceholder}
            className="input-field !py-2"
          />
        </div>
        <div>
          <label htmlFor="adv-div" className="label-text !text-xs">
            {t.advocate.division}
          </label>
          <select id="adv-div" name="divisionId" defaultValue={divisionId} className="input-field !py-2">
            <option value="">{t.common.all}</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.id}>
                {pickLocalized(locale, d.nameBn, d.nameEn)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="adv-dist" className="label-text !text-xs">
            {t.advocate.district}
          </label>
          <select id="adv-dist" name="districtId" defaultValue={districtId} className="input-field !py-2">
            <option value="">{t.common.all}</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {pickLocalized(locale, d.nameBn, d.nameEn)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="adv-court" className="label-text !text-xs">
            {t.advocate.court}
          </label>
          <select id="adv-court" name="courtId" defaultValue={courtId} className="input-field !py-2">
            <option value="">{t.common.all}</option>
            {courts.map((c) => (
              <option key={c.id} value={c.id}>
                {pickLocalized(locale, c.nameBn, c.nameEn)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="adv-exp" className="label-text !text-xs">
            {t.advocate.expertise}
          </label>
          <select id="adv-exp" name="expertiseId" defaultValue={expertiseId} className="input-field !py-2">
            <option value="">{t.common.all}</option>
            {expertises.map((e) => (
              <option key={e.id} value={e.id}>
                {pickLocalized(locale, e.nameBn, e.nameEn)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-6">
          <label htmlFor="adv-sort" className="text-xs font-medium text-slate-600">
            {t.advocate.sortNeutral}:
          </label>
          <select id="adv-sort" name="sort" defaultValue={sort} className="input-field !w-auto !py-1.5 !text-xs">
            <option value="name">{t.advocate.sortNameAsc}</option>
            <option value="recent">{t.advocate.sortRecentlyVerified}</option>
          </select>
          <div className="ml-auto flex gap-2">
            <Link href="/advocates" className="btn-secondary !py-1.5 !text-xs">
              {t.common.reset}
            </Link>
            <button type="submit" className="btn-primary !py-1.5 !text-xs">
              {t.common.filter}
            </button>
          </div>
        </div>
      </form>

      {advocates.length === 0 ? (
        <div className="card mt-6 p-10 text-center text-sm text-slate-600">
          {t.common.noData}
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {advocates.map((adv) => {
            const name = pickLocalized(locale, adv.fullNameBn, adv.fullNameEn);
            const photoUrl = getPublicFileUrl(adv.photoKey);
            return (
              <Link
                key={adv.id}
                href={`/advocates/${adv.slug}`}
                className="card flex flex-col p-5 transition hover:border-civic-300 hover:shadow-md"
              >
                <div className="flex items-start gap-3.5">
                  {photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoUrl}
                      alt={name}
                      className="h-14 w-14 shrink-0 rounded-full border border-slate-200 object-cover"
                    />
                  ) : (
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-civic-50 text-civic-700">
                      <User className="h-6 w-6" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-base font-bold text-slate-900">{name}</h2>
                    <span className="badge mt-1 bg-civic-50 text-civic-800">
                      {t.common.verified}
                    </span>
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-600">
                      <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {formatNum(adv.yearsOfPractice, locale)} {t.advocate.yearsSuffix}
                      {adv.barAssociationName ? ` • ${adv.barAssociationName}` : ""}
                    </p>
                  </div>
                </div>

                {adv.chamberAddress && (
                  <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="line-clamp-2">{adv.chamberAddress}</span>
                  </p>
                )}

                {adv.expertiseAreas.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {adv.expertiseAreas.map((e) => (
                      <span
                        key={e.expertiseArea.id}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {pickLocalized(locale, e.expertiseArea.nameBn, e.expertiseArea.nameEn)}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
