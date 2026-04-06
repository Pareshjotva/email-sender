import mongoose, { Schema } from "mongoose";

const SenderEmailSchema = new Schema({
  tenantId: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

SenderEmailSchema.index({ tenantId: 1 });

export const SenderEmail = mongoose.models.SenderEmail || mongoose.model("SenderEmail", SenderEmailSchema);
