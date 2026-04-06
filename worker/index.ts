import "dotenv/config";
import mongoose from "mongoose";
import { Worker, Job } from "bullmq";
import IORedis from "ioredis";
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";
import nodemailer from "nodemailer";
import CryptoJS from "crypto-js";
import axios from "axios";
import crypto from "crypto";

// ── DB ──────────────────────────────────────────────────────────────────────
async function connectDB() {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(process.env.MONGODB_URI!);
    console.log("Worker: MongoDB connected");
  }
}

// ── Schemas ─────────────────────────────────────────────────────────────────
const EmailLogSchema = new mongoose.Schema({
  tenantId: String, campaignId: String, email: String,
  status: { type: String, default: "pending" }, error: String,
  provider: String, retryCount: { type: Number, default: 0 },
  sentAt: Date, createdAt: { type: Date, default: Date.now },
});
const CampaignSchema = new mongoose.Schema({
  tenantId: String, status: String, sentCount: { type: Number, default: 0 },
  failedCount: { type: Number, default: 0 },
});
const TenantSettingsSchema = new mongoose.Schema({
  tenantId: String, emailProvider: String,
  awsRegion: String, awsAccessKeyId: String, awsSecretAccessKey: String,
  smtpHost: String, smtpPort: Number, smtpUser: String, smtpPass: String,
  webhookUrl: String, webhookSecret: String,
});
const WebhookLogSchema = new mongoose.Schema({
  tenantId: String, event: String, payload: mongoose.Schema.Types.Mixed,
  url: String, status: { type: String, default: "pending" },
  statusCode: Number, response: String, retryCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

const EmailLog = mongoose.models.EmailLog || mongoose.model("EmailLog", EmailLogSchema);
const Campaign = mongoose.models.Campaign || mongoose.model("Campaign", CampaignSchema);
const TenantSettings = mongoose.models.TenantSettings || mongoose.model("TenantSettings", TenantSettingsSchema);
const WebhookLog = mongoose.models.WebhookLog || mongoose.model("WebhookLog", WebhookLogSchema);

// ── Helpers ──────────────────────────────────────────────────────────────────
const KEY = process.env.ENCRYPTION_KEY!;
function decrypt(cipher: string) {
  return CryptoJS.AES.decrypt(cipher, KEY).toString(CryptoJS.enc.Utf8);
}

async function sendViaSES(opts: any, settings: any) {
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
    Message: { Subject: { Data: opts.subject }, Body: { Html: { Data: opts.html } } },
  }));
}

async function sendViaSMTP(opts: any, settings: any) {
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
  await transporter.sendMail({ from: `${opts.senderName} <${opts.senderEmail}>`, to: opts.to, subject: opts.subject, html: opts.html });
}

async function fireWebhook(tenantId: string, payload: any, settings: any, retryCount = 0) {
  if (!settings?.webhookUrl) return;
  const body = JSON.stringify(payload);
  const secret = settings.webhookSecret || process.env.WEBHOOK_SECRET!;
  const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");

  const log = await WebhookLog.create({ tenantId, event: payload.event, payload, url: settings.webhookUrl, status: "pending", retryCount });
  try {
    const res = await axios.post(settings.webhookUrl, payload, {
      headers: { "X-Webhook-Signature": `sha256=${sig}`, "Content-Type": "application/json" },
      timeout: 10000,
    });
    await WebhookLog.findByIdAndUpdate(log._id, { status: "success", statusCode: res.status });
  } catch (err: any) {
    await WebhookLog.findByIdAndUpdate(log._id, { status: "failed", statusCode: err.response?.status, response: err.message });
    if (retryCount < 3) setTimeout(() => fireWebhook(tenantId, payload, settings, retryCount + 1), Math.pow(2, retryCount) * 5000);
  }
}

// ── Worker ───────────────────────────────────────────────────────────────────
const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", { maxRetriesPerRequest: null });

const worker = new Worker("email-sending", async (job: Job) => {
  await connectDB();
  const { tenantId, campaignId, contacts, subject, body, senderName, senderEmail } = job.data;

  const settings = await TenantSettings.findOne({ tenantId });
  const provider = settings?.emailProvider || "ses";

  let sentCount = 0, failedCount = 0;

  for (const contact of contacts) {
    const personalizedHtml = body.replace(/{{name}}/gi, contact.name || contact.email);
    try {
      if (provider === "ses") await sendViaSES({ to: contact.email, subject, html: personalizedHtml, senderName, senderEmail }, settings);
      else await sendViaSMTP({ to: contact.email, subject, html: personalizedHtml, senderName, senderEmail }, settings);

      await EmailLog.findOneAndUpdate(
        { tenantId, campaignId, email: contact.email },
        { status: "sent", provider, sentAt: new Date(), retryCount: job.attemptsMade },
        { upsert: true }
      );
      sentCount++;

      await fireWebhook(tenantId, { event: "email_sent", email: contact.email, campaignId, status: "sent", timestamp: new Date().toISOString(), tenantId }, settings);
    } catch (err: any) {
      await EmailLog.findOneAndUpdate(
        { tenantId, campaignId, email: contact.email },
        { status: "failed", error: err.message, provider, retryCount: job.attemptsMade },
        { upsert: true }
      );
      failedCount++;
      await fireWebhook(tenantId, { event: "email_failed", email: contact.email, campaignId, status: "failed", timestamp: new Date().toISOString(), tenantId }, settings);
    }

    // Rate limiting: ~14 emails/sec
    await new Promise((r) => setTimeout(r, 70));
  }

  await Campaign.findByIdAndUpdate(campaignId, {
    $inc: { sentCount, failedCount },
    status: "sent",
    sentAt: new Date(),
  });

  console.log(`Batch done: ${sentCount} sent, ${failedCount} failed`);
}, { connection, concurrency: 5 });

worker.on("failed", (job, err) => console.error(`Job ${job?.id} failed:`, err.message));
worker.on("completed", (job) => console.log(`Job ${job.id} completed`));

console.log("Email worker started...");
