"use client";

/**
 * [বাংলা নোট] ধীর ইন্টারনেটের জন্য ক্লিক-টু-লোড হালকা OpenStreetMap ম্যাপ ভিউয়ার।
 */

import { useState } from "react";
import { MapPin, ExternalLink } from "lucide-react";

/**
 * Lightweight, slow-network-friendly OpenStreetMap embed.
 * Loads the iframe only when the user explicitly clicks to load the map.
 */
export function MapEmbed({
  latitude,
  longitude,
  label,
  openLabel,
  loadLabel,
}: {
  latitude: number;
  longitude: number;
  label: string;
  openLabel: string;
  loadLabel: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const delta = 0.008;
  const bbox = `${longitude - delta},${latitude - delta},${longitude + delta},${latitude + delta}`;
  const embedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(
    bbox
  )}&layer=mapnik&marker=${latitude},${longitude}`;
  const externalUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
          <MapPin className="h-4 w-4 text-civic-700" aria-hidden="true" />
          {label} ({latitude.toFixed(4)}, {longitude.toFixed(4)})
        </span>
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-civic-700 hover:underline"
        >
          {openLabel}
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {loaded ? (
        <iframe
          title={label}
          src={embedUrl}
          className="mt-3 h-56 w-full rounded-lg border border-slate-200"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <button
          type="button"
          onClick={() => setLoaded(true)}
          className="mt-3 flex h-24 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white text-sm font-medium text-civic-800 transition hover:bg-civic-50"
        >
          <MapPin className="h-4 w-4" aria-hidden="true" />
          {loadLabel}
        </button>
      )}
    </div>
  );
}
