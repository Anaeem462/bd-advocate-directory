/**
 * [বাংলা নোট] সব API রুটের জন্য কমন এরর হ্যান্ডলিং, একই-অরিজিন (CSRF) সুরক্ষা এবং IP/User-Agent মেটাডেটা হেল্পার।
 */

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { AuthError, verifySameOrigin } from "./auth";

export function jsonError(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    { error: message, ...(details ? { details } : {}) },
    { status }
  );
}

export function handleApiError(err: unknown) {
  if (err instanceof AuthError) {
    return jsonError(err.message, err.status);
  }
  if (err instanceof ZodError) {
    return jsonError("Validation failed", 400, err.flatten());
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return jsonError("Duplicate record conflict", 409);
    }
    if (err.code === "P2025") {
      return jsonError("Record not found", 404);
    }
    if (err.code === "P2003") {
      return jsonError("Referenced record does not exist", 400);
    }
  }
  // Surface PostgreSQL CHECK constraint violations clearly
  if (
    err instanceof Error &&
    err.message.includes("cases_sensitive_cannot_be_public")
  ) {
    return jsonError(
      "Sensitive cases (children, sexual offences, family matters, or closed hearings) can never be made public.",
      400
    );
  }
  console.error("[api-error]", err);
  return jsonError("Internal server error", 500);
}

export function requireSameOrigin(request: Request): NextResponse | null {
  if (!verifySameOrigin(request)) {
    return jsonError("Invalid request origin", 403);
  }
  return null;
}

export function getRequestMeta(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "127.0.0.1";
  const userAgent = request.headers.get("user-agent") ?? null;
  return { ip, userAgent };
}
