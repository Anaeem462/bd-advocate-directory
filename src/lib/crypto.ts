/**
 * [বাংলা নোট] নিরাপদ ক্রিপ্টোগ্রাফি হেল্পার: OTP ও সেশন টোকেন HMAC হ্যাশিং, constant-time তুলনা এবং লোকাল প্রাইভেট ফাইলের স্বাক্ষরিত (signed) URL তৈরি।
 */

import crypto from "crypto";

const getEnv = (key: string, fallback: string) => {
  const val = process.env[key];
  if (val && val.length > 0) return val;
  if (process.env.NODE_ENV === "production") {
    throw new Error(`Missing required secret environment variable: ${key}`);
  }
  return fallback;
};

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function hmacHex(value: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

export function hashOtp(mobile: string, code: string): string {
  const secret = getEnv("OTP_SECRET", "dev-only-otp-secret-change-in-production");
  return hmacHex(`${mobile}:${code}`, secret);
}

export function hashSessionToken(token: string): string {
  const secret = getEnv("SESSION_SECRET", "dev-only-session-secret-change-in-production");
  return hmacHex(token, secret);
}

export function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  const salt = getEnv("IP_HASH_SALT", "dev-only-ip-salt-change-in-production");
  return hmacHex(ip, salt).slice(0, 32);
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function generateNumericOtp(length = 6): string {
  const max = 10 ** length;
  const n = crypto.randomInt(0, max);
  return String(n).padStart(length, "0");
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signLocalFileToken(storageKey: string, expiresAtUnix: number): string {
  const secret = getEnv("SESSION_SECRET", "dev-only-session-secret-change-in-production");
  return hmacHex(`file:${storageKey}:${expiresAtUnix}`, secret);
}

export function verifyLocalFileToken(storageKey: string, expiresAtUnix: number, sig: string): boolean {
  if (Date.now() / 1000 > expiresAtUnix) return false;
  const expected = signLocalFileToken(storageKey, expiresAtUnix);
  return timingSafeEqualHex(expected, sig);
}
