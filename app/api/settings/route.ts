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

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId;

  await connectDB();
  const settings = await TenantSettings.findOne({ tenantId }).select("-awsSecretAccessKey -smtpPass -googleAccessToken -googleRefreshToken");
  return NextResponse.json(settings || {});
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId;

  try {
    const body = await req.json();
    const data = schema.parse(body);
    await connectDB();

    const update: any = { ...data, updatedAt: new Date() };
    if (data.awsSecretAccessKey) update.awsSecretAccessKey = encrypt(data.awsSecretAccessKey);
    if (data.smtpPass) update.smtpPass = encrypt(data.smtpPass);

    const settings = await TenantSettings.findOneAndUpdate(
      { tenantId },
      { $set: update },
      { upsert: true, new: true }
    ).select("-awsSecretAccessKey -smtpPass -googleAccessToken -googleRefreshToken");

    return NextResponse.json(settings);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
