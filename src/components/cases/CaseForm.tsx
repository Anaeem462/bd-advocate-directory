"use client";

/**
 * [বাংলা নোট] নতুন মামলা যোগ বা সম্পাদনার ফর্ম। সংবেদনশীল চেকবক্স চালু থাকলে পাবলিক সুইচ স্বয়ংক্রিয়ভাবে লক হয়ে যায়।
 */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { useI18n } from "@/i18n/client";

interface OptionItem {
  id: string;
  nameBn: string;
  nameEn: string;
  code?: string;
}

export interface CaseFormInitial {
  id?: string;
  courtId: string;
  caseTypeId: string;
  caseNumber: string;
  caseYear: number;
  sideRepresented: string;
  partyOneShortName: string;
  partyTwoShortName: string;
  previousDate: string;
  previousStage: string;
  nextDate: string;
  nextStage: string;
  privateNotes: string;
  isPublic: boolean;
  involvesChild: boolean;
  isSexualOffence: boolean;
  isFamilyMatter: boolean;
  isClosedHearing: boolean;
}

export function CaseForm({
  mode,
  initial,
  courts,
  caseTypes,
}: {
  mode: "create" | "edit";
  initial?: CaseFormInitial;
  courts: OptionItem[];
  caseTypes: OptionItem[];
}) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [form, setForm] = useState<CaseFormInitial>(
    initial ?? {
      courtId: courts[0]?.id ?? "",
      caseTypeId: caseTypes[0]?.id ?? "",
      caseNumber: "",
      caseYear: new Date().getFullYear(),
      sideRepresented: "PLAINTIFF",
      partyOneShortName: "",
      partyTwoShortName: "",
      previousDate: "",
      previousStage: "",
      nextDate: "",
      nextStage: "",
      privateNotes: "",
      isPublic: false,
      involvesChild: false,
      isSexualOffence: false,
      isFamilyMatter: false,
      isClosedHearing: false,
    }
  );

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [warn, setWarn] = useState<string | null>(null);

  const isSensitive =
    form.involvesChild ||
    form.isSexualOffence ||
    form.isFamilyMatter ||
    form.isClosedHearing;

  function setField<K extends keyof CaseFormInitial>(key: K, val: CaseFormInitial[K]) {
    setForm((prev) => {
      const next = { ...prev, [key]: val };
      if (
        next.involvesChild ||
        next.isSexualOffence ||
        next.isFamilyMatter ||
        next.isClosedHearing
      ) {
        next.isPublic = false;
      }
      return next;
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setWarn(null);
    try {
      const url = mode === "create" ? "/api/cases" : `/api/cases/${initial?.id}`;
      const method = mode === "create" ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          caseYear: Number(form.caseYear),
          isPublic: isSensitive ? false : form.isPublic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Could not save case");
        return;
      }
      if (data.warningDuplicate) {
        setWarn(t.case.warningDuplicate);
      }
      router.push(`/dashboard/cases/${data.case.id}`);
      router.refresh();
    } catch {
      setErr("Network error");
    } finally {
      setBusy(false);
    }
  }

  const pick = (item: OptionItem) => (locale === "en" ? item.nameEn : item.nameBn);

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-6">
      {err && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {err}
        </div>
      )}
      {warn && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {warn}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label className="label-text">{t.case.court} *</label>
          <select
            required
            value={form.courtId}
            onChange={(e) => setField("courtId", e.target.value)}
            className="input-field"
          >
            {courts.map((c) => (
              <option key={c.id} value={c.id}>
                {pick(c)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label-text">{t.case.caseType} *</label>
          <select
            required
            value={form.caseTypeId}
            onChange={(e) => setField("caseTypeId", e.target.value)}
            className="input-field"
          >
            {caseTypes.map((ct) => (
              <option key={ct.id} value={ct.id}>
                {ct.code} — {pick(ct)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label-text">{t.case.sideRepresented} *</label>
          <select
            value={form.sideRepresented}
            onChange={(e) => setField("sideRepresented", e.target.value)}
            className="input-field"
          >
            {Object.entries(t.case.sides).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label-text">{t.case.caseNumber} *</label>
          <input
            required
            value={form.caseNumber}
            onChange={(e) => setField("caseNumber", e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">{t.case.year} *</label>
          <input
            required
            type="number"
            min={1947}
            max={2100}
            value={form.caseYear}
            onChange={(e) => setField("caseYear", Number(e.target.value))}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">{t.case.partyOne} *</label>
          <input
            required
            maxLength={100}
            value={form.partyOneShortName}
            onChange={(e) => setField("partyOneShortName", e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">{t.case.partyTwo} *</label>
          <input
            required
            maxLength={100}
            value={form.partyTwoShortName}
            onChange={(e) => setField("partyTwoShortName", e.target.value)}
            className="input-field"
          />
        </div>
      </div>
      <p className="-mt-3 text-xs text-slate-500">{t.case.shortNameHint}</p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label-text">{t.case.previousDate}</label>
          <input
            type="date"
            value={form.previousDate}
            onChange={(e) => setField("previousDate", e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">{t.case.previousStage}</label>
          <input
            value={form.previousStage}
            onChange={(e) => setField("previousStage", e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">{t.case.nextDate}</label>
          <input
            type="date"
            value={form.nextDate}
            onChange={(e) => setField("nextDate", e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label className="label-text">{t.case.nextStage}</label>
          <input
            value={form.nextStage}
            onChange={(e) => setField("nextStage", e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      <div>
        <label className="label-text">{t.case.privateNotes}</label>
        <textarea
          rows={3}
          value={form.privateNotes}
          onChange={(e) => setField("privateNotes", e.target.value)}
          className="input-field"
        />
      </div>

      {/* Sensitivity & Privacy Lock */}
      <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
        <p className="flex items-center gap-1.5 text-sm font-bold text-rose-900">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          {t.case.sensitiveLockTitle}
        </p>
        <p className="mt-1 text-xs text-rose-800">{t.case.sensitiveLockWarning}</p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(
            [
              ["involvesChild", t.case.involvesChild],
              ["isSexualOffence", t.case.isSexualOffence],
              ["isFamilyMatter", t.case.isFamilyMatter],
              ["isClosedHearing", t.case.isClosedHearing],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="inline-flex items-center gap-2 text-xs font-medium text-slate-800">
              <input
                type="checkbox"
                checked={form[key]}
                onChange={(e) => setField(key, e.target.checked)}
                className="rounded border-slate-300 text-rose-700"
              />
              {label}
            </label>
          ))}
        </div>

        <div className="mt-4 border-t border-rose-200 pt-3">
          <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <input
              type="checkbox"
              disabled={isSensitive}
              checked={isSensitive ? false : form.isPublic}
              onChange={(e) => setField("isPublic", e.target.checked)}
              className="rounded border-slate-300 text-civic-700 disabled:opacity-50"
            />
            {t.case.publicSwitch}
          </label>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => router.back()} className="btn-secondary">
          {t.common.cancel}
        </button>
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? t.common.loading : t.common.save}
        </button>
      </div>
    </form>
  );
}
