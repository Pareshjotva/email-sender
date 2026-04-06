import { Queue } from "bullmq";
import IORedis from "ioredis";

let _connection: IORedis | null = null;
let _emailQueue: Queue | null = null;
let _webhookQueue: Queue | null = null;

function getConnection() {
  if (!_connection) {
    _connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", { maxRetriesPerRequest: null });
  }
  return _connection;
}

export function getEmailQueue() {
  if (!_emailQueue) _emailQueue = new Queue("email-sending", { connection: getConnection() });
  return _emailQueue;
}

export function getWebhookQueue() {
  if (!_webhookQueue) _webhookQueue = new Queue("webhook-delivery", { connection: getConnection() });
  return _webhookQueue;
}

export const connection = { get: getConnection };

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
  const delay = data.scheduledAt ? Math.max(0, new Date(data.scheduledAt).getTime() - Date.now()) : 0;
  const BATCH_SIZE = 100;
  const queue = getEmailQueue();
  for (let i = 0; i < data.contacts.length; i += BATCH_SIZE) {
    const batch = data.contacts.slice(i, i + BATCH_SIZE);
    await queue.add("send-batch", { ...data, contacts: batch, batchIndex: i / BATCH_SIZE }, {
      delay,
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
    });
  }
}
