import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { correctionRequestSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  const ip = getClientIp(request);
  if (!checkRateLimit(`corr_req:${ip}`, 5, 600).allowed) {
    return jsonError("Too many requests submitted. Please wait before submitting again.", 429);
  }

  try {
    const body = correctionRequestSchema.parse(await request.json());
    const created = await prisma.correctionRequest.create({
      data: {
        targetType: body.targetType,
        targetId: body.targetId,
        requesterName: body.requesterName,
        requesterContact: body.requesterContact,
        requestType: body.requestType,
        details: body.details,
        status: "OPEN",
      },
      select: { id: true, status: true, createdAt: true },
    });
    return NextResponse.json({ ok: true, request: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
