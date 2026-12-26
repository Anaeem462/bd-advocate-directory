import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { LOCALE_COOKIE } from "@/i18n";
import { getSession, shouldUseSecureCookie } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { handleApiError, requireSameOrigin } from "@/lib/api-helpers";

const schema = z.object({
  locale: z.enum(["bn", "en"]),
});

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;
  try {
    const body = schema.parse(await request.json());
    const store = await cookies();
    store.set(LOCALE_COOKIE, body.locale, {
      httpOnly: false,
      secure: shouldUseSecureCookie(),
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });

    const session = await getSession();
    if (session) {
      await prisma.user.update({
        where: { id: session.userId },
        data: { preferredLocale: body.locale },
      });
    }
    return NextResponse.json({ ok: true, locale: body.locale });
  } catch (err) {
    return handleApiError(err);
  }
}
