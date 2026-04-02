import mongoose, { Schema } from "mongoose";

const ContactSchema = new Schema({
  tenantId: { type: String, required: true, index: true },
  email: { type: String, required: true },
  name: { type: String },
  customFields: { type: Map, of: String, default: {} },
  createdAt: { type: Date, default: Date.now },
});

ContactSchema.index({ tenantId: 1, email: 1 }, { unique: true });

export const Contact = mongoose.models.Contact || mongoose.model("Contact", ContactSchema);
