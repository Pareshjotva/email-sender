import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { auth } from "@/auth";
import { triggerWebhook } from "@/lib/services/webhookService";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId;

  await triggerWebhook({
    event: "email_sent",
    email: "test@example.com",
    campaignId: "test-campaign-id",
    status: "sent",
    timestamp: new Date().toISOString(),
    tenantId,
  });

  return NextResponse.json({ success: true, message: "Test webhook triggered" });
}
