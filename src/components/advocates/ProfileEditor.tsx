"use client";

/**
 * [বাংলা নোট] আইনজীবীর ব্যক্তিগত প্রোফাইল, ছবি ও গোপন যাচাইকরণ নথি আপলোড এবং গোপনীয়তা সুইচ সম্পাদনার ফর্ম।
 */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

interface OptionItem {
  id: string;
  nameBn: string;
  nameEn: string;
}

export interface ProfileEditorInitial {
  fullNameBn: string;
  fullNameEn: string;
  email: string;
  isEmailPublic: boolean;
  isMobilePublic: boolean;
  homeAddress: string;
  isHomeAddressPublic: boolean;
  chamberAddress: string;
  chamberLat: string;
  chamberLng: string;
  barAssociationName: string;
  yearsOfPractice: number;
  languages: string;
  bioBn: string;
  bioEn: string;
  courtIds: string[];
  expertiseAreaIds: string[];
  smsRemindersEnabled: boolean;
}

export function ProfileEditor({
  initial,
  courts,
  expertises,
}: {
  initial: ProfileEditorInitial;
  courts: OptionItem[];
  expertises: OptionItem[];
}) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const pick = (item: OptionItem) => (locale === "en" ? item.nameEn : item.nameBn);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/advocate/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullNameBn: form.fullNameBn,
          fullNameEn: form.fullNameEn,
          email: form.email || null,
          isEmailPublic: form.isEmailPublic,
          isMobilePublic: form.isMobilePublic,
          homeAddress: form.homeAddress || null,
          isHomeAddressPublic: form.isHomeAddressPublic,
          chamberAddress: form.chamberAddress || null,
          chamberLat: form.chamberLat ? Number(form.chamberLat) : null,
          chamberLng: form.chamberLng ? Number(form.chamberLng) : null,
          barAssociationName: form.barAssociationName || null,
          yearsOfPractice: Number(form.yearsOfPractice || 0),
          languages: form.languages.split(",").map((s) => s.trim()).filter(Boolean),
          bioBn: form.bioBn || null,
          bioEn: form.bioEn || null,
          courtIds: form.courtIds,
          expertiseAreaIds: form.expertiseAreaIds,
          smsRemindersEnabled: form.smsRemindersEnabled,
        }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Update failed");
      else {
        setMsg(locale === "bn" ? "প্রোফাইল সফলভাবে হালনাগাদ হয়েছে।" : "Profile updated successfully.");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function uploadPhoto(file: File | null) {
    if (!file) return;
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/photo", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Photo upload failed");
      else {
        setMsg(locale === "bn" ? "ছবি আপলোড সম্পন্ন হয়েছে।" : "Photo uploaded.");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function uploadDoc(file: File | null) {
    if (!file) return;
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("docType", "BAR_COUNCIL_CERT");
      const res = await fetch("/api/upload/verification-doc", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Document upload failed");
      else {
        setMsg(locale === "bn" ? "যাচাইকরণ নথি সুরক্ষিতভাবে আপলোড হয়েছে।" : "Verification document uploaded privately.");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  const toggle = (key: "courtIds" | "expertiseAreaIds", id: string) =>
    setForm((p) => ({
      ...p,
      [key]: p[key].includes(id) ? p[key].filter((x) => x !== id) : [...p[key], id],
    }));

  return (
    <div className="space-y-5">
      {msg && <div className="rounded-lg border border-civic-200 bg-civic-50 p-3 text-sm text-civic-900">{msg}</div>}
      {err && <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{err}</div>}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="card p-4">
          <label className="label-text">
            {locale === "bn" ? "প্রোফাইল ছবি আপলোড (JPG/PNG/WebP)" : "Upload Profile Photo (JPG/PNG/WebP)"}
          </label>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            onChange={(e) => uploadPhoto(e.target.files?.[0] ?? null)}
            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-civic-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-civic-800"
          />
        </div>
        <div className="card p-4">
          <label className="label-text">
            {locale === "bn" ? "যাচাইকরণ নথি (সর্বদা গোপন)" : "Verification Document (Always Private)"}
          </label>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            onChange={(e) => uploadDoc(e.target.files?.[0] ?? null)}
            className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-800"
          />
        </div>
      </div>

      <form onSubmit={saveProfile} className="card space-y-4 p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">{locale === "bn" ? "নাম (বাংলা)" : "Full Name (Bangla)"}</label>
            <input required value={form.fullNameBn} onChange={(e) => setForm({ ...form, fullNameBn: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">{locale === "bn" ? "নাম (ইংরেজি)" : "Full Name (English)"}</label>
            <input required value={form.fullNameEn} onChange={(e) => setForm({ ...form, fullNameEn: e.target.value })} className="input-field" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="label-text">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">{t.advocate.barAssociation}</label>
            <input value={form.barAssociationName} onChange={(e) => setForm({ ...form, barAssociationName: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">{t.advocate.yearsOfPractice}</label>
            <input type="number" min={0} max={80} value={form.yearsOfPractice} onChange={(e) => setForm({ ...form, yearsOfPractice: Number(e.target.value) })} className="input-field" />
          </div>
        </div>

        <div>
          <label className="label-text">{t.advocate.chamberAddress}</label>
          <input value={form.chamberAddress} onChange={(e) => setForm({ ...form, chamberAddress: e.target.value })} className="input-field" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">Chamber Latitude ({t.common.optional})</label>
            <input type="number" step="any" value={form.chamberLat} onChange={(e) => setForm({ ...form, chamberLat: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">Chamber Longitude ({t.common.optional})</label>
            <input type="number" step="any" value={form.chamberLng} onChange={(e) => setForm({ ...form, chamberLng: e.target.value })} className="input-field" />
          </div>
        </div>

        <div>
          <label className="label-text">{t.advocate.homeAddress}</label>
          <input value={form.homeAddress} onChange={(e) => setForm({ ...form, homeAddress: e.target.value })} className="input-field" />
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.isHomeAddressPublic} onChange={(e) => setForm({ ...form, isHomeAddressPublic: e.target.checked })} />
              {locale === "bn" ? "বাসার ঠিকানা পাবলিক করুন" : "Make home address public"}
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.isMobilePublic} onChange={(e) => setForm({ ...form, isMobilePublic: e.target.checked })} />
              {locale === "bn" ? "মোবাইল নম্বর পাবলিক করুন" : "Show mobile publicly"}
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.isEmailPublic} onChange={(e) => setForm({ ...form, isEmailPublic: e.target.checked })} />
              {locale === "bn" ? "ইমেইল পাবলিক করুন" : "Show email publicly"}
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.smsRemindersEnabled} onChange={(e) => setForm({ ...form, smsRemindersEnabled: e.target.checked })} />
              {t.dashboard.smsOptIn}
            </label>
          </div>
        </div>

        <div>
          <label className="label-text">{t.advocate.language}</label>
          <input value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} className="input-field" />
        </div>

        <div>
          <span className="label-text">{t.advocate.courtsOfPractice}</span>
          <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-3 sm:grid-cols-2">
            {courts.map((c) => (
              <label key={c.id} className="inline-flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={form.courtIds.includes(c.id)} onChange={() => toggle("courtIds", c.id)} />
                {pick(c)}
              </label>
            ))}
          </div>
        </div>

        <div>
          <span className="label-text">{t.advocate.expertise}</span>
          <div className="flex flex-wrap gap-2">
            {expertises.map((ex) => (
              <label key={ex.id} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700">
                <input type="checkbox" checked={form.expertiseAreaIds.includes(ex.id)} onChange={() => toggle("expertiseAreaIds", ex.id)} />
                {pick(ex)}
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-text">{t.advocate.biography} (বাংলা)</label>
            <textarea rows={3} value={form.bioBn} onChange={(e) => setForm({ ...form, bioBn: e.target.value })} className="input-field" />
          </div>
          <div>
            <label className="label-text">{t.advocate.biography} (English)</label>
            <textarea rows={3} value={form.bioEn} onChange={(e) => setForm({ ...form, bioEn: e.target.value })} className="input-field" />
          </div>
        </div>

        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? t.common.loading : t.common.save}
        </button>
      </form>
    </div>
  );
}
