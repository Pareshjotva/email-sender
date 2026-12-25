import mongoose, { Schema } from "mongoose";

const CampaignSchema = new Schema({
  tenantId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  subject: { type: String, required: true },
  body: { type: String, required: true },
  senderName: { type: String, required: true },
  senderEmail: { type: String, required: true },
  status: { type: String, enum: ["queued", "preview", "draft", "scheduled", "sending", "sent", "failed"], default: "draft" },
  recipients: { type: [{ _id: false, email: String, name: String }], select: false, default: undefined },
  previewCount: { type: Number, default: 0 },
  scheduledAt: { type: Date },
  sentAt: { type: Date },
  totalContacts: { type: Number, default: 0 },
  sentCount: { type: Number, default: 0 },
  failedCount: { type: Number, default: 0 },
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

CampaignSchema.index({ status: 1, scheduledAt: 1 });

export const Campaign = mongoose.models.Campaign || mongoose.model("Campaign", CampaignSchema);
