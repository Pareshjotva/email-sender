import crypto from "crypto";
import axios from "axios";
import { TenantSettings } from "../models/TenantSettings";
import { WebhookLog } from "../models/WebhookLog";

export interface WebhookPayload {
  event: "email_sent" | "email_failed" | "email_open" | "email_clicked";
  email: string;
  campaignId: string;
  status: string;
  timestamp: string;
  tenantId: string;
}

export async function triggerWebhook(payload: WebhookPayload, retryCount = 0): Promise<void> {
  const settings = await TenantSettings.findOne({ tenantId: payload.tenantId });
  if (!settings?.webhookUrl) return;

  const body = JSON.stringify(payload);
  const secret = settings.webhookSecret || process.env.WEBHOOK_SECRET!;
  const signature = crypto.createHmac("sha256", secret).update(body).digest("hex");

  const log = await WebhookLog.create({
    tenantId: payload.tenantId,
    event: payload.event,
    payload,
    url: settings.webhookUrl,
    status: "pending",
    retryCount,
  });

  try {
    const res = await axios.post(settings.webhookUrl, payload, {
      headers: { "X-Webhook-Signature": `sha256=${signature}`, "Content-Type": "application/json" },
      timeout: 10000,
    });
    await WebhookLog.findByIdAndUpdate(log._id, { status: "success", statusCode: res.status, response: JSON.stringify(res.data) });
  } catch (err) {
    const statusCode = axios.isAxiosError(err) ? err.response?.status : undefined;
    await WebhookLog.findByIdAndUpdate(log._id, { status: "failed", statusCode, response: err instanceof Error ? err.message : "Webhook failed" });
    if (retryCount < 3) {
      setTimeout(() => triggerWebhook(payload, retryCount + 1).catch(console.error), Math.pow(2, retryCount) * 5000);
    }
  }
}
