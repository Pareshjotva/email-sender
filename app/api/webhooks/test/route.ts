import { NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { connectDB } from "@/lib/db";
import { TenantSettings } from "@/lib/models/TenantSettings";
import { auth } from "@/auth";
import { triggerWebhook } from "@/lib/services/webhookService";

export async function POST() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;

  await connectDB();
  if (!await TenantSettings.exists({ tenantId, webhookUrl: { $type: "string", $ne: "" } })) {
    return NextResponse.json({ error: "Save a webhook URL first" }, { status: 400 });
  }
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
