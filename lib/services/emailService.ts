import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import nodemailer from "nodemailer";
import { TenantSettings } from "@/lib/models/TenantSettings";
import { decrypt } from "@/lib/encryption";

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  senderName: string;
  senderEmail: string;
  tenantId: string;
}

export async function sendEmail(opts: SendEmailOptions): Promise<{ provider: string }> {
  const settings = await TenantSettings.findOne({ tenantId: opts.tenantId });
  const provider = settings?.emailProvider || "ses";

  if (provider === "ses") {
    const client = new SESClient({
      region: settings?.awsRegion || process.env.AWS_REGION!,
      credentials: {
        accessKeyId: settings?.awsAccessKeyId ? decrypt(settings.awsAccessKeyId) : process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: settings?.awsSecretAccessKey ? decrypt(settings.awsSecretAccessKey) : process.env.AWS_SECRET_ACCESS_KEY!,
      },
    });

    await client.send(new SendEmailCommand({
      Source: `${opts.senderName} <${opts.senderEmail}>`,
      Destination: { ToAddresses: [opts.to] },
      Message: {
        Subject: { Data: opts.subject },
        Body: { Html: { Data: opts.html } },
      },
    }));
    return { provider: "ses" };
  }

  // SMTP fallback
  const smtpPort = settings?.smtpPort || Number(process.env.SMTP_PORT) || 587;
  const smtpPass = settings?.smtpPass ? decrypt(settings.smtpPass) : process.env.SMTP_PASS;
  const transporter = nodemailer.createTransport({
    host: settings?.smtpHost || process.env.SMTP_HOST || "smtp.gmail.com",
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: settings?.smtpUser || process.env.SMTP_USER,
      pass: smtpPass,
    },
    tls: { rejectUnauthorized: false },
  });

  await transporter.verify();
  await transporter.sendMail({
    from: `${opts.senderName} <${opts.senderEmail}>`,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
  });
  return { provider: "smtp" };
}
