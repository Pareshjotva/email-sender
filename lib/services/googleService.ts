import { google } from "googleapis";
import { TenantSettings } from "@/lib/models/TenantSettings";
import { decrypt, encrypt } from "@/lib/encryption";

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

export function getAuthUrl() {
  return oauth2Client.generateAuthUrl({
    access_type: "offline",
    scope: ["https://www.googleapis.com/auth/spreadsheets.readonly", "https://www.googleapis.com/auth/drive.readonly"],
    prompt: "consent",
  });
}

export async function exchangeCode(code: string) {
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
}

export async function getAuthedClient(tenantId: string) {
  const settings = await TenantSettings.findOne({ tenantId });
  if (!settings?.googleAccessToken) throw new Error("Google not connected");

  const client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, process.env.GOOGLE_REDIRECT_URI);
  client.setCredentials({
    access_token: decrypt(settings.googleAccessToken),
    refresh_token: settings.googleRefreshToken ? decrypt(settings.googleRefreshToken) : undefined,
    expiry_date: settings.googleTokenExpiry?.getTime(),
  });

  client.on("tokens", async (tokens) => {
    if (tokens.access_token) {
      await TenantSettings.findOneAndUpdate({ tenantId }, {
        googleAccessToken: encrypt(tokens.access_token),
        googleTokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined,
      });
    }
  });

  return client;
}

export async function listSpreadsheets(tenantId: string) {
  const auth = await getAuthedClient(tenantId);
  const drive = google.drive({ version: "v3", auth });
  const res = await drive.files.list({ q: "mimeType='application/vnd.google-apps.spreadsheet'", fields: "files(id,name)" });
  return res.data.files || [];
}

export async function getSheetData(tenantId: string, spreadsheetId: string, range = "Sheet1") {
  const auth = await getAuthedClient(tenantId);
  const sheets = google.sheets({ version: "v4", auth });
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range });
  return res.data.values || [];
}
