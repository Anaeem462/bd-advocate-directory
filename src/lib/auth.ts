/**
 * [বাংলা নোট] সেশন ও অনুমতি (RBAC) ব্যবস্থাপনা। সব প্রাইভেট API ও পেজে `requireAuth`, `requireAdvocate`, `requireAdmin` দিয়ে সার্ভার-সাইড অ্যাক্সেস যাচাই করা হয়।
 */

import { cookies } from "next/headers";
import { prisma } from "./db";
import { generateSessionToken, hashIp, hashSessionToken } from "./crypto";
import type { UserRole, UserStatus, VerificationStatus } from "@prisma/client";

export const SESSION_COOKIE = "bd_adv_session";

export interface SessionUser {
  sessionId: string;
  userId: string;
  mobile: string;
  role: UserRole;
  status: UserStatus;
  preferredLocale: "bn" | "en";
  advocateProfile: {
    id: string;
    slug: string;
    fullNameBn: string;
    fullNameEn: string;
    verificationStatus: VerificationStatus;
    photoKey: string | null;
  } | null;
}

function getSessionTtlHours(): number {
  const n = Number(process.env.SESSION_TTL_HOURS ?? 168);
  return Number.isFinite(n) && n > 0 ? n : 168;
}

export function shouldUseSecureCookie(): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  return process.env.NODE_ENV === "production";
}

export async function createSession(
  userId: string,
  meta?: { ip?: string | null; userAgent?: string | null }
): Promise<{ token: string; expiresAt: Date }> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + getSessionTtlHours() * 3600 * 1000);

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      ipHash: hashIp(meta?.ip),
      userAgent: meta?.userAgent?.slice(0, 512) ?? null,
    },
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: shouldUseSecureCookie(),
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return { token, expiresAt };
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const tokenHash = hashSessionToken(token);
    await prisma.session.deleteMany({ where: { tokenHash } }).catch(() => {});
  }
  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: shouldUseSecureCookie(),
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionFromToken(token: string | undefined): Promise<SessionUser | null> {
  if (!token || token.length < 16) return null;
  const tokenHash = hashSessionToken(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      expiresAt: true,
      user: {
        select: {
          id: true,
          mobile: true,
          role: true,
          status: true,
          preferredLocale: true,
          advocateProfile: {
            select: {
              id: true,
              slug: true,
              fullNameBn: true,
              fullNameEn: true,
              verificationStatus: true,
              photoKey: true,
            },
          },
        },
      },
    },
  });

  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  if (session.user.status === "SUSPENDED") {
    return null;
  }

  return {
    sessionId: session.id,
    userId: session.user.id,
    mobile: session.user.mobile,
    role: session.user.role,
    status: session.user.status,
    preferredLocale: session.user.preferredLocale,
    advocateProfile: session.user.advocateProfile,
  };
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  return getSessionFromToken(store.get(SESSION_COOKIE)?.value);
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) throw new AuthError("Authentication required", 401);
  return user;
}

export async function requireAdvocate(): Promise<SessionUser & { advocateProfile: NonNullable<SessionUser["advocateProfile"]> }> {
  const user = await requireAuth();
  if (user.role !== "ADVOCATE" && user.role !== "ADMIN") {
    throw new AuthError("Forbidden", 403);
  }
  if (!user.advocateProfile) {
    throw new AuthError("Advocate profile required", 403);
  }
  return user as SessionUser & { advocateProfile: NonNullable<SessionUser["advocateProfile"]> };
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireAuth();
  if (user.role !== "ADMIN") {
    throw new AuthError("Administrator privileges required", 403);
  }
  return user;
}

/**
 * Basic same-origin CSRF protection for state-changing API requests.
 */
export function verifySameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const origin = request.headers.get("origin");
  if (!origin) {
    // Allow non-browser clients (e.g. curl/tests) only if no Sec-Fetch-Site cross-site header
    const fetchSite = request.headers.get("sec-fetch-site");
    return !fetchSite || fetchSite === "same-origin" || fetchSite === "none";
  }

  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}
