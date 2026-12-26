import { redirect } from "next/navigation";
import { getDictionary, getServerLocale } from "@/i18n";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { RegisterFlow } from "@/components/auth/RegisterFlow";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const locale = await getServerLocale();
  const t = getDictionary(locale);
  const session = await getSession();

  if (session?.advocateProfile) {
    redirect("/dashboard");
  }

  const [courts, expertises] = await Promise.all([
    prisma.court.findMany({
      where: { isActive: true },
      select: { id: true, nameBn: true, nameEn: true },
      orderBy: { nameEn: "asc" },
    }),
    prisma.expertiseArea.findMany({
      where: { isActive: true },
      select: { id: true, nameBn: true, nameEn: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">{t.auth.registerTitle}</h1>
      <div className="mt-5">
        <RegisterFlow
          alreadyAuthed={Boolean(session)}
          courts={courts}
          expertises={expertises}
        />
      </div>
    </div>
  );
}
