import { Campaign } from "../models/Campaign";
import { EmailLog } from "../models/EmailLog";
import { sendEmail } from "../services/emailService";
import { triggerWebhook } from "../services/webhookService";

export async function processNextCampaign() {
  // Only claim jobs with a saved snapshot. Never replay legacy campaigns.
  const job = await Campaign.findOneAndUpdate({
    "recipients.0": { $exists: true },
    $or: [{ status: "queued" }, { status: "scheduled", scheduledAt: { $lte: new Date() } }],
  }, { status: "sending", updatedAt: new Date() }, {
    sort: { createdAt: 1 }, returnDocument: "after",
  }).select("+recipients");
  if (!job) return false;

  const { tenantId, subject, senderName, senderEmail } = job;
  const campaignId = String(job._id);
  let sentCount = 0, failedCount = 0, previewCount = 0;
  try {
    for (const { email, name } of job.recipients) {
      const text = (name || email).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      const html = job.body.replace(/{{name}}/gi, () => text);
      let provider, error;
      try {
        ({ provider } = await sendEmail({ tenantId, subject, senderName, senderEmail, to: email, html }));
      } catch (err) {
        error = err instanceof Error ? err.message : "Delivery failed";
      }
      const status = !provider ? "failed" : provider === "preview" ? "preview" : "sent";
      if (status === "preview") previewCount++;
      else if (status === "sent") sentCount++;
      else failedCount++;
      await EmailLog.create({ tenantId, campaignId, email, status, provider: provider ?? null,
        error, sentAt: status === "sent" ? new Date() : undefined });
      if (process.env.MAIL_MODE !== "preview") {
        await triggerWebhook({ tenantId, campaignId, email, status, timestamp: new Date().toISOString(),
          event: status === "sent" ? "email_sent" : "email_failed" }).catch(console.error);
        await new Promise(resolve => setTimeout(resolve, 70));
      }
    }
    await Campaign.updateOne({ _id: job._id }, {
      $set: { sentCount, failedCount, previewCount, updatedAt: new Date(),
        status: failedCount ? "failed" : previewCount ? "preview" : "sent",
        sentAt: sentCount ? new Date() : undefined },
      $unset: { recipients: 1 },
    });
    return true;
  } catch (error) {
    await Campaign.updateOne({ _id: job._id }, { status: "failed", sentCount, failedCount, previewCount });
    throw error;
  }
}
