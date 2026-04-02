import mongoose, { Schema } from "mongoose";

const CampaignSchema = new Schema({
  tenantId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  subject: { type: String, required: true },
  body: { type: String, required: true },
  senderName: { type: String, required: true },
  senderEmail: { type: String, required: true },
  status: { type: String, enum: ["draft", "scheduled", "sending", "sent", "failed"], default: "draft" },
  scheduledAt: { type: Date },
  sentAt: { type: Date },
  totalContacts: { type: Number, default: 0 },
  sentCount: { type: Number, default: 0 },
  failedCount: { type: Number, default: 0 },
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export const Campaign = mongoose.models.Campaign || mongoose.model("Campaign", CampaignSchema);
