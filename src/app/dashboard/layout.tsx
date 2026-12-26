import Link from "next/link";
import { redirect } from "next/navigation";
import {
  LayoutDashboard,
  CalendarDays,
  FolderOpen,
  BarChart3,
  Bell,
  UserCog,
} from "lucide-react";
import { getDictionary, getServerLocale } from "@/i18n";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (!session.advocateProfile) {
    if (session.role === "ADMIN") redirect("/admin");
    redirect("/auth/register");
  }

  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const unreadCount = await prisma.notification.count({
    where: { userId: session.userId, readAt: null },
  });

  const navItems = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/dashboard/calendar", label: t.nav.calendar, icon: CalendarDays },
    { href: "/dashboard/cases", label: t.nav.cases, icon: FolderOpen },
    { href: "/dashboard/statistics", label: t.nav.statistics, icon: BarChart3 },
    {
      href: "/dashboard/notifications",
      label: unreadCount > 0 ? `${t.nav.notifications} (${unreadCount})` : t.nav.notifications,
      icon: Bell,
    },
    { href: "/dashboard/profile", label: t.nav.profile, icon: UserCog },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="no-print mb-5 flex gap-2 overflow-x-auto pb-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-civic-300 hover:bg-civic-50 hover:text-civic-900"
            >
              <Icon className="h-4 w-4 text-civic-700" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </div>

      {session.advocateProfile.verificationStatus === "PENDING" && (
        <div className="no-print mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {t.dashboard.verificationPendingBanner}
        </div>
      )}
      {session.advocateProfile.verificationStatus === "SUSPENDED" && (
        <div className="no-print mb-5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-950">
          {t.dashboard.verificationSuspendedBanner}
        </div>
      )}

      {children}
    </div>
  );
}
