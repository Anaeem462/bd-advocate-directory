import { NextResponse } from "next/server";
import { verifyLocalFileToken } from "@/lib/crypto";
import { readLocalObject } from "@/lib/storage";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key") ?? "";
  const exp = Number(searchParams.get("exp") ?? 0);
  const sig = searchParams.get("sig") ?? "";

  if (!key || !exp || !sig || key.includes("..")) {
    return NextResponse.json({ error: "Invalid signed URL" }, { status: 400 });
  }
  if (!verifyLocalFileToken(key, exp, sig)) {
    return NextResponse.json({ error: "Signed URL expired or invalid" }, { status: 403 });
  }

  try {
    const buf = await readLocalObject("private", key);
    const contentType = key.endsWith(".pdf")
      ? "application/pdf"
      : key.endsWith(".png")
      ? "image/png"
      : key.endsWith(".webp")
      ? "image/webp"
      : "image/jpeg";

    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": "inline",
        "Cache-Control": "no-store, private",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
