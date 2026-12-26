import { NextResponse } from "next/server";
import { readLocalObject } from "@/lib/storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  try {
    const { key } = await context.params;
    const joined = key.join("/");
    if (!joined || joined.includes("..")) {
      return NextResponse.json({ error: "Invalid key" }, { status: 400 });
    }
    const buf = await readLocalObject("public", joined);
    const contentType = joined.endsWith(".webp")
      ? "image/webp"
      : joined.endsWith(".png")
      ? "image/png"
      : joined.endsWith(".jpg") || joined.endsWith(".jpeg")
      ? "image/jpeg"
      : "application/octet-stream";

    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
