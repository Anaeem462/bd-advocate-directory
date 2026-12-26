import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({
    user: {
      id: session.userId,
      mobile: session.mobile,
      role: session.role,
      preferredLocale: session.preferredLocale,
      advocateProfile: session.advocateProfile,
    },
  });
}
