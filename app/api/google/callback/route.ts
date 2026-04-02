import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { auth } from "@/auth";
import { exchangeCode } from "@/lib/services/googleService";
import { connectDB } from "@/lib/db";
import { TenantSettings } from "@/lib/models/TenantSettings";
import { encrypt } from "@/lib/encryption";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.redirect(new URL("/login", req.url));
  const tenantId = (session.user as any).tenantId;

  const code = req.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/settings?error=no_code", req.url));

  try {
    const tokens = await exchangeCode(code);
    await connectDB();
    await TenantSettings.findOneAndUpdate(
      { tenantId },
      {
        googleAccessToken: tokens.access_token ? encrypt(tokens.access_token) : undefined,
        googleRefreshToken: tokens.refresh_token ? encrypt(tokens.refresh_token) : undefined,
        googleTokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
      },
      { upsert: true }
    );
    return NextResponse.redirect(new URL("/settings?google=connected", req.url));
  } catch {
    return NextResponse.redirect(new URL("/settings?error=google_auth_failed", req.url));
  }
}
