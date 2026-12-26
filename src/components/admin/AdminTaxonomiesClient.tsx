"use client";

/**
 * [বাংলা নোট] মামলার ধরন (`TS`, `CR`, ইত্যাদি) ও বিশেষজ্ঞতার ক্ষেত্র যোগ বা আপডেট করার ফর্ম।
 */

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AdminTaxonomiesClient() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [ctBn, setCtBn] = useState("");
  const [ctEn, setCtEn] = useState("");
  const [exBn, setExBn] = useState("");
  const [exEn, setExEn] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  async function saveCaseType(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/taxonomies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "caseType", code, nameBn: ctBn, nameEn: ctEn }),
    });
    if (res.ok) {
      setMsg("Case type saved.");
      setCode(""); setCtBn(""); setCtEn("");
      router.refresh();
    }
  }

  async function saveExpertise(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/taxonomies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "expertise", nameBn: exBn, nameEn: exEn }),
    });
    if (res.ok) {
      setMsg("Expertise area saved.");
      setExBn(""); setExEn("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      {msg && <div className="rounded-lg bg-civic-50 p-3 text-sm text-civic-900">{msg}</div>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <form onSubmit={saveCaseType} className="card space-y-3 p-5">
          <h2 className="text-base font-bold">Add / Update Case Type</h2>
          <input required placeholder="Code (e.g. TS)" value={code} onChange={(e) => setCode(e.target.value)} className="input-field" />
          <input required placeholder="Name (Bangla)" value={ctBn} onChange={(e) => setCtBn(e.target.value)} className="input-field" />
          <input required placeholder="Name (English)" value={ctEn} onChange={(e) => setCtEn(e.target.value)} className="input-field" />
          <button type="submit" className="btn-primary w-full">Save Case Type</button>
        </form>
        <form onSubmit={saveExpertise} className="card space-y-3 p-5">
          <h2 className="text-base font-bold">Add / Update Expertise Area</h2>
          <input required placeholder="Name (Bangla)" value={exBn} onChange={(e) => setExBn(e.target.value)} className="input-field" />
          <input required placeholder="Name (English)" value={exEn} onChange={(e) => setExEn(e.target.value)} className="input-field" />
          <button type="submit" className="btn-primary w-full">Save Expertise</button>
        </form>
      </div>
    </div>
  );
}
