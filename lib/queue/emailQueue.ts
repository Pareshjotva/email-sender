import { Queue, Worker, Job } from "bullmq";
import IORedis from "ioredis";

const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", { maxRetriesPerRequest: null });

export const emailQueue = new Queue("email-sending", { connection });
export const webhookQueue = new Queue("webhook-delivery", { connection });

export { connection };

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
  for (let i = 0; i < data.contacts.length; i += BATCH_SIZE) {
    const batch = data.contacts.slice(i, i + BATCH_SIZE);
    await emailQueue.add("send-batch", { ...data, contacts: batch, batchIndex: i / BATCH_SIZE }, {
      delay,
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
    });
  }
}
