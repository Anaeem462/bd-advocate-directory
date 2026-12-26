"use client";

/**
 * [বাংলা নোট] সাইটের উপরের নেভিগেশন বার (ডেস্কটপ ও মোবাইল মেনু, ভাষা পরিবর্তন ও লগআউট বাটন)।
 */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, X, Scale, LogOut } from "lucide-react";
import type { AppLocale } from "@/i18n";
import { useI18n } from "@/i18n/client";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { cn } from "@/lib/utils";

interface NavUser {
  role: "ADVOCATE" | "ADMIN";
  displayName: string;
}

export function Navbar({ locale, user }: { locale: AppLocale; user: NavUser | null }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/advocates", label: t.nav.advocates },
    { href: "/cause-list", label: t.nav.causeList },
    { href: "/courts", label: t.nav.courts },
    { href: "/requests", label: t.nav.requests },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-civic-900">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-civic-700 text-white shadow-sm">
            <Scale className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-bold sm:text-base">{t.appShortName}</span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              {t.common.timezoneLabel}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {links.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-civic-50 text-civic-800"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LocaleSwitcher locale={locale} label={t.common.switchLang} />

          <div className="hidden items-center gap-2 sm:flex">
            {user ? (
              <>
                {user.role === "ADMIN" && (
                  <Link href="/admin" className="btn-secondary !px-3 !py-1.5 !text-xs">
                    {t.nav.admin}
                  </Link>
                )}
                <Link href="/dashboard" className="btn-primary !px-3 !py-1.5 !text-xs">
                  {t.nav.dashboard}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-secondary !px-2.5 !py-1.5 !text-xs"
                  aria-label={t.nav.logout}
                  title={t.nav.logout}
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <Link href="/auth/login" className="btn-secondary !px-3 !py-1.5 !text-xs">
                  {t.nav.login}
                </Link>
                <Link href="/auth/register" className="btn-primary !px-3 !py-1.5 !text-xs">
                  {t.nav.register}
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 lg:hidden"
            aria-label={t.nav.menu}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {links.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "rounded-lg px-3 py-2.5 text-sm font-medium",
                    active ? "bg-civic-50 text-civic-800" : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-2 flex flex-col gap-2 border-t border-slate-100 pt-3">
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className="btn-primary w-full"
                  >
                    {t.nav.dashboard}
                  </Link>
                  {user.role === "ADMIN" && (
                    <Link
                      href="/admin"
                      onClick={() => setOpen(false)}
                      className="btn-secondary w-full"
                    >
                      {t.nav.admin}
                    </Link>
                  )}
                  <button type="button" onClick={handleLogout} className="btn-secondary w-full">
                    <LogOut className="h-4 w-4" />
                    {t.nav.logout}
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/auth/login"
                    onClick={() => setOpen(false)}
                    className="btn-secondary w-full"
                  >
                    {t.nav.login}
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={() => setOpen(false)}
                    className="btn-primary w-full"
                  >
                    {t.nav.register}
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
