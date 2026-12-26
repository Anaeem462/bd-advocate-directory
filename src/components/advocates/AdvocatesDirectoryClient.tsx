"use client";

/**
 * [বাংলা নোট] পাবলিক `/advocates` ডিরেক্টরি: নাম, বিশেষজ্ঞতা ও বিভাগ→জেলা→আদালতের ধরন→আদালত ফিল্টারসহ ছবি ও অপ্ট-ইন মোবাইল নম্বর প্রদর্শন।
 */

import Link from "next/link";
import { useMemo, useState } from "react";
import { Briefcase, MapPin, Phone, RotateCcw, Search, ShieldCheck } from "lucide-react";
import { useI18n } from "@/i18n/client";
import {
  COURT_CATEGORY_LABELS,
  getCourtCategoryForType,
  type CourtCategory,
} from "@/lib/court-templates";
import { formatNum } from "@/lib/utils";

interface DivisionItem {
  id: string;
  nameBn: string;
  nameEn: string;
}

interface DistrictItem {
  id: string;
  divisionId: string;
  nameBn: string;
  nameEn: string;
}

interface CourtItem {
  id: string;
  districtId: string;
  divisionId: string;
  nameBn: string;
  nameEn: string;
  courtType: string;
}

interface ExpertiseItem {
  id: string;
  slug: string;
  nameBn: string;
  nameEn: string;
}

export interface AdvocateCardDTO {
  id: string;
  slug: string;
  fullNameBn: string;
  fullNameEn: string;
  photoUrl: string | null;
  barAssociationName: string | null;
  yearsOfPractice: number;
  languages: string[];
  chamberAddress: string | null;
  verifiedAt: string | null;
  mobile: string | null;
  courts: Array<{
    id: string;
    slug: string;
    nameBn: string;
    nameEn: string;
    courtType: string;
    districtId: string;
    divisionId: string;
  }>;
  expertiseAreas: ExpertiseItem[];
}

const ORDERED_GROUPS: CourtCategory[] = [
  "CIVIL_AND_SESSIONS",
  "JUDICIAL_MAGISTRACY",
  "METROPOLITAN_MAGISTRACY",
  "TRIBUNALS_AND_SPECIAL",
  "SUPREME",
];

function getInitials(name: string): string {
  const cleaned = name
    .replace(/\[.*?\]/g, "")
    .replace(/অ্যাডভোকেট|Advocate|Adv\.?/gi, "")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "A";
  if (parts.length === 1) return parts[0]!.slice(0, 2);
  return `${parts[0]!.slice(0, 1)}${parts[1]!.slice(0, 1)}`;
}

