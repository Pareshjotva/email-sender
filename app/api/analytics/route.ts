import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { connectDB } from "@/lib/db";
import { EmailLog } from "@/lib/models/EmailLog";
import { Campaign } from "@/lib/models/Campaign";
import { auth } from "@/auth";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId;

  await connectDB();
  const [statusCounts, recentCampaigns] = await Promise.all([
    EmailLog.aggregate([
      { $match: { tenantId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    Campaign.find({ tenantId }).sort({ createdAt: -1 }).limit(7).select("name sentCount failedCount totalContacts status createdAt"),
  ]);

  const stats = { sent: 0, failed: 0, pending: 0, opened: 0, clicked: 0 };
  for (const s of statusCounts) stats[s._id as keyof typeof stats] = s.count;

  return NextResponse.json({ stats, recentCampaigns });
}
