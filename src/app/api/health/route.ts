import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      db: "connected",
      time: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[health]", err);
    return NextResponse.json(
      { ok: false, db: "unreachable" },
      { status: 503 }
    );
  }
}
