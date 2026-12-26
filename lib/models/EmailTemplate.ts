import mongoose, { Schema } from "mongoose";

const EmailTemplateSchema = new Schema({
  tenantId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  subject: { type: String, required: true },
  body: { type: String, required: true },
  createdBy: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

EmailTemplateSchema.index({ tenantId: 1, name: 1 }, { unique: true });

export const EmailTemplate = mongoose.models.EmailTemplate || mongoose.model("EmailTemplate", EmailTemplateSchema);
