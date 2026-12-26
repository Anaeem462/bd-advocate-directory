"use client";

/**
 * [বাংলা নোট] পাবলিক `/courts` পেজের ৪-ধাপের ইনস্ট্যান্ট ক্যাসকেডিং ব্রাউজার (বিভাগ → জেলা → আদালতের ধরন → নির্দিষ্ট আদালত)।
 */

import Link from "next/link";
import { useMemo, useState } from "react";
import { Building2, MapPin, Users, RotateCcw } from "lucide-react";
import { useI18n } from "@/i18n/client";
import {
  COURT_CATEGORY_LABELS,
  getCourtCategoryForType,
  type CourtCategory,
} from "@/lib/court-templates";
import { formatDateDDMMYYYY, formatNum } from "@/lib/utils";

export interface BrowserDivision {
  id: string;
  nameBn: string;
  nameEn: string;
}

export interface BrowserDistrict {
  id: string;
  divisionId: string;
  nameBn: string;
  nameEn: string;
}

export interface BrowserCourt {
  id: string;
  slug: string;
  districtId: string;
  divisionId: string;
  nameBn: string;
  nameEn: string;
  courtType: string;
  unitNumber: number | null;
  address: string | null;
  lastUpdatedAt: string;
  verifiedAdvocatesCount: number;
  parentCourtNameBn: string | null;
  parentCourtNameEn: string | null;
}

const ORDERED_GROUPS: CourtCategory[] = [
  "CIVIL_AND_SESSIONS",
  "JUDICIAL_MAGISTRACY",
  "METROPOLITAN_MAGISTRACY",
  "TRIBUNALS_AND_SPECIAL",
  "SUPREME",
];

