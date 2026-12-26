/**
 * [বাংলা নোট] ফাইল আপলোড ও স্টোরেজ অ্যাডাপ্টার (local/tmp অথবা S3/R2)। Magic-byte যাচাই ও sharp দিয়ে প্রোফাইল ছবি WebP-তে রিসাইজ করে EXIF মুছে ফেলে।
 */

import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { signLocalFileToken } from "./crypto";

export type StorageVisibility = "public" | "private";

export interface StoredFile {
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
}

const LOCAL_ROOT = path.resolve(
  process.env.LOCAL_STORAGE_ROOT ??
    (process.env.VERCEL ? "/tmp/.storage" : "./.storage")
);

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_DOC_MIMES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_DOC_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Inspects file magic bytes to prevent extension/Content-Type spoofing.
 */
export function detectMimeFromMagicBytes(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  // PDF: %PDF-
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  return null;
}

function assertSafeKey(storageKey: string): string {
  const normalized = storageKey.replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.includes("..") || normalized.includes("\0")) {
    throw new Error("Invalid storage key");
  }
  return normalized;
}

function getS3Client(): S3Client {
  return new S3Client({
    region: process.env.S3_REGION ?? "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
    },
    forcePathStyle: Boolean(process.env.S3_ENDPOINT),
  });
}

function isS3(): boolean {
  return (process.env.STORAGE_PROVIDER ?? "local").toLowerCase() === "s3";
}

export async function processAndStoreProfilePhoto(
  rawBuffer: Buffer,
  advocateId: string
): Promise<StoredFile> {
  if (rawBuffer.length > MAX_PHOTO_BYTES) {
    throw new Error("Photo exceeds maximum allowed size (5 MB)");
  }
  const detected = detectMimeFromMagicBytes(rawBuffer);
  if (!detected || !ALLOWED_IMAGE_MIMES.has(detected)) {
    throw new Error("Only JPEG, PNG, or WebP images are permitted");
  }

  // Re-encode to WebP (strips EXIF metadata, prevents polyglot payloads, shrinks for slow networks)
  const webpBuffer = await sharp(rawBuffer)
    .rotate()
    .resize(400, 400, { fit: "cover", position: "center" })
    .webp({ quality: 82 })
    .toBuffer();

  const key = `photos/${advocateId}/${crypto.randomUUID()}.webp`;
  await putObject("public", key, webpBuffer, "image/webp");
  return {
    storageKey: key,
    mimeType: "image/webp",
    sizeBytes: webpBuffer.length,
  };
}

export async function validateAndStoreVerificationDoc(
  rawBuffer: Buffer,
  advocateId: string
): Promise<StoredFile> {
  if (rawBuffer.length > MAX_DOC_BYTES) {
    throw new Error("Document exceeds maximum allowed size (10 MB)");
  }
  const detected = detectMimeFromMagicBytes(rawBuffer);
  if (!detected || !ALLOWED_DOC_MIMES.has(detected)) {
    throw new Error("Only PDF, JPEG, PNG, or WebP verification documents are permitted");
  }

  const ext =
    detected === "application/pdf"
      ? "pdf"
      : detected === "image/png"
      ? "png"
      : detected === "image/webp"
      ? "webp"
      : "jpg";

  const key = `verification/${advocateId}/${crypto.randomUUID()}.${ext}`;
  await putObject("private", key, rawBuffer, detected);
  return {
    storageKey: key,
    mimeType: detected,
    sizeBytes: rawBuffer.length,
  };
}

export async function putObject(
  visibility: StorageVisibility,
  rawKey: string,
  buffer: Buffer,
  mimeType: string
): Promise<void> {
  const key = assertSafeKey(rawKey);
  if (isS3()) {
    const bucket =
      visibility === "public"
        ? process.env.S3_PUBLIC_BUCKET
        : process.env.S3_PRIVATE_BUCKET;
    if (!bucket) throw new Error(`Missing S3 bucket env for ${visibility}`);
    const s3 = getS3Client();
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
        CacheControl: visibility === "public" ? "public, max-age=31536000, immutable" : "no-store",
      })
    );
    return;
  }

  const fullPath = path.resolve(LOCAL_ROOT, visibility, key);
  const expectedBase = path.resolve(LOCAL_ROOT, visibility);
  if (!fullPath.startsWith(expectedBase + path.sep)) {
    throw new Error("Invalid storage path traversal");
  }
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, buffer);
}

export async function readLocalObject(
  visibility: StorageVisibility,
  rawKey: string
): Promise<Buffer> {
  const key = assertSafeKey(rawKey);
  const fullPath = path.resolve(LOCAL_ROOT, visibility, key);
  const expectedBase = path.resolve(LOCAL_ROOT, visibility);
  if (!fullPath.startsWith(expectedBase + path.sep)) {
    throw new Error("Invalid storage path traversal");
  }
  return fs.readFile(fullPath);
}

export async function deleteObject(visibility: StorageVisibility, rawKey: string): Promise<void> {
  const key = assertSafeKey(rawKey);
  if (isS3()) {
    const bucket =
      visibility === "public"
        ? process.env.S3_PUBLIC_BUCKET
        : process.env.S3_PRIVATE_BUCKET;
    if (!bucket) return;
    await getS3Client()
      .send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
      .catch(() => {});
    return;
  }
  const fullPath = path.resolve(LOCAL_ROOT, visibility, key);
  await fs.unlink(fullPath).catch(() => {});
}

export function getPublicFileUrl(storageKey: string | null | undefined): string | null {
  if (!storageKey) return null;
  const key = assertSafeKey(storageKey);
  if (isS3() && process.env.S3_PUBLIC_BASE_URL) {
    return `${process.env.S3_PUBLIC_BASE_URL.replace(/\/$/, "")}/${key}`;
  }
  return `/api/files/public/${key}`;
}

export async function getPrivateSignedUrl(storageKey: string, ttlSeconds = 120): Promise<string> {
  const key = assertSafeKey(storageKey);
  if (isS3()) {
    const bucket = process.env.S3_PRIVATE_BUCKET;
    if (!bucket) throw new Error("Missing S3_PRIVATE_BUCKET");
    const cmd = new GetObjectCommand({ Bucket: bucket, Key: key });
    const configuredTtl = Number(process.env.S3_SIGNED_URL_TTL_SECONDS ?? ttlSeconds);
    return getSignedUrl(getS3Client(), cmd, {
      expiresIn: Number.isFinite(configuredTtl) ? configuredTtl : ttlSeconds,
    });
  }
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const sig = signLocalFileToken(key, exp);
  return `/api/files/private?key=${encodeURIComponent(key)}&exp=${exp}&sig=${encodeURIComponent(sig)}`;
}
