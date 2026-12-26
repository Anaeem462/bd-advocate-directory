"use client";

/**
 * [বাংলা নোট] অ্যাডমিন `/admin/courts` ম্যানেজার: বিভাগ→জেলা নির্বাচন, বাল্ক আদালত বিল্ডার (১, ২, ৩…), একক/নতুন আদালত যোগ, CSV ইমপোর্ট ও সক্রিয়/নিষ্ক্রিয় টগল।
 */

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Layers, PlusCircle, Upload, Power } from "lucide-react";
import { useI18n } from "@/i18n/client";
import {
  BANGLADESH_COURT_TEMPLATES,
  COURT_CATEGORY_LABELS,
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

interface CourtRow {
  id: string;
  districtId: string;
  parentCourtId: string | null;
  nameBn: string;
  nameEn: string;
  courtType: string;
  designation: string | null;
  unitNumber: number | null;
  address: string | null;
  source: string;
  lastUpdatedAt: string;
  isActive: boolean;
  district: {
    nameBn: string;
    nameEn: string;
    division: { id: string; nameBn: string; nameEn: string };
  };
  parentCourt: { id: string; nameBn: string; nameEn: string } | null;
}

interface SelectionEntry {
  checked: boolean;
  count: number;
  startFrom: number;
}

const CATEGORIES: CourtCategory[] = [
  "CIVIL_AND_SESSIONS",
  "JUDICIAL_MAGISTRACY",
  "METROPOLITAN_MAGISTRACY",
  "TRIBUNALS_AND_SPECIAL",
];

export function AdminCourtsManager({
  divisions,
  districts,
  courts,
}: {
  divisions: DivisionItem[];
  districts: DistrictItem[];
  courts: CourtRow[];
}) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const isBn = locale === "bn";
  const pick = (item: { nameBn: string; nameEn: string }) =>
    isBn ? item.nameBn : item.nameEn;

  const [tab, setTab] = useState<"bulk" | "single" | "csv">("bulk");

  // Shared Division -> District selection
  const initialDivId = divisions[0]?.id ?? "";
  const [divisionId, setDivisionId] = useState(initialDivId);
  const filteredDistricts = useMemo(
    () => districts.filter((d) => !divisionId || d.divisionId === divisionId),
    [districts, divisionId]
  );
  const [districtId, setDistrictId] = useState(
    () => districts.find((d) => d.divisionId === initialDivId)?.id ?? districts[0]?.id ?? ""
  );
  const [showAllDistrictsInTable, setShowAllDistrictsInTable] = useState(false);

  const selectedDistrict = districts.find((d) => d.id === districtId) ?? null;
  const districtCourts = useMemo(
    () => courts.filter((c) => c.districtId === districtId),
    [courts, districtId]
  );

  // Bulk generator state
  const [selections, setSelections] = useState<Record<string, SelectionEntry>>(() => {
    const map: Record<string, SelectionEntry> = {};
    for (const tpl of BANGLADESH_COURT_TEMPLATES) {
      map[tpl.key] = {
        checked: false,
        count: tpl.suggestedCount,
        startFrom: 1,
      };
    }
    return map;
  });
  const [bulkParentId, setBulkParentId] = useState("");
  const [bulkAddress, setBulkAddress] = useState("");
  const [bulkSource, setBulkSource] = useState("");

  // Single court state
  const [nameBn, setNameBn] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [courtType, setCourtType] = useState("DISTRICT_JUDGE");
  const [parentCourtId, setParentCourtId] = useState("");
  const [unitNumber, setUnitNumber] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState("");

  // CSV state
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvSource, setCsvSource] = useState("");
  const [preview, setPreview] = useState<{
    totalRows: number;
    validCount: number;
    errorCount: number;
    errors: Array<{ row: number; error: string }>;
  } | null>(null);

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function handleDivisionChange(nextDivId: string) {
    setDivisionId(nextDivId);
    const first = districts.find((d) => d.divisionId === nextDivId);
    setDistrictId(first?.id ?? "");
    setBulkParentId("");
    setParentCourtId("");
  }

  function handleDistrictChange(nextDistId: string) {
    setDistrictId(nextDistId);
    setBulkParentId("");
    setParentCourtId("");
  }

  function updateSelection(key: string, patch: Partial<SelectionEntry>) {
    setSelections((prev) => ({
      ...prev,
      [key]: {
        checked: prev[key]?.checked ?? false,
        count: prev[key]?.count ?? 1,
        startFrom: prev[key]?.startFrom ?? 1,
        ...patch,
      },
    }));
  }

  const selectedBulkItems = useMemo(
    () =>
      BANGLADESH_COURT_TEMPLATES.filter((tpl) => selections[tpl.key]?.checked).map((tpl) => {
        const entry = selections[tpl.key]!;
        return {
          templateKey: tpl.key,
          count: tpl.supportsMultiple ? Math.max(1, Math.min(30, entry.count || 1)) : 1,
          startFrom: Math.max(1, Math.min(200, entry.startFrom || 1)),
        };
      }),
    [selections]
  );

  const totalToGenerate = selectedBulkItems.reduce((sum, x) => sum + x.count, 0);

  async function runBulkGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!districtId || selectedBulkItems.length === 0) {
      setErr(
        isBn
          ? "জেলা ও অন্তত একটি আদালতের ধরন নির্বাচন করুন।"
          : "Select a district and at least one court designation."
      );
      return;
    }
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/courts/bulk-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          districtId,
          parentCourtId: bulkParentId || null,
          address: bulkAddress || null,
          source: bulkSource,
          items: selectedBulkItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Bulk creation failed");
      } else {
        setMsg(
          isBn
            ? `${formatNum(data.createdCount, locale)}টি নতুন আদালত যুক্ত হয়েছে${
                data.skippedCount > 0
                  ? ` (${formatNum(data.skippedCount, locale)}টি আগে থেকেই ছিল, তাই বাদ দেওয়া হয়েছে)`
                  : ""
              }।`
            : `Created ${data.createdCount} court(s)${
                data.skippedCount > 0 ? ` (${data.skippedCount} already existed, skipped)` : ""
              }.`
        );
        setSelections((prev) => {
          const next = { ...prev };
          for (const k of Object.keys(next)) {
            if (next[k]) next[k] = { ...next[k]!, checked: false };
          }
          return next;
        });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function addSingleCourt(e: React.FormEvent) {
    e.preventDefault();
    if (!districtId) {
      setErr(isBn ? "অনুগ্রহ করে একটি জেলা নির্বাচন করুন।" : "Please select a district.");
      return;
    }
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/admin/courts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          districtId,
          parentCourtId: parentCourtId || null,
          nameBn,
          nameEn,
          courtType,
          unitNumber: unitNumber ? Number(unitNumber) : null,
          address: address || null,
          phone: phone || null,
          email: email || null,
          source,
          officialLinks: [],
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Failed");
      else {
        setMsg(isBn ? "নতুন আদালত সফলভাবে সংরক্ষিত হয়েছে।" : "Court saved successfully.");
        setNameBn("");
        setNameEn("");
        setUnitNumber("");
        setAddress("");
        setPhone("");
        setEmail("");
        setSource("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function toggleCourtActive(id: string, nextActive: boolean) {
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/admin/courts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: nextActive }),
      });
      if (!res.ok) {
        const data = await res.json();
        setErr(data.error || "Status update failed");
      } else {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function runCsv(mode: "preview" | "commit") {
    if (!csvFile) return;
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append("file", csvFile);
      fd.append("defaultSource", csvSource);
      const res = await fetch(`/api/admin/courts/import?mode=${mode}`, {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "CSV import failed");
      else if (mode === "preview") setPreview(data);
      else {
        setMsg(`Imported ${data.imported} courts (${data.errorCount} errors).`);
        setPreview(null);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const displayedCourts = showAllDistrictsInTable ? courts : districtCourts;

  return (
    <div className="space-y-6">
      {/* 1. Shared Division -> District Selector */}
      <div className="card border-civic-200 bg-civic-50/40 p-5">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[200px] flex-1">
            <label htmlFor="ctx-div" className="label-text !text-xs">
              {t.advocate.division} ({formatNum(divisions.length, locale)})
            </label>
            <select
              id="ctx-div"
              value={divisionId}
              onChange={(e) => handleDivisionChange(e.target.value)}
              className="input-field"
            >
              {divisions.map((div) => (
                <option key={div.id} value={div.id}>
                  {pick(div)}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-[200px] flex-1">
            <label htmlFor="ctx-dist" className="label-text !text-xs">
              {t.advocate.district} ({formatNum(filteredDistricts.length, locale)})
            </label>
            <select
              id="ctx-dist"
              value={districtId}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className="input-field"
            >
              {filteredDistricts.map((d) => (
                <option key={d.id} value={d.id}>
                  {pick(d)}
                </option>
              ))}
            </select>
          </div>
          <div className="rounded-lg border border-civic-200 bg-white px-4 py-2.5 text-xs text-slate-700">
            {isBn ? "এই জেলায় নথিভুক্ত আদালত:" : "Courts in district:"}{" "}
            <strong className="text-civic-800">
              {formatNum(districtCourts.length, locale)}
            </strong>
          </div>
        </div>
      </div>

      {msg && (
        <div className="rounded-lg border border-civic-200 bg-civic-50 p-3 text-sm text-civic-900">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {err}
        </div>
      )}

      {/* 2. Mode Switcher Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("bulk")}
          className={tab === "bulk" ? "btn-primary !py-2 !text-xs" : "btn-secondary !py-2 !text-xs"}
        >
          <Layers className="h-4 w-4" aria-hidden="true" />
          {isBn ? "একাধিক আদালত একসাথে যোগ (বাল্ক)" : "Quick Multi-Court Builder"}
        </button>
        <button
          type="button"
          onClick={() => setTab("single")}
          className={tab === "single" ? "btn-primary !py-2 !text-xs" : "btn-secondary !py-2 !text-xs"}
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          {isBn ? "একক / নতুন প্রতিষ্ঠিত আদালত" : "Add Single / New Court"}
        </button>
        <button
          type="button"
          onClick={() => setTab("csv")}
          className={tab === "csv" ? "btn-primary !py-2 !text-xs" : "btn-secondary !py-2 !text-xs"}
        >
          <Upload className="h-4 w-4" aria-hidden="true" />
          {isBn ? "CSV ইমপোর্ট" : "CSV Import"}
        </button>
      </div>

      {/* 3A. Bulk Multi-Court Generator */}
      {tab === "bulk" && (
        <form onSubmit={runBulkGenerate} className="card space-y-5 p-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isBn
                ? `${selectedDistrict ? pick(selectedDistrict) : ""} জেলায় কোন কোন আদালত আছে তা নির্বাচন করুন`
                : `Configure Courts in ${selectedDistrict ? pick(selectedDistrict) : "District"}`}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              {isBn
                ? "প্রতিটি ধরনের পাশে সঠিক সংখ্যা দিন (যেমন: অতিরিক্ত চিফ জুডিশিয়াল ম্যাজিস্ট্রেট ২, জুডিশিয়াল ম্যাজিস্ট্রেট ৪, নারী ও শিশু ট্রাইব্যুনাল ২)। আগে থেকে থাকা আদালত স্বয়ংক্রিয়ভাবে বাদ পড়বে — কোনো তথ্য অনুমান করা হয় না।"
                : "Check the court designations that exist in this district and set the exact bench count (e.g., Additional CJM = 2, JM = 4, Nari o Shishu Tribunal = 2). Existing courts are safely skipped."}
            </p>
          </div>

          <div className="space-y-4">
            {CATEGORIES.map((cat) => {
              const items = BANGLADESH_COURT_TEMPLATES.filter((x) => x.category === cat);
              return (
                <div key={cat} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <h3 className="text-sm font-bold text-civic-900">
                    {isBn ? COURT_CATEGORY_LABELS[cat].bn : COURT_CATEGORY_LABELS[cat].en}
                  </h3>
                  <div className="mt-3 space-y-2">
                    {items.map((tpl) => {
                      const entry = selections[tpl.key] ?? {
                        checked: false,
                        count: tpl.suggestedCount,
                        startFrom: 1,
                      };
                      return (
                        <div
                          key={tpl.key}
                          className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${
                            entry.checked
                              ? "border-civic-400 bg-white shadow-sm"
                              : "border-transparent bg-white/70"
                          }`}
                        >
                          <label className="flex flex-1 cursor-pointer items-center gap-2.5 font-medium text-slate-800">
                            <input
                              type="checkbox"
                              checked={entry.checked}
                              onChange={(e) =>
                                updateSelection(tpl.key, { checked: e.target.checked })
                              }
                              className="h-4 w-4 rounded border-slate-300 text-civic-700"
                            />
                            <span>{isBn ? tpl.labelBn : tpl.labelEn}</span>
                          </label>

                          {tpl.supportsMultiple && (
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                              <label className="inline-flex items-center gap-1.5">
                                <span>{isBn ? "সংখ্যা:" : "Count:"}</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={30}
                                  disabled={!entry.checked}
                                  value={entry.count}
                                  onChange={(e) =>
                                    updateSelection(tpl.key, {
                                      count: Math.max(1, Number(e.target.value || 1)),
                                    })
                                  }
                                  className="input-field !w-16 !px-2 !py-1 !text-xs disabled:bg-slate-100"
                                />
                              </label>
                              <label className="inline-flex items-center gap-1.5">
                                <span>{isBn ? "শুরু নম্বর:" : "Start #:"}</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={200}
                                  disabled={!entry.checked}
                                  value={entry.startFrom}
                                  onChange={(e) =>
                                    updateSelection(tpl.key, {
                                      startFrom: Math.max(1, Number(e.target.value || 1)),
                                    })
                                  }
                                  className="input-field !w-16 !px-2 !py-1 !text-xs disabled:bg-slate-100"
                                />
                              </label>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 md:grid-cols-3">
            <div>
              <label className="label-text !text-xs">
                {isBn ? "মূল আদালত / কমপ্লেক্স (ঐচ্ছিক)" : "Parent Court Complex (Optional)"}
              </label>
              <select
                value={bulkParentId}
                onChange={(e) => setBulkParentId(e.target.value)}
                className="input-field"
              >
                <option value="">{isBn ? "— কোনোটি নয় —" : "— None —"}</option>
                {districtCourts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pick(c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text !text-xs">
                {isBn ? "সাধারণ ঠিকানা (ঐচ্ছিক)" : "Common Address (Optional)"}
              </label>
              <input
                value={bulkAddress}
                onChange={(e) => setBulkAddress(e.target.value)}
                placeholder={isBn ? "আদালত প্রাঙ্গণ / সড়ক" : "Court compound address"}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text !text-xs">{t.courts.source} *</label>
              <input
                required
                value={bulkSource}
                onChange={(e) => setBulkSource(e.target.value)}
                placeholder={
                  isBn
                    ? "যেমন: জেলা বার / সরকারি প্রজ্ঞাপন"
                    : "e.g. Official gazette / District Bar list"
                }
                className="input-field"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-700">
              {isBn
                ? `নির্বাচিত মোট আদালত: ${formatNum(totalToGenerate, locale)}টি`
                : `Selected courts to create: ${totalToGenerate}`}
            </span>
            <button
              type="submit"
              disabled={busy || totalToGenerate === 0 || !districtId}
              className="btn-primary"
            >
              {busy
                ? t.common.loading
                : isBn
                ? `${formatNum(totalToGenerate, locale)}টি আদালত যুক্ত করুন`
                : `Create ${totalToGenerate} Court(s)`}
            </button>
          </div>
        </form>
      )}

      {/* 3B. Single / Newly Established Custom Court Form */}
      {tab === "single" && (
        <form onSubmit={addSingleCourt} className="card space-y-4 p-5">
          <h2 className="text-base font-bold text-slate-900">
            {isBn
              ? "একক বা নতুন প্রতিষ্ঠিত আদালত যুক্ত করুন"
              : "Add Single / Newly Established Court"}
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="label-text !text-xs">{t.courts.type} *</label>
              <select
                value={courtType}
                onChange={(e) => setCourtType(e.target.value)}
                className="input-field"
              >
                {Object.entries(t.courts.types).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text !text-xs">
                {isBn ? "মূল আদালত (ঐচ্ছিক)" : "Parent Court (Optional)"}
              </label>
              <select
                value={parentCourtId}
                onChange={(e) => setParentCourtId(e.target.value)}
                className="input-field"
              >
                <option value="">{isBn ? "— কোনোটি নয় —" : "— None —"}</option>
                {districtCourts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pick(c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text !text-xs">
                {isBn ? "আদালত নম্বর (১, ২, ৩...)" : "Unit / Court No. (1, 2, 3...)"}
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={unitNumber}
                onChange={(e) => setUnitNumber(e.target.value)}
                placeholder={isBn ? "যেমন: 2" : "e.g. 2"}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text !text-xs">
                {isBn ? "আদালতের নাম (বাংলা)" : "Court Name (Bangla)"} *
              </label>
              <input
                required
                placeholder={
                  isBn
                    ? "যেমন: অতিরিক্ত চিফ জুডিশিয়াল ম্যাজিস্ট্রেট আদালত-২"
                    : "Bangla name"
                }
                value={nameBn}
                onChange={(e) => setNameBn(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text !text-xs">
                {isBn ? "আদালতের নাম (ইংরেজি)" : "Court Name (English)"} *
              </label>
              <input
                required
                placeholder="e.g. Additional Chief Judicial Magistrate Court-2"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="label-text !text-xs">{t.courts.address}</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text !text-xs">{isBn ? "ফোন" : "Phone"}</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text !text-xs">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text !text-xs">{t.courts.source} *</label>
            <input
              required
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder={
                isBn ? "সরকারি প্রজ্ঞাপন বা যাচাইকৃত উৎস" : "Official gazette / verified source"
              }
              className="input-field"
            />
          </div>

          <button type="submit" disabled={busy || !districtId} className="btn-primary">
            {busy ? t.common.loading : t.common.save}
          </button>
        </form>
      )}

      {/* 3C. CSV Import */}
      {tab === "csv" && (
        <div className="card space-y-3 p-5">
          <h2 className="text-base font-bold text-slate-900">
            {isBn ? "CSV ইমপোর্ট" : "CSV Import"}
          </h2>
          <p className="text-xs text-slate-600">
            Columns: <code>divisionEn,divisionBn,districtEn,districtBn,nameEn,nameBn,courtType,address,latitude,longitude,phone,email,source</code>
          </p>
          <input
            type="file"
            accept=".csv"
            onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
            className="block w-full text-xs text-slate-600"
          />
          <input
            placeholder={
              isBn
                ? "ডিফল্ট তথ্যের উৎস (CSV কলাম ফাঁকা থাকলে)"
                : "Default source (if CSV column empty)"
            }
            value={csvSource}
            onChange={(e) => setCsvSource(e.target.value)}
            className="input-field"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!csvFile || busy}
              onClick={() => runCsv("preview")}
              className="btn-secondary flex-1"
            >
              {isBn ? "প্রিভিউ ও যাচাই" : "Preview & Validate"}
            </button>
            <button
              type="button"
              disabled={!csvFile || busy}
              onClick={() => runCsv("commit")}
              className="btn-primary flex-1"
            >
              {isBn ? "ইমপোর্ট করুন" : "Import CSV"}
            </button>
          </div>
          {preview && (
            <div className="rounded-lg bg-slate-50 p-3 text-xs">
              <p>
                Total: {preview.totalRows} • Valid: {preview.validCount} • Errors:{" "}
                {preview.errorCount}
              </p>
              {preview.errors.slice(0, 5).map((e) => (
                <p key={e.row} className="text-rose-700">
                  Row {e.row}: {e.error}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Configured Courts Table */}
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <h2 className="text-sm font-bold text-slate-900">
            {showAllDistrictsInTable
              ? isBn
                ? `সকল জেলার আদালত (${formatNum(courts.length, locale)})`
                : `All Districts (${courts.length})`
              : isBn
              ? `${selectedDistrict ? pick(selectedDistrict) : ""} জেলার আদালতসমূহ (${formatNum(
                  districtCourts.length,
                  locale
                )})`
              : `Courts in ${selectedDistrict ? pick(selectedDistrict) : ""} (${districtCourts.length})`}
          </h2>
          <button
            type="button"
            onClick={() => setShowAllDistrictsInTable((v) => !v)}
            className="btn-secondary !px-3 !py-1.5 !text-xs"
          >
            {showAllDistrictsInTable
              ? isBn
                ? "শুধু নির্বাচিত জেলা দেখুন"
                : "Selected district only"
              : isBn
              ? "সব জেলার আদালত দেখুন"
              : "Show all districts"}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-50 text-left font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2.5">{t.case.court}</th>
                <th className="px-3 py-2.5">{t.courts.type}</th>
                <th className="px-3 py-2.5">{t.advocate.division} / {t.advocate.district}</th>
                <th className="px-3 py-2.5">{t.courts.source}</th>
                <th className="px-3 py-2.5">{t.courts.lastUpdated}</th>
                <th className="px-3 py-2.5">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedCourts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    {isBn
                      ? "এই জেলায় এখনো কোনো আদালত যুক্ত হয়নি। উপরের বাল্ক বিল্ডার বা একক ফর্ম দিয়ে যোগ করুন।"
                      : "No courts configured in this district yet. Use the Multi-Court Builder or Add Single form above."}
                  </td>
                </tr>
              ) : (
                displayedCourts.map((c) => (
                  <tr key={c.id} className={!c.isActive ? "bg-slate-50/70 opacity-70" : ""}>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{pick(c)}</div>
                      {c.parentCourt && (
                        <div className="text-[11px] text-slate-500">
                          ↳ {pick(c.parentCourt)}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {(t.courts.types as Record<string, string>)[c.courtType] ?? c.courtType}
                      {c.unitNumber != null && (
                        <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold">
                          #{formatNum(c.unitNumber, locale)}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {pick(c.district.division)} / {pick(c.district)}
                    </td>
                    <td className="max-w-xs truncate px-3 py-2.5 text-slate-600">
                      {c.source}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {formatDateDDMMYYYY(c.lastUpdatedAt, locale)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => toggleCourtActive(c.id, !c.isActive)}
                        className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold ${
                          c.isActive
                            ? "bg-civic-50 text-civic-800 hover:bg-civic-100"
                            : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                        }`}
                      >
                        <Power className="h-3 w-3" aria-hidden="true" />
                        {c.isActive
                          ? isBn
                            ? "সক্রিয়"
                            : "Active"
                          : isBn
                          ? "নিষ্ক্রিয়"
                          : "Inactive"}
                      </button>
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
