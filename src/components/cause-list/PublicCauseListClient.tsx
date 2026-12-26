"use client";

/**
 * [বাংলা নোট] পাবলিক `/cause-list` সার্চ: মামলার ধরন/নম্বর/সাল (ধনাত্মক পূর্ণসংখ্যা), বিভাগ→জেলা→আদালতের ধরন→আদালত ও তারিখ, এবং পক্ষের নাম দিয়ে সার্চ।
 */

import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, RotateCcw } from "lucide-react";
import { useI18n } from "@/i18n/client";
import {
  COURT_CATEGORY_LABELS,
  getCourtCategoryForType,
  type CourtCategory,
} from "@/lib/court-templates";
import { formatDateDDMMYYYY, formatNum } from "@/lib/utils";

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

interface CaseTypeItem {
  id: string;
  code: string;
  nameBn: string;
  nameEn: string;
}

export interface PublicCauseListRow {
  id: string;
  caseNumber: string;
  caseYear: number;
  sideRepresented: string;
  partyOneShortName: string;
  partyTwoShortName: string;
  nextDate: string | null; // ISO YYYY-MM-DD
  nextStage: string | null;
  court: { id: string; slug: string; nameBn: string; nameEn: string };
  caseType: { id: string; code: string; nameBn: string; nameEn: string };
  advocate: { slug: string; fullNameBn: string; fullNameEn: string };
}

const ORDERED_GROUPS: CourtCategory[] = [
  "CIVIL_AND_SESSIONS",
  "JUDICIAL_MAGISTRACY",
  "METROPOLITAN_MAGISTRACY",
  "TRIBUNALS_AND_SPECIAL",
  "SUPREME",
];

