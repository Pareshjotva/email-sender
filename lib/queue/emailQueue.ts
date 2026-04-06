import nodemailer from "nodemailer";
import { TenantSettings } from "@/lib/models/TenantSettings";
import { EmailLog } from "@/lib/models/EmailLog";
import { Campaign } from "@/lib/models/Campaign";
import { decrypt } from "@/lib/encryption";

export async function addEmailJob(data: {
  tenantId: string;
  campaignId: string;
  contacts: { email: string; name?: string }[];
  subject: string;
  body: string;
  senderName: string;
  senderEmail: string;
  scheduledAt?: Date;
}) {
  // Run in background, don't await
  sendEmails(data).catch(console.error);
}

async function sendEmails(data: {
  tenantId: string;
  campaignId: string;
  contacts: { email: string; name?: string }[];
  subject: string;
  body: string;
  senderName: string;
  senderEmail: string;
}) {
  const settings = await TenantSettings.findOne({ tenantId: data.tenantId });
  const provider = settings?.emailProvider || "smtp";

  const port = settings?.smtpPort || Number(process.env.SMTP_PORT) || 587;
  const pass = settings?.smtpPass ? decrypt(settings.smtpPass) : process.env.SMTP_PASS;

  const transporter = nodemailer.createTransport(
    provider === "smtp"
      ? {
          host: settings?.smtpHost || process.env.SMTP_HOST || "smtp.gmail.com",
          port,
          secure: port === 465,
          auth: {
            user: settings?.smtpUser || process.env.SMTP_USER,
            pass,
          },
          tls: { rejectUnauthorized: false },
        }
      : {
          host: settings?.smtpHost || process.env.SMTP_HOST || "smtp.gmail.com",
          port,
          secure: port === 465,
          auth: {
            user: settings?.smtpUser || process.env.SMTP_USER,
            pass,
          },
          tls: { rejectUnauthorized: false },
        }
  );

  let sentCount = 0;
  let failedCount = 0;

  for (const contact of data.contacts) {
    const html = data.body.replace(/{{name}}/gi, contact.name || contact.email);
    try {
      await transporter.sendMail({
        from: `${data.senderName} <${data.senderEmail}>`,
        to: contact.email,
        subject: data.subject,
        html,
      });
      await EmailLog.findOneAndUpdate(
        { tenantId: data.tenantId, campaignId: data.campaignId, email: contact.email },
        { status: "sent", provider, sentAt: new Date() },
        { upsert: true }
      );
      sentCount++;
    } catch (err: any) {
      await EmailLog.findOneAndUpdate(
        { tenantId: data.tenantId, campaignId: data.campaignId, email: contact.email },
        { status: "failed", error: err.message, provider },
        { upsert: true }
      );
      failedCount++;
    }
  }

  await Campaign.findByIdAndUpdate(data.campaignId, {
    $inc: { sentCount, failedCount },
    status: "sent",
    sentAt: new Date(),
  });
}
