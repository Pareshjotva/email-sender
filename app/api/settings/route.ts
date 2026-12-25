import { NextRequest, NextResponse } from "next/server";
export const dynamic = 'force-dynamic';
import { connectDB } from "@/lib/db";
import { TenantSettings } from "@/lib/models/TenantSettings";
import { auth } from "@/auth";
import { encrypt } from "@/lib/encryption";
import { z } from "zod";

const schema = z.object({
  webhookUrl: z.string().url().optional().or(z.literal("")),
  webhookSecret: z.string().optional(),
  emailProvider: z.enum(["ses", "smtp"]).optional(),
  awsRegion: z.string().optional(),
  awsAccessKeyId: z.string().optional(),
  awsSecretAccessKey: z.string().optional(),
  awsSesFromEmail: z.string().email().optional().or(z.literal("")),
  smtpHost: z.string().optional(),
  smtpPort: z.number().optional(),
  smtpUser: z.string().optional(),
  smtpPass: z.string().optional(),
  dailySendLimit: z.number().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;

  await connectDB();
  const settings = await TenantSettings.findOne({ tenantId }).select("-awsAccessKeyId -webhookSecret -awsSecretAccessKey -smtpPass -googleAccessToken -googleRefreshToken");
  const googleConnected = !!(await TenantSettings.exists({ tenantId, googleAccessToken: { $type: "string", $ne: "" } }));
  return NextResponse.json({ ...settings?.toObject(), googleConnected });
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;

  try {
    const body = await req.json();
    const data = schema.parse(body);
    await connectDB();

    const update: Record<string, unknown> = { ...data, updatedAt: new Date() };
    for (const key of ["awsSecretAccessKey", "smtpPass", "webhookSecret"]) {
      if (typeof update[key] !== "string" || !update[key]) delete update[key];
      else if (key !== "webhookSecret") update[key] = encrypt(update[key]);
    }
    if (!data.awsAccessKeyId) delete update.awsAccessKeyId;

    const settings = await TenantSettings.findOneAndUpdate(
      { tenantId },
      { $set: update },
      { upsert: true, returnDocument: "after" }
    ).select("-awsAccessKeyId -webhookSecret -awsSecretAccessKey -smtpPass -googleAccessToken -googleRefreshToken");

    return NextResponse.json(settings);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Request failed" }, { status: 400 });
  }
}