export function PublicCauseListClient({
  divisions,
  districts,
  courts,
  caseTypes,
  initialRows,
  initialFilters,
}: {
  divisions: DivisionItem[];
  districts: DistrictItem[];
  courts: CourtItem[];
  caseTypes: CaseTypeItem[];
  initialRows: PublicCauseListRow[];
  initialFilters: {
    caseTypeId: string;
    caseNumber: string;
    caseYear: string;
    divisionId: string;
    districtId: string;
    group: string;
    courtId: string;
    date: string;
    party: string;
  };
}) {
  const { locale, t } = useI18n();
  const isBn = locale === "bn";
  const pick = (item: { nameBn: string; nameEn: string }) =>
    isBn ? item.nameBn : item.nameEn;

  const [caseTypeId, setCaseTypeId] = useState(initialFilters.caseTypeId);
  const [caseNumber, setCaseNumber] = useState(initialFilters.caseNumber);
  const [caseYear, setCaseYear] = useState(initialFilters.caseYear);

  const [divisionId, setDivisionId] = useState(initialFilters.divisionId);
  const [districtId, setDistrictId] = useState(initialFilters.districtId);
  const [group, setGroup] = useState(initialFilters.group);
  const [courtId, setCourtId] = useState(initialFilters.courtId);
  const [date, setDate] = useState(initialFilters.date);

  const [party, setParty] = useState(initialFilters.party);

  const [rows, setRows] = useState<PublicCauseListRow[]>(initialRows);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  // Strict cascading Division -> District -> Court Type -> Court
  const visibleDistricts = useMemo(
    () => (divisionId ? districts.filter((d) => d.divisionId === divisionId) : districts),
    [districts, divisionId]
  );

  const districtCourts = useMemo(
    () =>
      courts.filter((c) => {
        if (divisionId && c.divisionId !== divisionId) return false;
        if (districtId && c.districtId !== districtId) return false;
        return true;
      }),
    [courts, divisionId, districtId]
  );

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

  const typeFilteredCourts = useMemo(
    () =>
      group
        ? districtCourts.filter((c) => getCourtCategoryForType(c.courtType) === group)
        : districtCourts,
    [districtCourts, group]
  );

  async function runSearch(overrides?: Partial<{
    caseTypeId: string;
    caseNumber: string;
    caseYear: string;
    divisionId: string;
    districtId: string;
    group: string;
    courtId: string;
    date: string;
    party: string;
  }>) {
    const f = {
      caseTypeId: overrides?.caseTypeId ?? caseTypeId,
      caseNumber: overrides?.caseNumber ?? caseNumber,
      caseYear: overrides?.caseYear ?? caseYear,
      divisionId: overrides?.divisionId ?? divisionId,
      districtId: overrides?.districtId ?? districtId,
      group: overrides?.group ?? group,
      courtId: overrides?.courtId ?? courtId,
      date: overrides?.date ?? date,
      party: overrides?.party ?? party,
    };

    // Validate positive integer year if entered
    if (f.caseYear.trim() !== "") {
      if (!/^[1-9]\d*$/.test(f.caseYear.trim())) {
        setErr(
          isBn
            ? "সালের ঘরে শুধুমাত্র ধনাত্মক পূর্ণসংখ্যা লিখুন (যেমন: 2025)।"
            : "Year must be a positive whole number (e.g. 2025)."
        );
        return;
      }
    }

    setErr(null);
    setLoading(true);
    try {
      const apiParams = new URLSearchParams();
      if (f.caseTypeId) apiParams.set("caseTypeId", f.caseTypeId);
      if (f.caseNumber.trim()) apiParams.set("caseNumber", f.caseNumber.trim());
      if (f.caseYear.trim()) apiParams.set("caseYear", f.caseYear.trim());
      if (f.courtId) apiParams.set("courtId", f.courtId);
      if (f.date) apiParams.set("date", f.date);
      if (f.party.trim()) apiParams.set("party", f.party.trim());
      apiParams.set("pageSize", "50");

      // Reflect clean filters in browser URL
      const urlParams = new URLSearchParams(apiParams);
      urlParams.delete("pageSize");
      if (f.divisionId) urlParams.set("divisionId", f.divisionId);
      if (f.districtId) urlParams.set("districtId", f.districtId);
      if (f.group) urlParams.set("group", f.group);
      const qs = urlParams.toString();
      window.history.replaceState(null, "", qs ? `/cause-list?${qs}` : "/cause-list");

      const res = await fetch(`/api/public/cause-list?${apiParams.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Search failed");
        return;
      }

      let items: PublicCauseListRow[] = (data.items ?? []).map(
        (c: PublicCauseListRow & { nextDate: string | null }) => ({
          ...c,
          nextDate: c.nextDate ? c.nextDate.slice(0, 10) : null,
        })
      );

      // Client-side narrow when user selected Division / District / Group without choosing a single Court
      if (!f.courtId && (f.divisionId || f.districtId || f.group)) {
        const allowedCourtIds = new Set(
          courts
            .filter((c) => {
              if (f.divisionId && c.divisionId !== f.divisionId) return false;
              if (f.districtId && c.districtId !== f.districtId) return false;
              if (f.group && getCourtCategoryForType(c.courtType) !== f.group) return false;
              return true;
            })
            .map((c) => c.id)
        );
        items = items.filter((r) => allowedCourtIds.has(r.court.id));
      }

      setRows(items);
    } catch {
      setErr(isBn ? "সার্চ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।" : "Network error while searching.");
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    const empty = {
      caseTypeId: "",
      caseNumber: "",
      caseYear: "",
      divisionId: "",
      districtId: "",
      group: "",
      courtId: "",
      date: "",
      party: "",
    };
    setCaseTypeId("");
    setCaseNumber("");
    setCaseYear("");
    setDivisionId("");
    setDistrictId("");
    setGroup("");
    setCourtId("");
    setDate("");
    setParty("");
    void runSearch(empty);
  }

  function handleYearChange(raw: string) {
    // Allow empty string or positive integers only (strip '-', '.', 'e', '+', leading zeros)
    const digitsOnly = raw.replace(/\D/g, "").replace(/^0+/, "");
    setCaseYear(digitsOnly.slice(0, 4));
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch();
        }}
        className="card space-y-5 p-4 sm:p-6"
      >
        {err && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {err}
          </div>
        )}

        {/* Section 1: Search by Case Type, Number & Year */}
        <div className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-civic-900">
            {isBn
              ? "মামলার ধরন, নম্বর ও সাল দিয়ে খুঁজুন"
              : "Search by Case Type, Number & Year"}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="cl-type" className="label-text !text-xs">
                {t.case.caseType}
              </label>
              <select
                id="cl-type"
                value={caseTypeId}
                onChange={(e) => setCaseTypeId(e.target.value)}
                className="input-field !py-2"
              >
                <option value="">{t.common.all}</option>
                {caseTypes.map((ct) => (
                  <option key={ct.id} value={ct.id}>
                    {ct.code} — {pick(ct)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cl-num" className="label-text !text-xs">
                {t.case.caseNumber}
              </label>
              <input
                id="cl-num"
                value={caseNumber}
                onChange={(e) => setCaseNumber(e.target.value)}
                placeholder={isBn ? "যেমন: 101" : "e.g. 101"}
                className="input-field !py-2"
              />
            </div>
            <div>
              <label htmlFor="cl-year" className="label-text !text-xs">
                {t.case.year}
              </label>
              <input
                id="cl-year"
                type="number"
                inputMode="numeric"
                min={1}
                max={2100}
                step={1}
                value={caseYear}
                onKeyDown={(e) => {
                  if (["-", "+", ".", "e", "E"].includes(e.key)) e.preventDefault();
                }}
                onChange={(e) => handleYearChange(e.target.value)}
                placeholder={isBn ? "যেমন: 2025" : "e.g. 2025"}
                className="input-field !py-2"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Division -> District -> Court Type -> Court + Date */}
        <div className="space-y-2.5 border-t border-slate-100 pt-4">
          <h2 className="text-xs font-bold uppercase tracking-wide text-civic-900">
            {isBn
              ? "অথবা বিভাগ → জেলা → আদালতের ধরন → আদালত ও তারিখ দিয়ে খুঁজুন"
              : "Or Search by Division → District → Court Type → Court & Date"}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label htmlFor="cl-div" className="label-text !text-xs">
                {t.advocate.division}
              </label>
              <select
                id="cl-div"
                value={divisionId}
                onChange={(e) => {
                  setDivisionId(e.target.value);
                  setDistrictId("");
                  setGroup("");
                  setCourtId("");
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
              <label htmlFor="cl-dist" className="label-text !text-xs">
                {t.advocate.district}
              </label>
              <select
                id="cl-dist"
                value={districtId}
                onChange={(e) => {
                  const nextDist = e.target.value;
                  setDistrictId(nextDist);
                  if (nextDist) {
                    const match = districts.find((x) => x.id === nextDist);
                    if (match) setDivisionId(match.divisionId);
                  }
                  setGroup("");
                  setCourtId("");
                }}
                className="input-field !py-2"
              >
                <option value="">{t.common.all}</option>
                {visibleDistricts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {pick(d)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cl-group" className="label-text !text-xs">
                {t.courts.type}
              </label>
              <select
                id="cl-group"
                value={group}
                onChange={(e) => {
                  setGroup(e.target.value);
                  setCourtId("");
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
              <label htmlFor="cl-court" className="label-text !text-xs">
                {t.case.court}
              </label>
              <select
                id="cl-court"
                value={courtId}
                disabled={typeFilteredCourts.length === 0}
                onChange={(e) => setCourtId(e.target.value)}
                className="input-field !py-2 disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">
                  {typeFilteredCourts.length === 0
                    ? isBn
                      ? "বিদ্যমান আদালত নেই"
                      : "No active courts"
                    : t.common.all}
                </option>
                {typeFilteredCourts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pick(c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cl-date" className="label-text !text-xs">
                {isBn ? "তারিখ" : "Date"}
              </label>
              <input
                id="cl-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field !py-2"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Party Name */}
        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="cl-party" className="label-text !text-xs">
              {isBn ? "অথবা পক্ষের নাম দিয়ে খুঁজুন" : "Or Search by Party Name"}
            </label>
            <input
              id="cl-party"
              value={party}
              onChange={(e) => setParty(e.target.value)}
              placeholder={isBn ? "পক্ষের সংক্ষিপ্ত নাম লিখুন..." : "Enter short party name..."}
              className="input-field !py-2"
            />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleReset} className="btn-secondary !py-2">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t.common.reset}
            </button>
            <button type="submit" disabled={loading} className="btn-primary !py-2">
              <Search className="h-4 w-4" aria-hidden="true" />
              {loading ? t.common.loading : t.common.search}
            </button>
          </div>
        </div>
      </form>

      {/* Results Table */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            {isBn ? "পাওয়া গেছে:" : "Results:"}{" "}
            <strong className="text-slate-900">{formatNum(rows.length, locale)}</strong>
          </span>
        </div>
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">{isBn ? "তারিখ" : "Date"}</th>
                <th className="px-4 py-3">{t.case.caseType}</th>
                <th className="px-4 py-3">{t.case.court}</th>
                <th className="px-4 py-3">{t.case.parties}</th>
                <th className="px-4 py-3">{isBn ? "পর্যায়" : "Stage"}</th>
                <th className="px-4 py-3">{t.nav.advocates}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    {t.common.noData}
                  </td>
                </tr>
              ) : (
                rows.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {c.nextDate
                        ? formatDateDDMMYYYY(`${c.nextDate}T00:00:00Z`, locale, {
                            isDateOnly: true,
                          })
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">
                      {c.caseType.code} {c.caseNumber}/{c.caseYear}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/courts/${c.court.slug}`}
                        className="hover:text-civic-700 hover:underline"
                      >
                        {pick(c.court)}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {c.partyOneShortName} vs {c.partyTwoShortName}
                      <div className="text-xs text-slate-500">
                        {(t.case.sides as Record<string, string>)[c.sideRepresented] ??
                          c.sideRepresented}
                      </div>
                    </td>
                    <td className="px-4 py-3">{c.nextStage || "—"}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/advocates/${c.advocate.slug}`}
                        className="font-medium text-civic-700 hover:underline"
                      >
                        {isBn ? c.advocate.fullNameBn : c.advocate.fullNameEn}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
