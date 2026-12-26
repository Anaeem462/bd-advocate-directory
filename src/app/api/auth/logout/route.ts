import { NextResponse } from "next/server";
import { destroySession, getSession } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, requireSameOrigin } from "@/lib/api-helpers";

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;
  const session = await getSession();
  const meta = getRequestMeta(request);
  await destroySession();
  if (session) {
    await writeAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: "USER_LOGOUT",
      entityType: "User",
      entityId: session.userId,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });
  }
  return NextResponse.json({ ok: true });
}
