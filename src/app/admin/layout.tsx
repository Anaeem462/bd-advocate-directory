import Link from "next/link";
import { redirect } from "next/navigation";
import { getDictionary, getServerLocale } from "@/i18n";
import { getSession } from "@/lib/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  if (session.role !== "ADMIN") redirect("/dashboard");

  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const nav = [
    { href: "/admin", label: t.admin.overview },
    { href: "/admin/advocates", label: t.admin.advocates },
    { href: "/admin/cases", label: t.admin.cases },
    { href: "/admin/courts", label: t.admin.courts },
    { href: "/admin/taxonomies", label: t.admin.taxonomies },
    { href: "/admin/requests", label: t.admin.requests },
    { href: "/admin/content", label: t.admin.content },
    { href: "/admin/audit-logs", label: t.admin.auditLogs },
    { href: "/admin/backups", label: t.admin.backups },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-4 flex items-center justify-between">
        <span className="badge bg-slate-900 text-white">{t.admin.title}</span>
      </div>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-civic-300 hover:bg-civic-50"
          >
            {item.label}
          </Link>
        ))}
      </div>
      {children}
    </div>
  );
}
