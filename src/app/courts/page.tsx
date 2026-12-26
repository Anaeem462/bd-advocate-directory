import Link from "next/link";
import type { CourtType, Prisma } from "@prisma/client";
import { Building2, MapPin, Users } from "lucide-react";
import { getDictionary, getServerLocale, pickLocalized } from "@/i18n";
import { prisma } from "@/lib/db";
import { formatDateDDMMYYYY, formatNum } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CourtsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const divisionId = typeof sp.divisionId === "string" ? sp.divisionId : "";
  const districtId = typeof sp.districtId === "string" ? sp.districtId : "";
  const courtType = typeof sp.courtType === "string" ? sp.courtType : "";

  const where: Prisma.CourtWhereInput = {
    isActive: true,
    ...(districtId
      ? { districtId }
      : divisionId
      ? { district: { divisionId } }
      : {}),
    ...(courtType ? { courtType: courtType as CourtType } : {}),
  };

  const [divisions, districts, courts] = await Promise.all([
    prisma.division.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.district.findMany({
      where: divisionId ? { divisionId } : undefined,
      orderBy: { nameEn: "asc" },
    }),
    prisma.court.findMany({
      where,
      include: {
        district: { include: { division: true } },
        _count: {
          select: {
            advocates: {
              where: {
                advocate: { verificationStatus: "VERIFIED", user: { status: "ACTIVE" } },
              },
            },
          },
        },
      },
      orderBy: [{ district: { division: { sortOrder: "asc" } } }, { nameEn: "asc" }],
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">{t.courts.title}</h1>
      <p className="mt-1 text-sm text-slate-600">{t.courts.subtitle}</p>
      <p className="mt-2 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs text-slate-700">
        {t.courts.noScrapeNote}
      </p>

      <form method="GET" className="card mt-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
        <div>
          <label htmlFor="c-div" className="label-text !text-xs">{t.advocate.division}</label>
          <select id="c-div" name="divisionId" defaultValue={divisionId} className="input-field !py-2">
            <option value="">{t.common.all}</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.id}>{pickLocalized(locale, d.nameBn, d.nameEn)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="c-dist" className="label-text !text-xs">{t.advocate.district}</label>
          <select id="c-dist" name="districtId" defaultValue={districtId} className="input-field !py-2">
            <option value="">{t.common.all}</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>{pickLocalized(locale, d.nameBn, d.nameEn)}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="c-type" className="label-text !text-xs">{t.courts.type}</label>
          <select id="c-type" name="courtType" defaultValue={courtType} className="input-field !py-2">
            <option value="">{t.common.all}</option>
            {Object.entries(t.courts.types).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="btn-primary flex-1 !py-2">{t.common.filter}</button>
          <Link href="/courts" className="btn-secondary !py-2">{t.common.reset}</Link>
        </div>
      </form>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {courts.map((c) => (
          <Link
            key={c.id}
            href={`/courts/${c.slug}`}
            className="card p-5 transition hover:border-civic-300 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {pickLocalized(locale, c.nameBn, c.nameEn)}
                </h2>
                <p className="mt-1 text-xs font-medium text-civic-700">
                  {t.courts.types[c.courtType]}
                </p>
              </div>
              <Building2 className="h-5 w-5 shrink-0 text-civic-700" aria-hidden="true" />
            </div>

            <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span>
                {pickLocalized(locale, c.district.nameBn, c.district.nameEn)},{" "}
                {pickLocalized(locale, c.district.division.nameBn, c.district.division.nameEn)}
                {c.address ? ` — ${c.address}` : ""}
              </span>
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {formatNum(c._count.advocates, locale)} {t.common.verified}
              </span>
              <span>
                {t.courts.lastUpdated}: {formatDateDDMMYYYY(c.lastUpdatedAt, locale)}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
