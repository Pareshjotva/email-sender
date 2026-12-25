import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { connectDB } from "@/lib/db";
import { EmailLog } from "@/lib/models/EmailLog";
import { auth } from "@/auth";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;

  const { searchParams } = new URL(req.url);
  const campaignId = searchParams.get("campaignId");
  const page = Number(searchParams.get("page") || 1);
  const limit = Number(searchParams.get("limit") || 50);

  await connectDB();
  const filter: Record<string, string> = { tenantId };
  if (campaignId) filter.campaignId = campaignId;

  const [logs, total] = await Promise.all([
    EmailLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    EmailLog.countDocuments(filter),
  ]);
  return NextResponse.json({ logs, total, pages: Math.ceil(total / limit) });
}
