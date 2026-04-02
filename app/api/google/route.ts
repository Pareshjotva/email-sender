import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { auth } from "@/auth";
import { getAuthUrl } from "@/lib/services/googleService";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = getAuthUrl();
  return NextResponse.redirect(url);
}
