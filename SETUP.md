# EmailSaaS — Setup Guide

## Prerequisites
- Node.js 22+
- MongoDB Atlas account (or local MongoDB)
- Optional AWS account for SES
- Optional Google Cloud Console project (for Sheets integration)

---

## 1. Installation

```bash
cd email-sender
npm ci
cp .env.example .env
```

---

## 2. Environment Variables

Copy the example only on first install. Generate a different secret for each blank key using this command. Keep the encryption key stable across restarts and back it up securely.

    node -p "require('node:crypto').randomBytes(32).toString('hex')"

Local preview requires MongoDB running on port 27017. Run these commands after configuring .env.

    npm run build
    npm run worker:build
    npm run local

Open http://localhost:3000/register and choose an unused company ID. Add a contact and queue a campaign. Preview messages are stored in .mail-preview as .eml files. Run npm run smoke in another terminal to verify the local installation with a temporary account. The test removes its MongoDB records and leaves preview files for inspection.

Campaigns use a MongoDB recipient snapshot. Queued and scheduled campaigns survive a restart. If the worker stops mid-send, review the logs before manually recovering a sending campaign to avoid duplicate delivery. Keep preview and live databases separate. A live worker can deliver pending jobs in its database.



| Variable | Description |
|---|---|
| `AUTH_SECRET` | Random 32+ char string (`openssl rand -base64 32`) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| MAIL_MODE | preview saves files locally. Set live only after configuring SMTP or SES and reviewing pending jobs. |
| `AWS_REGION` | e.g. `us-east-1` |
| `AWS_ACCESS_KEY_ID` | IAM user with SES permissions |
| `AWS_SECRET_ACCESS_KEY` | IAM secret |
| `GOOGLE_CLIENT_ID` | From Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | From Google Cloud Console |
| `ENCRYPTION_KEY` | Random secret for AES encryption |
| `WEBHOOK_SECRET` | Any secret string for HMAC signing |

---

## 3. Run the App

```bash
# Development
npm run dev

# Production build
npm run build
npm run start
```

App runs at: http://localhost:3000

---

## 4. Worker Setup

The email worker is a separate Node.js process.

```bash
# Development (with ts-node)
npm run worker

# Production
npm run worker:build
npm run worker:start
```

**Important:** The worker must be running for emails to be sent. On production, run it as a separate service (PM2, Docker, etc.):

```bash
# Using PM2
npm install -g pm2
pm2 start "npm run worker:start" --name emailsaas-worker
pm2 save
```

---

## 5. AWS SES Setup

1. Go to AWS Console → SES → Verified Identities
2. Verify your sending domain or email address
3. If in sandbox mode, also verify recipient emails
4. Create IAM user with `AmazonSESFullAccess` policy
5. Generate access keys and add to `.env` or Settings page

**Request production access** to send to unverified emails:
- SES Console → Account Dashboard → Request Production Access

---

## 6. Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project
3. Enable APIs:
   - Google Sheets API
   - Google Drive API
4. Go to Credentials → Create OAuth 2.0 Client ID
   - Application type: Web application
   - Authorized redirect URIs: `http://localhost:3000/api/google/callback`
   - For production: `https://yourdomain.com/api/google/callback`
5. Copy Client ID and Secret to `.env`

---

## 7. Webhook Testing Guide

### Setup
1. Go to Settings → Webhook Configuration
2. Enter your webhook URL (use [webhook.site](https://webhook.site) for testing)
3. Enter a webhook secret
4. Click "Test Webhook"

### Verifying HMAC Signature

```javascript
const crypto = require('crypto');

function verifyWebhook(body, signature, secret) {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(body))
    .digest('hex');
  return signature === `sha256=${expected}`;
}

// In your webhook handler:
app.post('/webhook', (req, res) => {
  const sig = req.headers['x-webhook-signature'];
  if (!verifyWebhook(req.body, sig, 'your-secret')) {
    return res.status(401).send('Invalid signature');
  }
  console.log('Event:', req.body.event);
  res.sendStatus(200);
});
```

### Webhook Payload
```json
{
  "event": "email_sent",
  "email": "user@example.com",
  "campaignId": "abc123",
  "status": "sent",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "tenantId": "acme"
}
```

### Events
- `email_sent` — Email delivered successfully
- `email_failed` — Email delivery failed

---

## 8. CSV Import Format

Your CSV must have an `email` column. `name` is optional. Any other columns become custom fields.

```csv
email,name,company,plan
john@example.com,John Doe,Acme,pro
jane@example.com,Jane Smith,Corp,free
```

---

## 9. Deployment

### Next.js → Vercel
```bash
npm install -g vercel
vercel --prod
```
Add all environment variables in Vercel dashboard.

### Worker → Railway / Render / EC2
The worker is a standalone Node.js process. Deploy separately and set the same environment variables.

### MongoDB → Atlas
1. Create cluster at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Allow only the required application and worker IPs
3. Copy connection string to `MONGODB_URI`

---

## 10. Multi-Tenant Usage

Each company registers with a unique `tenantId`. All data (campaigns, contacts, logs) is isolated by `tenantId`. Users from different tenants cannot access each other's data.

**Roles:**
- `super_admin` — Full platform access
- `tenant_admin` — Full access within their tenant
- `user` — Limited access within their tenant

---

## 11. Email Personalization

Use `{{name}}` in your email body to personalize:

```html
<h1>Hello {{name}},</h1>
<p>We have a special offer for you!</p>
```

The worker replaces `{{name}}` with the contact's name automatically.
