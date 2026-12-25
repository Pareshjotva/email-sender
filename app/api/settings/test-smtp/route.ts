import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { TenantSettings } from "@/lib/models/TenantSettings";
import { decrypt } from "@/lib/encryption";
import nodemailer from "nodemailer";
import { z } from "zod";

const schema = z.object({
  testEmail: z.string().email(),
  smtpHost: z.string().optional(),
  smtpPort: z.number().optional(),
  smtpUser: z.string().optional(),
  smtpPass: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = session.user.tenantId;

  try {
    const body = await req.json();
    const data = schema.parse(body);

    if (process.env.MAIL_MODE === "preview") return NextResponse.json({ error: "Local preview mode is enabled. SMTP is disabled." }, { status: 409 });
    await connectDB();
    const settings = await TenantSettings.findOne({ tenantId });

    const host = data.smtpHost || settings?.smtpHost || process.env.SMTP_HOST || "smtp.gmail.com";
    const port = data.smtpPort || settings?.smtpPort || Number(process.env.SMTP_PORT) || 587;
    const user = data.smtpUser || settings?.smtpUser || process.env.SMTP_USER;
    const pass = data.smtpPass
      ? data.smtpPass
      : settings?.smtpPass
      ? decrypt(settings.smtpPass)
      : process.env.SMTP_PASS;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },

    });

    await transporter.verify();

    await transporter.sendMail({
      from: `Email SaaS Test <${user}>`,
      to: data.testEmail,
      subject: "✅ SMTP Test Successful",
      html: `<p>Your SMTP configuration is working!</p><p><b>Host:</b> ${host}<br/><b>Port:</b> ${port}<br/><b>User:</b> ${user}</p>`,
    });

    return NextResponse.json({ success: true, message: `Test email sent to ${data.testEmail}` });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Request failed" }, { status: 400 });
  }
}
