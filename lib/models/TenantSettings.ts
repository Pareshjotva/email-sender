import mongoose, { Schema } from "mongoose";

const TenantSettingsSchema = new Schema({
  tenantId: { type: String, required: true, unique: true },
  webhookUrl: { type: String },
  webhookSecret: { type: String },
  awsRegion: { type: String },
  awsAccessKeyId: { type: String },
  awsSecretAccessKey: { type: String },
  awsSesFromEmail: { type: String },
  smtpHost: { type: String },
  smtpPort: { type: Number },
  smtpUser: { type: String },
  smtpPass: { type: String },
  emailProvider: { type: String, enum: ["ses", "smtp"], default: "ses" },
  dailySendLimit: { type: Number, default: 10000 },
  googleAccessToken: { type: String },
  googleRefreshToken: { type: String },
  googleTokenExpiry: { type: Date },
  updatedAt: { type: Date, default: Date.now },
});

export const TenantSettings = mongoose.models.TenantSettings || mongoose.model("TenantSettings", TenantSettingsSchema);
