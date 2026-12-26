"use client";

/**
 * [বাংলা নোট] পাবলিক তথ্য সংশোধন, অপসারণ বা গোপনীয়তা অভিযোগ জমা দেওয়ার ফর্ম।
 */

import { useState } from "react";
import { useI18n } from "@/i18n/client";

export function CorrectionRequestForm() {
  const { locale, t } = useI18n();
  const [targetType, setTargetType] = useState("ADVOCATE");
  const [targetId, setTargetId] = useState("");
  const [requestType, setRequestType] = useState("CORRECTION");
  const [requesterName, setRequesterName] = useState("");
  const [requesterContact, setRequesterContact] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/public/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetType,
          targetId: targetId || null,
          requestType,
          requesterName,
          requesterContact,
          details,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Submission failed");
      } else {
        setMsg(
          locale === "bn"
            ? "আপনার অনুরোধটি সফলভাবে জমা হয়েছে। অ্যাডমিন দ্রুত পর্যালোচনা করবেন।"
            : "Your request has been submitted successfully. An administrator will review it."
        );
        setTargetId("");
        setRequesterName("");
        setRequesterContact("");
        setDetails("");
      }
    } catch {
      setErr("Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4 p-6">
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="req-target" className="label-text">
            {locale === "bn" ? "বিষয়ের ধরন" : "Target Type"}
          </label>
          <select
            id="req-target"
            value={targetType}
            onChange={(e) => setTargetType(e.target.value)}
            className="input-field"
          >
            <option value="ADVOCATE">{locale === "bn" ? "আইনজীবী প্রোফাইল" : "Advocate Profile"}</option>
            <option value="COURT">{locale === "bn" ? "আদালতের তথ্য" : "Court Record"}</option>
            <option value="CASE">{locale === "bn" ? "প্রকাশিত মামলা" : "Published Case"}</option>
            <option value="OTHER">{locale === "bn" ? "অন্যান্য" : "Other"}</option>
          </select>
        </div>

        <div>
          <label htmlFor="req-kind" className="label-text">
            {locale === "bn" ? "অনুরোধের ধরন" : "Request Type"}
          </label>
          <select
            id="req-kind"
            value={requestType}
            onChange={(e) => setRequestType(e.target.value)}
            className="input-field"
          >
            <option value="CORRECTION">{locale === "bn" ? "তথ্য সংশোধন" : "Correction"}</option>
            <option value="REMOVAL">{locale === "bn" ? "তথ্য অপসারণ" : "Removal"}</option>
            <option value="PRIVACY_CONCERN">{locale === "bn" ? "গোপনীয়তা উদ্বেগ" : "Privacy Concern"}</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="req-tid" className="label-text">
          {locale === "bn" ? "সংশ্লিষ্ট পেজ / আইডি / লিংক (ঐচ্ছিক)" : "Related URL / ID (Optional)"}
        </label>
        <input
          id="req-tid"
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
          className="input-field"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="req-name" className="label-text">
            {locale === "bn" ? "আপনার নাম" : "Your Name"}
          </label>
          <input
            id="req-name"
            required
            value={requesterName}
            onChange={(e) => setRequesterName(e.target.value)}
            className="input-field"
          />
        </div>
        <div>
          <label htmlFor="req-contact" className="label-text">
            {locale === "bn" ? "মোবাইল বা ইমেইল" : "Mobile or Email"}
          </label>
          <input
            id="req-contact"
            required
            value={requesterContact}
            onChange={(e) => setRequesterContact(e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      <div>
        <label htmlFor="req-details" className="label-text">
          {locale === "bn" ? "বিস্তারিত বিবরণ" : "Details"}
        </label>
        <textarea
          id="req-details"
          required
          minLength={10}
          rows={4}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          className="input-field"
        />
      </div>

      <button type="submit" disabled={busy} className="btn-primary w-full sm:w-auto">
        {busy ? t.common.loading : t.common.submit}
      </button>
    </form>
  );
}
