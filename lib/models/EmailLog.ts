import mongoose, { Schema } from "mongoose";

const EmailLogSchema = new Schema({
  tenantId: { type: String, required: true, index: true },
  campaignId: { type: String, required: true, index: true },
  email: { type: String, required: true },
  status: { type: String, enum: ["preview", "sent", "failed", "pending", "opened", "clicked"], default: "pending" },
  error: { type: String },
  provider: { type: String, enum: ["preview", "ses", "smtp"], default: "ses" },
  retryCount: { type: Number, default: 0 },
  sentAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

export const EmailLog = mongoose.models.EmailLog || mongoose.model("EmailLog", EmailLogSchema);
