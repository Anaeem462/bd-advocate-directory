/**
 * [বাংলা নোট] সাইটের নিচের ফুটার (নিরপেক্ষতার ঘোষণা, শর্তাবলি, গোপনীয়তা নীতি ও সংশোধন অনুরোধ লিংক)।
 */

import Link from "next/link";
import type { Dictionary } from "@/i18n";

export function Footer({ t }: { t: Dictionary }) {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="rounded-lg border border-civic-200 bg-civic-50 px-4 py-3 text-xs leading-relaxed text-civic-900">
          {t.common.neutralNotice}
        </div>
        <div className="mt-6 flex flex-col justify-between gap-4 text-sm text-slate-600 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {t.appName} • {t.common.timezoneLabel}
          </p>
          <div className="flex flex-wrap gap-4">
            <Link href="/legal/terms" className="hover:text-civic-800 hover:underline">
              {t.common.terms}
            </Link>
            <Link href="/legal/privacy" className="hover:text-civic-800 hover:underline">
              {t.common.privacy}
            </Link>
            <Link href="/requests" className="hover:text-civic-800 hover:underline">
              {t.nav.requests}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
