import mongoose, { Schema } from "mongoose";

const WebhookLogSchema = new Schema({
  tenantId: { type: String, required: true, index: true },
  event: { type: String, required: true },
  payload: { type: Schema.Types.Mixed },
  url: { type: String, required: true },
  status: { type: String, enum: ["success", "failed", "pending"], default: "pending" },
  statusCode: { type: Number },
  response: { type: String },
  retryCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

export const WebhookLog = mongoose.models.WebhookLog || mongoose.model("WebhookLog", WebhookLogSchema);
