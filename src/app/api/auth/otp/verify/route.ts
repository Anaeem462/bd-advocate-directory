import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { otpVerifySchema } from "@/lib/validation";
import { hashOtp, timingSafeEqualHex } from "@/lib/crypto";
import { createSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { writeAuditLog } from "@/lib/audit";
import { getRequestMeta, handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const ip = getClientIp(request);
    const meta = getRequestMeta(request);
    const ipLimit = checkRateLimit(`otp_ver_ip:${ip}`, 20, 300);
    if (!ipLimit.allowed) {
      return jsonError("Too many verification attempts. Please wait.", 429);
    }

    const body = otpVerifySchema.parse(await request.json());

    const challenge = await prisma.otpChallenge.findFirst({
      where: {
        mobile: body.mobile,
        purpose: body.purpose,
        consumedAt: null,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!challenge) {
      return jsonError("OTP challenge not found or expired. Request a new code.", 400);
    }
    if (challenge.expiresAt.getTime() < Date.now()) {
      await prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: new Date() },
      });
      return jsonError("OTP has expired. Request a new code.", 400);
    }
    if (challenge.attempts >= challenge.maxAttempts) {
      await prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: new Date() },
      });
      return jsonError("Maximum OTP attempts exceeded. Request a new code.", 429);
    }

    const providedHash = hashOtp(body.mobile, body.code);
    const valid = timingSafeEqualHex(providedHash, challenge.codeHash);

    if (!valid) {
      await prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      return jsonError("Invalid OTP code.", 400);
    }

    // Consume OTP atomically
    await prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date(), attempts: { increment: 1 } },
    });

    let user = await prisma.user.findUnique({
      where: { mobile: body.mobile },
      include: { advocateProfile: { select: { id: true } } },
    });

    if (!user) {
      if (body.purpose === "LOGIN") {
        return jsonError("No account found. Please register first.", 404);
      }
      user = await prisma.user.create({
        data: {
          mobile: body.mobile,
          role: "ADVOCATE",
          status: "ACTIVE",
        },
        include: { advocateProfile: { select: { id: true } } },
      });
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: "USER_REGISTER_OTP",
        entityType: "User",
        entityId: user.id,
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
    } else if (user.status === "SUSPENDED") {
      return jsonError("Account is suspended.", 403);
    }

    await createSession(user.id, meta);

    await writeAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "USER_LOGIN",
      entityType: "User",
      entityId: user.id,
      ip: meta.ip,
      userAgent: meta.userAgent,
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        role: user.role,
        hasProfile: Boolean(user.advocateProfile),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
