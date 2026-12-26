"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useI18n } from "@/i18n/client";

export default function LoginPage() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [step, setStep] = useState<"mobile" | "otp">("mobile");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, purpose: "LOGIN" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send OTP");
      } else {
        setStep("otp");
        setInfo(t.auth.otpSent);
      }
    } catch {
      setError("Network error");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile, code, purpose: "LOGIN" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid OTP");
      } else if (data.user.role === "ADMIN") {
        router.push("/admin");
        router.refresh();
      } else if (!data.user.hasProfile) {
        router.push("/auth/register");
        router.refresh();
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="card p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-civic-800">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          <h1 className="text-xl font-bold text-slate-900">{t.auth.loginTitle}</h1>
        </div>
        <p className="mt-2 text-xs text-slate-500">{t.auth.devOtpHint}</p>

        {error && (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {error}
          </div>
        )}
        {info && (
          <div className="mt-4 rounded-lg border border-civic-200 bg-civic-50 p-3 text-sm text-civic-900">
            {info}
          </div>
        )}

        {step === "mobile" ? (
          <form onSubmit={requestOtp} className="mt-5 space-y-4">
            <div>
              <label htmlFor="login-mobile" className="label-text">
                {t.auth.mobileLabel}
              </label>
              <input
                id="login-mobile"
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
        ) : (
          <form onSubmit={verifyOtp} className="mt-5 space-y-4">
            <p className="text-sm text-slate-700">
              {t.auth.mobileLabel}: <strong>{mobile}</strong>
            </p>
            <div>
              <label htmlFor="login-otp" className="label-text">
                {t.auth.otpLabel}
              </label>
              <input
                id="login-otp"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder={t.auth.otpPlaceholder}
                className="input-field text-center text-lg tracking-widest"
              />
            </div>
            <button type="submit" disabled={busy} className="btn-primary w-full">
              {busy ? t.common.loading : t.auth.verifyOtp}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("mobile");
                setCode("");
              }}
              className="btn-secondary w-full"
            >
              {t.auth.changeNumber}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          {locale === "bn" ? "নতুন আইনজীবী?" : "New advocate?"}{" "}
          <Link href="/auth/register" className="font-semibold text-civic-700 hover:underline">
            {t.nav.register}
          </Link>
        </p>
      </div>
    </div>
  );
}