export function CourtsBrowserClient({
  divisions,
  districts,
  courts,
  initialDivisionId,
  initialDistrictId,
  initialGroup,
  initialCourtId,
}: {
  divisions: BrowserDivision[];
  districts: BrowserDistrict[];
  courts: BrowserCourt[];
  initialDivisionId: string;
  initialDistrictId: string;
  initialGroup: string;
  initialCourtId: string;
}) {
  const { locale, t } = useI18n();
  const isBn = locale === "bn";
  const pick = (item: { nameBn: string; nameEn: string }) =>
    isBn ? item.nameBn : item.nameEn;

  const [divisionId, setDivisionId] = useState(initialDivisionId);
  const [districtId, setDistrictId] = useState(initialDistrictId);
  const [group, setGroup] = useState(initialGroup);
  const [courtId, setCourtId] = useState(initialCourtId);

  function syncUrl(next: {
    divisionId: string;
    districtId: string;
    group: string;
    courtId: string;
  }) {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams();
    if (next.divisionId) params.set("divisionId", next.divisionId);
    if (next.districtId) params.set("districtId", next.districtId);
    if (next.group) params.set("group", next.group);
    if (next.courtId) params.set("courtId", next.courtId);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/courts?${qs}` : "/courts");
  }

  // Strictly ONLY districts belonging to the selected division
  const visibleDistricts = useMemo(
    () => (divisionId ? districts.filter((d) => d.divisionId === divisionId) : districts),
    [districts, divisionId]
  );

  // Strictly active courts matching selected Division + District
  const districtCourts = useMemo(
    () =>
      courts.filter((c) => {
        if (divisionId && c.divisionId !== divisionId) return false;
        if (districtId && c.districtId !== districtId) return false;
        return true;
      }),
    [courts, divisionId, districtId]
  );

  // Available count per high-level court group inside the selected Division/District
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

  // Courts matching Division + District + Type of Adalot (Group)
  const typeFilteredCourts = useMemo(
    () =>
      group
        ? districtCourts.filter((c) => getCourtCategoryForType(c.courtType) === group)
        : districtCourts,
    [districtCourts, group]
  );

  // Final list after optional specific Adalot selection
  const finalCourts = useMemo(
    () => (courtId ? typeFilteredCourts.filter((c) => c.id === courtId) : typeFilteredCourts),
    [typeFilteredCourts, courtId]
  );

  // Quick lookup maps for labels
  const districtMap = useMemo(
    () => new Map(districts.map((d) => [d.id, d])),
    [districts]
  );
  const divisionMap = useMemo(
    () => new Map(divisions.map((d) => [d.id, d])),
    [divisions]
  );

  // Group final results cleanly by CourtCategory for easy scanning
  const groupedResults = useMemo(() => {
    const buckets: Array<{ category: CourtCategory; items: BrowserCourt[] }> = [];
    for (const cat of ORDERED_GROUPS) {
      const items = finalCourts.filter((c) => getCourtCategoryForType(c.courtType) === cat);
      if (items.length > 0) buckets.push({ category: cat, items });
    }
    return buckets;
  }, [finalCourts]);

  function onDivisionChange(nextDivId: string) {
    const next = { divisionId: nextDivId, districtId: "", group: "", courtId: "" };
    setDivisionId(next.divisionId);
    setDistrictId(next.districtId);
    setGroup(next.group);
    setCourtId(next.courtId);
    syncUrl(next);
  }

  function onDistrictChange(nextDistId: string) {
    const nextDivId = nextDistId
      ? districtMap.get(nextDistId)?.divisionId ?? divisionId
      : divisionId;
    const next = { divisionId: nextDivId, districtId: nextDistId, group: "", courtId: "" };
    setDivisionId(next.divisionId);
    setDistrictId(next.districtId);
    setGroup(next.group);
    setCourtId(next.courtId);
    syncUrl(next);
  }

  function onGroupChange(nextGroup: string) {
    const next = { divisionId, districtId, group: nextGroup, courtId: "" };
    setGroup(next.group);
    setCourtId(next.courtId);
    syncUrl(next);
  }

  function onCourtChange(nextCourtId: string) {
    const next = { divisionId, districtId, group, courtId: nextCourtId };
    setCourtId(next.courtId);
    syncUrl(next);
  }

  function onReset() {
    const next = { divisionId: "", districtId: "", group: "", courtId: "" };
    setDivisionId("");
    setDistrictId("");
    setGroup("");
    setCourtId("");
    syncUrl(next);
  }

  return (
    <div className="space-y-6">
      {/* 4-Step Instant Cascading Selector: Division -> District -> Type of Adalot -> Adalot */}
      <div className="card space-y-4 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* 1. Division */}
          <div>
            <label htmlFor="c-div" className="label-text !text-xs">
              {isBn ? "১. বিভাগ" : "1. Division"}
            </label>
            <select
              id="c-div"
              value={divisionId}
              onChange={(e) => onDivisionChange(e.target.value)}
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

          {/* 2. District (strictly filtered by Division) */}
          <div>
            <label htmlFor="c-dist" className="label-text !text-xs">
              {isBn ? "২. জেলা" : "2. District"}
            </label>
            <select
              id="c-dist"
              value={districtId}
              onChange={(e) => onDistrictChange(e.target.value)}
              className="input-field !py-2"
            >
              <option value="">
                {divisionId
                  ? isBn
                    ? `এই বিভাগের সকল জেলা (${formatNum(visibleDistricts.length, locale)})`
                    : `All districts in division (${visibleDistricts.length})`
                  : t.common.all}
              </option>
              {visibleDistricts.map((d) => (
                <option key={d.id} value={d.id}>
                  {pick(d)}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Type of Adalot (Group) */}
          <div>
            <label htmlFor="c-group" className="label-text !text-xs">
              {isBn ? "৩. আদালতের ধরন" : "3. Type of Court"}
            </label>
            <select
              id="c-group"
              value={group}
              onChange={(e) => onGroupChange(e.target.value)}
              className="input-field !py-2"
            >
              <option value="">
                {isBn
                  ? `সকল ধরন (${formatNum(districtCourts.length, locale)})`
                  : `All types (${districtCourts.length})`}
              </option>
              {ORDERED_GROUPS.map((cat) => {
                const count = groupCounts[cat];
                if (count === 0) return null;
                return (
                  <option key={cat} value={cat}>
                    {isBn ? COURT_CATEGORY_LABELS[cat].bn : COURT_CATEGORY_LABELS[cat].en} (
                    {formatNum(count, locale)})
                  </option>
                );
              })}
            </select>
          </div>

          {/* 4. Specific Existing Court (Adalot) */}
          <div>
            <label htmlFor="c-court" className="label-text !text-xs">
              {isBn ? "৪. আদালত নির্বাচন" : "4. Specific Court"}
            </label>
            <select
              id="c-court"
              value={courtId}
              disabled={typeFilteredCourts.length === 0}
              onChange={(e) => onCourtChange(e.target.value)}
              className="input-field !py-2 disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="">
                {typeFilteredCourts.length === 0
                  ? isBn
                    ? "কোনো বিদ্যমান আদালত নেই"
                    : "No active courts"
                  : isBn
                  ? `সকল বিদ্যমান আদালত (${formatNum(typeFilteredCourts.length, locale)})`
                  : `All existing courts (${typeFilteredCourts.length})`}
              </option>
              {typeFilteredCourts.map((c) => (
                <option key={c.id} value={c.id}>
                  {pick(c)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Group Pills (only categories that actually exist in this selection) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {ORDERED_GROUPS.filter((cat) => groupCounts[cat] > 0).map((cat) => {
              const active = group === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onGroupChange(active ? "" : cat)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-civic-700 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-civic-50 hover:text-civic-900"
                  }`}
                >
                  {isBn ? COURT_CATEGORY_LABELS[cat].bn : COURT_CATEGORY_LABELS[cat].en} (
                  {formatNum(groupCounts[cat], locale)})
                </button>
              );
            })}
          </div>

          {(divisionId || districtId || group || courtId) && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t.common.reset}
            </button>
          )}
        </div>
      </div>

      {/* Results Grouped by Type of Adalot */}
      {groupedResults.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-600">
          {isBn
            ? "নির্বাচিত বিভাগ / জেলায় বর্তমানে কোনো সক্রিয় আদালত নথিভুক্ত নেই।"
            : "No active courts are currently listed for the selected division and district."}
        </div>
      ) : (
        <div className="space-y-6">
          {groupedResults.map(({ category, items }) => (
            <section key={category} className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <h2 className="text-base font-bold text-civic-950">
                  {isBn
                    ? COURT_CATEGORY_LABELS[category].bn
                    : COURT_CATEGORY_LABELS[category].en}
                </h2>
                <span className="badge bg-civic-50 text-civic-800">
                  {formatNum(items.length, locale)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {items.map((c) => {
                  const dist = districtMap.get(c.districtId);
                  const div = divisionMap.get(c.divisionId);
                  return (
                    <Link
                      key={c.id}
                      href={`/courts/${c.slug}`}
                      className="card p-5 transition hover:border-civic-300 hover:shadow-md"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-slate-900">{pick(c)}</h3>
                          <p className="mt-1 text-xs font-medium text-civic-700">
                            {(t.courts.types as Record<string, string>)[c.courtType] ?? c.courtType}
                          </p>
                          {(c.parentCourtNameBn || c.parentCourtNameEn) && (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              ↳ {isBn ? c.parentCourtNameBn || c.parentCourtNameEn : c.parentCourtNameEn || c.parentCourtNameBn}
                            </p>
                          )}
                        </div>
                        <Building2 className="h-5 w-5 shrink-0 text-civic-700" aria-hidden="true" />
                      </div>

                      <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span>
                          {dist ? pick(dist) : ""}, {div ? pick(div) : ""}
                          {c.address ? ` — ${c.address}` : ""}
                        </span>
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatNum(c.verifiedAdvocatesCount, locale)} {t.common.verified}
                        </span>
                        <span>
                          {t.courts.lastUpdated}:{" "}
                          {formatDateDDMMYYYY(c.lastUpdatedAt, locale)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
