import mongoose, { Schema } from "mongoose";

const UserSchema = new Schema({
  tenantId: { type: String, required: true, index: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["super_admin", "tenant_admin", "user"], default: "user" },
  createdAt: { type: Date, default: Date.now },
});

UserSchema.index({ tenantId: 1, role: 1 }, {
  unique: true, partialFilterExpression: { role: "tenant_admin" },
});

export const User = mongoose.models.User || mongoose.model("User", UserSchema);