export function AdvocatesDirectoryClient({
  advocates,
  divisions,
  districts,
  courts,
  expertises,
  initialFilters,
}: {
  advocates: AdvocateCardDTO[];
  divisions: DivisionItem[];
  districts: DistrictItem[];
  courts: CourtItem[];
  expertises: ExpertiseItem[];
  initialFilters: {
    q: string;
    divisionId: string;
    districtId: string;
    group: string;
    courtId: string;
    expertiseId: string;
    sort: "name" | "recent";
  };
}) {
  const { locale, t } = useI18n();
  const isBn = locale === "bn";
  const pick = (item: { nameBn: string; nameEn: string }) =>
    isBn ? item.nameBn : item.nameEn;

  const [q, setQ] = useState(initialFilters.q);
  const [divisionId, setDivisionId] = useState(initialFilters.divisionId);
  const [districtId, setDistrictId] = useState(initialFilters.districtId);
  const [group, setGroup] = useState(initialFilters.group);
  const [courtId, setCourtId] = useState(initialFilters.courtId);
  const [expertiseId, setExpertiseId] = useState(initialFilters.expertiseId);
  const [sort, setSort] = useState<"name" | "recent">(initialFilters.sort);

  function syncUrl(next: {
    q: string;
    divisionId: string;
    districtId: string;
    group: string;
    courtId: string;
    expertiseId: string;
    sort: "name" | "recent";
  }) {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (next.q.trim()) params.set("q", next.q.trim());
    if (next.divisionId) params.set("divisionId", next.divisionId);
    if (next.districtId) params.set("districtId", next.districtId);
    if (next.group) params.set("group", next.group);
    if (next.courtId) params.set("courtId", next.courtId);
    if (next.expertiseId) params.set("expertiseId", next.expertiseId);
    if (next.sort !== "name") params.set("sort", next.sort);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/advocates?${qs}` : "/advocates");
  }

  // Strictly ONLY districts inside the selected division
  const visibleDistricts = useMemo(
    () => (divisionId ? districts.filter((d) => d.divisionId === divisionId) : districts),
    [districts, divisionId]
  );

  // Strictly active courts inside selected division + district
  const districtCourts = useMemo(
    () =>
      courts.filter((c) => {
        if (divisionId && c.divisionId !== divisionId) return false;
        if (districtId && c.districtId !== districtId) return false;
        return true;
      }),
    [courts, divisionId, districtId]
  );

  // Court category counts inside selected division/district
  const groupCounts = useMemo(() => {
    const counts: Record<CourtCategory, number> = {
      SUPREME: 0,
      CIVIL_AND_SESSIONS: 0,
      JUDICIAL_MAGISTRACY: 0,
      METROPOLITAN_MAGISTRACY: 0,
      TRIBUNALS_AND_SPECIAL: 0,
    };
    for (const c of districtCourts) {
      counts[getCourtCategoryForType(c.courtType)] += 1;
    }
    return counts;
  }, [districtCourts]);

  // Courts filtered by selected category
  const visibleCourts = useMemo(
    () =>
      group
        ? districtCourts.filter((c) => getCourtCategoryForType(c.courtType) === group)
        : districtCourts,
    [districtCourts, group]
  );

  // Neutral filtered advocate list (NEVER sorted by outcome stats!)
  const filteredAdvocates = useMemo(() => {
    const qLower = q.trim().toLowerCase();
    const list = advocates.filter((adv) => {
      if (qLower) {
        const match =
          adv.fullNameBn.toLowerCase().includes(qLower) ||
          adv.fullNameEn.toLowerCase().includes(qLower) ||
          (adv.barAssociationName ?? "").toLowerCase().includes(qLower);
        if (!match) return false;
      }
      if (expertiseId) {
        if (!adv.expertiseAreas.some((e) => e.id === expertiseId)) return false;
      }
      if (courtId) {
        if (!adv.courts.some((c) => c.id === courtId)) return false;
      } else if (group) {
        if (
          !adv.courts.some((c) => {
            if (districtId && c.districtId !== districtId) return false;
            if (divisionId && c.divisionId !== divisionId) return false;
            return getCourtCategoryForType(c.courtType) === group;
          })
        ) {
          return false;
        }
      } else if (districtId) {
        if (!adv.courts.some((c) => c.districtId === districtId)) return false;
      } else if (divisionId) {
        if (!adv.courts.some((c) => c.divisionId === divisionId)) return false;
      }
      return true;
    });

    if (sort === "recent") {
      return [...list].sort((a, b) => {
        const tA = a.verifiedAt ? new Date(a.verifiedAt).getTime() : 0;
        const tB = b.verifiedAt ? new Date(b.verifiedAt).getTime() : 0;
        if (tB !== tA) return tB - tA;
        return a.fullNameEn.localeCompare(b.fullNameEn);
      });
    }
    return [...list].sort((a, b) =>
      (isBn ? a.fullNameBn : a.fullNameEn).localeCompare(
        isBn ? b.fullNameBn : b.fullNameEn
      )
    );
  }, [advocates, q, divisionId, districtId, group, courtId, expertiseId, sort, isBn]);

  function onReset() {
    const empty = {
      q: "",
      divisionId: "",
      districtId: "",
      group: "",
      courtId: "",
      expertiseId: "",
      sort: "name" as const,
    };
    setQ("");
    setDivisionId("");
    setDistrictId("");
    setGroup("");
    setCourtId("");
    setExpertiseId("");
    setSort("name");
    syncUrl(empty);
  }

  const hasFilters = Boolean(q || divisionId || districtId || group || courtId || expertiseId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.advocate.directoryTitle}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.advocate.directorySubtitle}</p>
        </div>
        <span className="badge bg-civic-50 text-civic-800 ring-1 ring-civic-200">
          {formatNum(filteredAdvocates.length, locale)}{" "}
          {isBn ? "জন যাচাইকৃত আইনজীবী" : t.common.verified}
        </span>
      </div>

      {/* Instant Cascading Search Card */}
      <div className="card space-y-4 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <label htmlFor="adv-q" className="label-text !text-xs">
              {isBn ? "আইনজীবীর নাম" : "Advocate Name"}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="adv-q"
                type="search"
                value={q}
                onChange={(e) => {
                  const val = e.target.value;
                  setQ(val);
                  syncUrl({ q: val, divisionId, districtId, group, courtId, expertiseId, sort });
                }}
                placeholder={
                  isBn
                    ? "আইনজীবীর নাম বা বার অ্যাসোসিয়েশন লিখুন..."
                    : "Search advocate name or bar association..."
                }
                className="input-field !py-2 !pl-9"
              />
            </div>
          </div>

          <div>
            <label htmlFor="adv-exp" className="label-text !text-xs">
              {t.advocate.expertise}
            </label>
            <select
              id="adv-exp"
              value={expertiseId}
              onChange={(e) => {
                const val = e.target.value;
                setExpertiseId(val);
                syncUrl({ q, divisionId, districtId, group, courtId, expertiseId: val, sort });
              }}
              className="input-field !py-2"
            >
              <option value="">{t.common.all}</option>
              {expertises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {pick(ex)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Strict Cascading: Division -> District -> Court Type -> Court */}
        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="adv-div" className="label-text !text-xs">
              {t.advocate.division}
            </label>
            <select
              id="adv-div"
              value={divisionId}
              onChange={(e) => {
                const nextDiv = e.target.value;
                setDivisionId(nextDiv);
                setDistrictId("");
                setGroup("");
                setCourtId("");
                syncUrl({
                  q,
                  divisionId: nextDiv,
                  districtId: "",
                  group: "",
                  courtId: "",
                  expertiseId,
                  sort,
                });
              }}
              className="input-field !py-2"
            >
              <option value="">{t.common.all}</option>
              {divisions.map((d) => (
                <option key={d.id} value={d.id}>
                  {pick(d)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="adv-dist" className="label-text !text-xs">
              {t.advocate.district}
            </label>
            <select
              id="adv-dist"
              value={districtId}
              onChange={(e) => {
                const nextDist = e.target.value;
                const autoDiv = nextDist
                  ? districts.find((d) => d.id === nextDist)?.divisionId ?? divisionId
                  : divisionId;
                setDivisionId(autoDiv);
                setDistrictId(nextDist);
                setGroup("");
                setCourtId("");
                syncUrl({
                  q,
                  divisionId: autoDiv,
                  districtId: nextDist,
                  group: "",
                  courtId: "",
                  expertiseId,
                  sort,
                });
              }}
              className="input-field !py-2"
            >
              <option value="">
                {divisionId
                  ? isBn
                    ? `এই বিভাগের সকল জেলা (${formatNum(visibleDistricts.length, locale)})`
                    : `All in division (${visibleDistricts.length})`
                  : t.common.all}
              </option>
              {visibleDistricts.map((d) => (
                <option key={d.id} value={d.id}>
                  {pick(d)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="adv-group" className="label-text !text-xs">
              {t.courts.type}
            </label>
            <select
              id="adv-group"
              value={group}
              onChange={(e) => {
                const nextGroup = e.target.value;
                setGroup(nextGroup);
                setCourtId("");
                syncUrl({
                  q,
                  divisionId,
                  districtId,
                  group: nextGroup,
                  courtId: "",
                  expertiseId,
                  sort,
                });
              }}
              className="input-field !py-2"
            >
              <option value="">{t.common.all}</option>
              {ORDERED_GROUPS.map((cat) => {
                const cnt = groupCounts[cat];
                if (cnt === 0) return null;
                return (
                  <option key={cat} value={cat}>
                    {isBn ? COURT_CATEGORY_LABELS[cat].bn : COURT_CATEGORY_LABELS[cat].en} (
                    {formatNum(cnt, locale)})
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label htmlFor="adv-court" className="label-text !text-xs">
              {t.advocate.court}
            </label>
            <select
              id="adv-court"
              value={courtId}
              disabled={visibleCourts.length === 0}
              onChange={(e) => {
                const nextCourt = e.target.value;
                setCourtId(nextCourt);
                syncUrl({
                  q,
                  divisionId,
                  districtId,
                  group,
                  courtId: nextCourt,
                  expertiseId,
                  sort,
                });
              }}
              className="input-field !py-2 disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="">
                {visibleCourts.length === 0
                  ? isBn
                    ? "বিদ্যমান আদালত নেই"
                    : "No active courts"
                  : t.common.all}
              </option>
              {visibleCourts.map((c) => (
                <option key={c.id} value={c.id}>
                  {pick(c)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2">
            <label htmlFor="adv-sort" className="text-xs font-medium text-slate-600">
              {t.advocate.sortNeutral}:
            </label>
            <select
              id="adv-sort"
              value={sort}
              onChange={(e) => {
                const nextSort = e.target.value === "recent" ? "recent" : "name";
                setSort(nextSort);
                syncUrl({
                  q,
                  divisionId,
                  districtId,
                  group,
                  courtId,
                  expertiseId,
                  sort: nextSort,
                });
              }}
              className="input-field !w-auto !py-1.5 !text-xs"
            >
              <option value="name">{t.advocate.sortNameAsc}</option>
              <option value="recent">{t.advocate.sortRecentlyVerified}</option>
            </select>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={onReset}
              className="btn-secondary !px-3 !py-1.5 !text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t.common.reset}
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {filteredAdvocates.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-600">
          {t.common.noData}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAdvocates.map((adv) => {
            const name = isBn ? adv.fullNameBn : adv.fullNameEn;
            const initials = getInitials(name);
            return (
              <div
                key={adv.id}
                className="card flex flex-col p-5 transition hover:border-civic-300 hover:shadow-md"
              >
                <div className="flex items-start gap-3.5">
                  <Link href={`/advocates/${adv.slug}`} className="shrink-0">
                    {adv.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={adv.photoUrl}
                        alt={name}
                        className="h-16 w-16 rounded-full border-2 border-civic-100 object-cover shadow-sm"
                      />
                    ) : (
                      <span
                        className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-civic-200 bg-civic-50 text-lg font-bold text-civic-800 shadow-sm"
                        aria-hidden="true"
                      >
                        {initials}
                      </span>
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/advocates/${adv.slug}`}
                      className="block truncate text-base font-bold text-slate-900 hover:text-civic-800 hover:underline"
                    >
                      {name}
                    </Link>
                    <span className="badge mt-1 bg-civic-50 text-civic-800">
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      {t.common.verified}
                    </span>
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-600">
                      <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {formatNum(adv.yearsOfPractice, locale)} {t.advocate.yearsSuffix}
                      {adv.barAssociationName ? ` • ${adv.barAssociationName}` : ""}
                    </p>
                  </div>
                </div>

                {adv.mobile && (
                  <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-civic-800">
                    <Phone className="h-4 w-4 shrink-0 text-civic-700" aria-hidden="true" />
                    <a href={`tel:${adv.mobile}`} className="hover:underline">
                      {adv.mobile}
                    </a>
                  </p>
                )}

                {adv.chamberAddress && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="line-clamp-2">{adv.chamberAddress}</span>
                  </p>
                )}

                {adv.expertiseAreas.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {adv.expertiseAreas.map((e) => (
                      <span
                        key={e.id}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {pick(e)}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-auto pt-4">
                  <Link
                    href={`/advocates/${adv.slug}`}
                    className="btn-secondary w-full !py-1.5 !text-xs"
                  >
                    {isBn ? "পূর্ণ প্রোফাইল দেখুন" : "View Full Profile"}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
