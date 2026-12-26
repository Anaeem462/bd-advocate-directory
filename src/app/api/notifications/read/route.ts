import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/auth";
import { handleApiError, requireSameOrigin } from "@/lib/api-helpers";

const schema = z.object({
  id: z.string().uuid().optional(),
  all: z.boolean().optional(),
});

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;
  try {
    const user = await requireAuth();
    const body = schema.parse(await request.json());
    if (body.all) {
      await prisma.notification.updateMany({
        where: { userId: user.userId, readAt: null },
        data: { readAt: new Date() },
      });
    } else if (body.id) {
      await prisma.notification.updateMany({
        where: { id: body.id, userId: user.userId },
        data: { readAt: new Date() },
      });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
