/**
 * [বাংলা নোট] অ্যাডমিন ও গুরুত্বপূর্ণ পরিবর্তনের অডিট লগ। OTP, টোকেন, পাসওয়ার্ড ও privateNotes স্বয়ংক্রিয়ভাবে `[REDACTED]` করে সংরক্ষণ করে।
 */

import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { hashIp } from "./crypto";

const REDACTED_KEYS = new Set([
  "code",
  "codeHash",
  "otp",
  "token",
  "tokenHash",
  "password",
  "secret",
  "privateNotes",
  "outcomeNote",
]);

function redactObject(input: unknown): unknown {
  if (input === null || input === undefined) return input;
  if (Array.isArray(input)) return input.map(redactObject);
  if (typeof input === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (REDACTED_KEYS.has(k)) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = redactObject(v);
      }
    }
    return out;
  }
  return input;
}

export interface AuditInput {
  actorId?: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  diff?: Record<string, unknown> | null;
  ip?: string | null;
  userAgent?: string | null;
}

export async function writeAuditLog(input: AuditInput): Promise<void> {
  try {
    const safeDiff = input.diff
      ? (redactObject(input.diff) as Prisma.InputJsonValue)
      : Prisma.JsonNull;

    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorRole: input.actorRole,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        diffJson: safeDiff,
        ipHash: hashIp(input.ip),
        userAgent: input.userAgent?.slice(0, 512) ?? null,
      },
    });
  } catch (err) {
    console.error("[audit] Failed to persist audit log:", err);
  }
}
