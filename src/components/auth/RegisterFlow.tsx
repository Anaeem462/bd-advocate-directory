"use client";

/**
 * [বাংলা নোট] নতুন আইনজীবী নিবন্ধনের ৩-ধাপ ফ্লো: মোবাইল OTP পাঠানো → যাচাই → প্রোফাইল ও যাচাইকরণ নথি জমা (`PENDING` স্ট্যাটাস)।
 */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/i18n/client";

interface OptionItem {
  id: string;
  nameBn: string;
  nameEn: string;
}

export function RegisterFlow({
  alreadyAuthed,
  courts,
  expertises,
}: {
  alreadyAuthed: boolean;
  courts: OptionItem[];
  expertises: OptionItem[];
}) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [step, setStep] = useState<"mobile" | "otp" | "profile">(
    alreadyAuthed ? "profile" : "mobile"
  );
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const [fullNameBn, setFullNameBn] = useState("");
  const [fullNameEn, setFullNameEn] = useState("");
  const [email, setEmail] = useState("");
  const [barCouncilEnrolmentNo, setBarCouncilEnrolmentNo] = useState("");
  const [barAssociationName, setBarAssociationName] = useState("");
  const [yearsOfPractice, setYearsOfPractice] = useState("0");
  const [homeAddress, setHomeAddress] = useState("");
  const [isHomeAddressPublic, setIsHomeAddressPublic] = useState(false);
  const [chamberAddress, setChamberAddress] = useState("");
  const [languages, setLanguages] = useState("Bangla, English");
  const [bioBn, setBioBn] = useState("");
  const [selectedCourts, setSelectedCourts] = useState<string[]>([]);
  const [selectedExpertises, setSelectedExpertises] = useState<string[]>([]);
  const [docFile, setDocFile] = useState<File | null>(null);

  const pick = (item: OptionItem) => (locale === "en" ? item.nameEn : item.nameBn);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, purpose: "REGISTER" }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Failed to send OTP");
      else {
        setStep("otp");
        setInfo(t.auth.otpSent);
      }
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, code, purpose: "REGISTER" }),
      });
      const data = await res.json();
      if (!res.ok) setErr(data.error || "Invalid OTP");
      else if (data.user.hasProfile) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setStep("profile");
        setInfo(null);
      }
    } finally {
      setBusy(false);
    }
  }

  async function submitProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await fetch("/api/advocate/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullNameBn,
          fullNameEn,
          email: email || null,
          isEmailPublic: false,
          isMobilePublic: true,
          homeAddress: homeAddress || null,
          isHomeAddressPublic,
          chamberAddress: chamberAddress || null,
          barCouncilEnrolmentNo,
          barAssociationName: barAssociationName || null,
          yearsOfPractice: Number(yearsOfPractice || 0),
          languages: languages
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          bioBn: bioBn || null,
          bioEn: null,
          courtIds: selectedCourts,
          expertiseAreaIds: selectedExpertises,
          smsRemindersEnabled: false,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Registration failed");
        return;
      }

      if (docFile) {
        const fd = new FormData();
        fd.append("file", docFile);
        fd.append("docType", "BAR_COUNCIL_CERT");
        await fetch("/api/upload/verification-doc", { method: "POST", body: fd });
      }

      router.push("/dashboard");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  function toggleId(list: string[], id: string, setter: (v: string[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
        {t.auth.newAdvocateNote} {t.advocate.enrolmentPrivacyNote}
      </div>

      {err && (
        <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {err}
        </div>
      )}
      {info && (
        <div className="mb-4 rounded-lg border border-civic-200 bg-civic-50 p-3 text-sm text-civic-900">
          {info}
        </div>
      )}

      {step === "mobile" && (
        <form onSubmit={requestOtp} className="space-y-4">
          <p className="text-xs text-slate-500">{t.auth.devOtpHint}</p>
          <div>
            <label htmlFor="reg-mob" className="label-text">
              {t.auth.mobileLabel}
            </label>
            <input
              id="reg-mob"
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder={t.auth.mobilePlaceholder}
              className="input-field"
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? t.common.loading : t.auth.sendOtp}
          </button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={verifyOtp} className="space-y-4">
          <div>
            <label htmlFor="reg-otp" className="label-text">
              {t.auth.otpLabel}
            </label>
            <input
              id="reg-otp"
              inputMode="numeric"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className="input-field text-center text-lg tracking-widest"
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? t.common.loading : t.auth.verifyOtp}
          </button>
        </form>
      )}

      {step === "profile" && (
        <form onSubmit={submitProfile} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">
                {locale === "bn" ? "পূর্ণ নাম (বাংলা)" : "Full Name (Bangla)"} *
              </label>
              <input
                required
                value={fullNameBn}
                onChange={(e) => setFullNameBn(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">
                {locale === "bn" ? "পূর্ণ নাম (ইংরেজি)" : "Full Name (English)"} *
              </label>
              <input
                required
                value={fullNameEn}
                onChange={(e) => setFullNameEn(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">
                {locale === "bn"
                  ? "বার কাউন্সিল এনরোলমেন্ট নম্বর (কখনোই পাবলিক নয়)"
                  : "Bar Council Enrolment No. (Never Public)"}{" "}
                *
              </label>
              <input
                required
                value={barCouncilEnrolmentNo}
                onChange={(e) => setBarCouncilEnrolmentNo(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">{t.advocate.barAssociation}</label>
              <input
                value={barAssociationName}
                onChange={(e) => setBarAssociationName(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="label-text">{t.advocate.yearsOfPractice}</label>
              <input
                type="number"
                min={0}
                max={80}
                value={yearsOfPractice}
                onChange={(e) => setYearsOfPractice(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">Email ({t.common.optional})</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">{t.advocate.language}</label>
              <input
                value={languages}
                onChange={(e) => setLanguages(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="label-text">{t.advocate.chamberAddress}</label>
            <input
              value={chamberAddress}
              onChange={(e) => setChamberAddress(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">{t.advocate.homeAddress}</label>
            <input
              value={homeAddress}
              onChange={(e) => setHomeAddress(e.target.value)}
              className="input-field"
            />
            <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={isHomeAddressPublic}
                onChange={(e) => setIsHomeAddressPublic(e.target.checked)}
                className="rounded border-slate-300 text-civic-700"
              />
              {locale === "bn"
                ? "আমার বাসার ঠিকানা পাবলিক প্রোফাইলে দেখান (ডিফল্টভাবে গোপন)"
                : "Show my home address publicly (hidden by default)"}
            </label>
          </div>

          <div>
            <span className="label-text">{t.advocate.courtsOfPractice}</span>
            <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-3 sm:grid-cols-2">
              {courts.map((c) => (
                <label key={c.id} className="inline-flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={selectedCourts.includes(c.id)}
                    onChange={() => toggleId(selectedCourts, c.id, setSelectedCourts)}
                    className="rounded border-slate-300 text-civic-700"
                  />
                  {pick(c)}
                </label>
              ))}
            </div>
          </div>

          <div>
            <span className="label-text">{t.advocate.expertise}</span>
            <div className="flex flex-wrap gap-2">
              {expertises.map((ex) => (
                <label
                  key={ex.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={selectedExpertises.includes(ex.id)}
                    onChange={() => toggleId(selectedExpertises, ex.id, setSelectedExpertises)}
                    className="rounded border-slate-300 text-civic-700"
                  />
                  {pick(ex)}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="label-text">{t.advocate.biography}</label>
            <textarea
              rows={3}
              value={bioBn}
              onChange={(e) => setBioBn(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="label-text">
              {locale === "bn"
                ? "যাচাইকরণ নথি আপলোড করুন (সুরক্ষিত ও গোপন — PDF/JPG/PNG)"
                : "Verification Document (Private — PDF/JPG/PNG)"}
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-civic-50 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-civic-800"
            />
          </div>

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? t.common.loading : t.common.submit}
          </button>
        </form>
      )}
    </div>
  );
}
