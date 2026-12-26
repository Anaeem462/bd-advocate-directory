import { NextResponse } from "next/server";
import { requireAdvocate } from "@/lib/auth";
import { getAdvocateWarnings } from "@/lib/cases";
import { handleApiError } from "@/lib/api-helpers";

export async function GET() {
  try {
    const session = await requireAdvocate();
    const warnings = await getAdvocateWarnings(session.advocateProfile.id);
    return NextResponse.json(warnings);
  } catch (err) {
    return handleApiError(err);
  }
}
