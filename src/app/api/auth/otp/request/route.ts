import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { otpRequestSchema } from "@/lib/validation";
import { generateNumericOtp, hashIp, hashOtp } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getSmsProvider } from "@/lib/sms";
import { handleApiError, jsonError, requireSameOrigin } from "@/lib/api-helpers";

export async function POST(request: Request) {
  const originErr = requireSameOrigin(request);
  if (originErr) return originErr;

  try {
    const ip = getClientIp(request);
    const ipLimit = checkRateLimit(`otp_req_ip:${ip}`, 12, 300);
    if (!ipLimit.allowed) {
      return jsonError(
        `Too many OTP requests. Retry in ${ipLimit.resetAfterSeconds}s.`,
        429
      );
    }

    const body = otpRequestSchema.parse(await request.json());
    const mobileLimit = checkRateLimit(`otp_req_mob:${body.mobile}`, 4, 300);
    if (!mobileLimit.allowed) {
      return jsonError(
        `Please wait ${mobileLimit.resetAfterSeconds}s before requesting another OTP.`,
        429
      );
    }

    const ttlMinutes = Math.max(2, Number(process.env.OTP_TTL_MINUTES ?? 5));
    const maxAttempts = Math.max(3, Number(process.env.OTP_MAX_ATTEMPTS ?? 5));
    const code = generateNumericOtp(6);
    const codeHash = hashOtp(body.mobile, code);
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

    // Check user status for LOGIN without revealing secrets
    if (body.purpose === "LOGIN") {
      const existingUser = await prisma.user.findUnique({
        where: { mobile: body.mobile },
        select: { id: true, status: true },
      });
      if (!existingUser) {
        return jsonError("No account found for this mobile number. Please register first.", 404);
      }
      if (existingUser.status === "SUSPENDED") {
        return jsonError("This account is currently suspended.", 403);
      }
    }

    // Invalidate previous unconsumed challenges for same mobile + purpose
    await prisma.otpChallenge.updateMany({
      where: { mobile: body.mobile, purpose: body.purpose, consumedAt: null },
      data: { consumedAt: new Date() },
    });

    await prisma.otpChallenge.create({
      data: {
        mobile: body.mobile,
        purpose: body.purpose,
        codeHash,
        maxAttempts,
        expiresAt,
        ipHash: hashIp(ip),
      },
    });

    const sms = getSmsProvider();
    const message = `Your BD Advocates Directory verification code is ${code}. Valid for ${ttlMinutes} minutes. Do not share this code.`;
    const sent = await sms.send(body.mobile, message);
    if (!sent.ok) {
      return jsonError("Unable to send OTP SMS right now. Please try again later.", 502);
    }

    return NextResponse.json({
      ok: true,
      expiresInMinutes: ttlMinutes,
      provider: process.env.NODE_ENV === "development" ? sms.name : undefined,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
