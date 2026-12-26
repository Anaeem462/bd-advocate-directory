"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/client";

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

export function AdminCourtsManager({
  divisions,
  districts,
}: {
  divisions: DivisionItem[];
  districts: DistrictItem[];
}) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const isBn = locale === "bn";

  const initialDivisionId = divisions[0]?.id ?? "";
  const [divisionId, setDivisionId] = useState(initialDivisionId);

  const filteredDistricts = useMemo(
    () => districts.filter((d) => !divisionId || d.divisionId === divisionId),
    [districts, divisionId]
  );

  const [districtId, setDistrictId] = useState(
    () => districts.find((d) => d.divisionId === initialDivisionId)?.id ?? districts[0]?.id ?? ""
  );
  const [nameBn, setNameBn] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [courtType, setCourtType] = useState("DISTRICT_JUDGE");
  const [address, setAddress] = useState("");
  const [source, setSource] = useState("");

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
    const firstInDiv = districts.find((d) => d.divisionId === nextDivId);
    setDistrictId(firstInDiv?.id ?? "");
  }

  async function addCourt(e: React.FormEvent) {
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
          nameBn,
          nameEn,
          courtType,
          address: address || null,
          source,
          officialLinks: [],
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Failed");
      else {
        setMsg(isBn ? "আদালত সফলভাবে সংরক্ষণ করা হয়েছে।" : "Court saved successfully.");
        setNameBn("");
        setNameEn("");
        setAddress("");
        setSource("");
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
      else if (mode === "preview") {
        setPreview(data);
      } else {
        setMsg(`Imported ${data.imported} courts (${data.errorCount} errors).`);
        setPreview(null);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const pick = (item: { nameBn: string; nameEn: string }) =>
    isBn ? item.nameBn : item.nameEn;

  return (
    <div className="space-y-5">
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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <form onSubmit={addCourt} className="card space-y-3 p-5">
          <h2 className="text-base font-bold text-slate-900">
            {isBn ? "নতুন আদালত যোগ করুন" : `${t.common.add} Court`}
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="admin-court-div" className="label-text !text-xs">
                {t.advocate.division} *
              </label>
              <select
                id="admin-court-div"
                required
                value={divisionId}
                onChange={(e) => handleDivisionChange(e.target.value)}
                className="input-field"
              >
                <option value="">
                  {isBn ? "বিভাগ নির্বাচন করুন" : "Select Division"}
                </option>
                {divisions.map((div) => (
                  <option key={div.id} value={div.id}>
                    {pick(div)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-court-dist" className="label-text !text-xs">
                {t.advocate.district} *
              </label>
              <select
                id="admin-court-dist"
                required
                disabled={!divisionId}
                value={districtId}
                onChange={(e) => setDistrictId(e.target.value)}
                className="input-field disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option value="">
                  {isBn ? "জেলা নির্বাচন করুন" : "Select District"}
                </option>
                {filteredDistricts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {pick(d)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="admin-court-name-bn" className="label-text !text-xs">
              {isBn ? "আদালতের নাম (বাংলা)" : "Court Name (Bangla)"} *
            </label>
            <input
              id="admin-court-name-bn"
              required
              placeholder={isBn ? "যেমন: ঢাকা জেলা জজ আদালত" : "e.g. Dhaka District Judge Court (Bangla)"}
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="admin-court-name-en" className="label-text !text-xs">
              {isBn ? "আদালতের নাম (ইংরেজি)" : "Court Name (English)"} *
            </label>
            <input
              id="admin-court-name-en"
              required
              placeholder="e.g. Dhaka District Judge Court"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="admin-court-type" className="label-text !text-xs">
              {t.courts.type} *
            </label>
            <select
              id="admin-court-type"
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
            <label htmlFor="admin-court-addr" className="label-text !text-xs">
              {t.courts.address}
            </label>
            <input
              id="admin-court-addr"
              placeholder={isBn ? "আদালতের ঠিকানা (ঐচ্ছিক)" : "Address (optional)"}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="admin-court-src" className="label-text !text-xs">
              {t.courts.source} *
            </label>
            <input
              id="admin-court-src"
              required
              placeholder={isBn ? "তথ্যের উৎস (আবশ্যক)" : "Source attribution (required)"}
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="input-field"
            />
          </div>

          <button type="submit" disabled={busy || !districtId} className="btn-primary w-full">
            {busy ? t.common.loading : t.common.save}
          </button>
        </form>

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
      </div>
    </div>
  );
}
