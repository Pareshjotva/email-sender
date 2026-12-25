"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import { Save, TestTube, ExternalLink, Send, Plus, Trash2 } from "lucide-react";

interface Settings {
  awsSecretAccessKey: string; smtpPass: string;
  emailProvider: string; webhookUrl: string; webhookSecret: string;
  awsRegion: string; awsAccessKeyId: string; awsSesFromEmail: string;
  smtpHost: string; smtpPort: number; smtpUser: string;
  dailySendLimit: number; googleConnected?: boolean;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Partial<Settings>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    axios.get("/api/settings").then((r) => setSettings(r.data)).finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true); setMsg(null);
    try {
      await axios.put("/api/settings", settings);
      setMsg({ type: "success", text: "Settings saved successfully" });
    } catch (err) {
      setMsg({ type: "error", text: (axios.isAxiosError(err) && err.response?.data?.error) || "Failed to save" });
    } finally { setSaving(false); }
  }

  async function handleTestWebhook() {
    setTesting(true); setMsg(null);
    try {
      await axios.post("/api/webhooks/test");
      setMsg({ type: "success", text: "Test webhook sent! Check your webhook logs." });
    } catch (err) {
      setMsg({ type: "error", text: (axios.isAxiosError(err) && err.response?.data?.error) || "Test failed" });
    } finally { setTesting(false); }
  }

  const field = (label: string, key: keyof Settings, type = "text", placeholder = "") => (
    <div key={key}>
      <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
      <input
        type={type} value={String(settings[key] ?? "")} placeholder={placeholder}
        onChange={(e) => setSettings({ ...settings, [key]: type === "number" ? Number(e.target.value) : e.target.value })}
        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
      />
    </div>
  );

  if (loading) return <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-gray-400 mt-1">Configure your email and integration settings</p>
      </div>

      {msg && (
        <div className={`rounded-lg p-3 text-sm border ${msg.type === "success" ? "bg-green-500/10 border-green-500/30 text-green-400" : "bg-red-500/10 border-red-500/30 text-red-400"}`}>
          {msg.text}
        </div>
      )}

      {/* Email Provider */}
      <section className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
        <h2 className="text-white font-semibold">Email Provider</h2>
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">Provider</label>
          <select value={settings.emailProvider || "ses"} onChange={(e) => setSettings({ ...settings, emailProvider: e.target.value })}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500">
            <option value="ses">AWS SES</option>
            <option value="smtp">SMTP</option>
          </select>
        </div>
        {field("Daily Send Limit", "dailySendLimit", "number", "10000")}
      </section>

      {/* AWS SES */}
      <section className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
        <h2 className="text-white font-semibold">AWS SES Configuration</h2>
        {field("AWS Region", "awsRegion", "text", "us-east-1")}
        {field("Access Key ID", "awsAccessKeyId", "text", "AKIA...")}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">Secret Access Key</label>
          <input type="password" placeholder="Leave blank to keep existing"
            onChange={(e) => setSettings({ ...settings, awsSecretAccessKey: e.target.value })}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500" />
        </div>
        {field("SES From Email", "awsSesFromEmail", "email", "noreply@yourdomain.com")}
      </section>

      {/* SMTP */}
      <SmtpSection settings={settings} setSettings={setSettings} field={field} />

      <SenderEmailsSection />

      {/* Webhook */}
      <section className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
        <h2 className="text-white font-semibold">Webhook Configuration</h2>
        {field("Webhook URL", "webhookUrl", "url", "https://your-crm.com/webhook")}
        {field("Webhook Secret (HMAC)", "webhookSecret", "text", "your-secret-key")}
        <button onClick={handleTestWebhook} disabled={testing || !settings.webhookUrl}
          className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <TestTube className="w-4 h-4" /> {testing ? "Sending..." : "Test Webhook"}
        </button>
      </section>

      {/* Google */}
      <section className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
        <h2 className="text-white font-semibold">Google Sheets Integration</h2>
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div>
            <p className="text-gray-300 text-sm">Google Account</p>
            <p className="text-gray-500 text-xs mt-0.5">{settings.googleConnected ? "Connected ✓" : "Not connected"}</p>
          </div>
          <a href="/api/google" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <ExternalLink className="w-4 h-4" /> {settings.googleConnected ? "Reconnect" : "Connect Google"}
          </a>
        </div>
      </section>

      <button onClick={handleSave} disabled={saving}
        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-6 py-2.5 rounded-lg font-medium transition-colors">
        <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save Settings"}
      </button>
    </div>
  );
}

function SmtpSection({ settings, setSettings, field }: { settings: Partial<Settings>; setSettings: React.Dispatch<React.SetStateAction<Partial<Settings>>>; field: (label: string, key: keyof Settings, type?: string, placeholder?: string) => React.ReactNode }) {
  const [testEmail, setTestEmail] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [testing, setTesting] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleTest() {
    if (!testEmail) return;
    setTesting(true); setMsg(null);
    try {
      const payload: Record<string, string | number> = { testEmail };
      if (settings.smtpHost) payload.smtpHost = settings.smtpHost;
      if (settings.smtpPort) payload.smtpPort = Number(settings.smtpPort);
      if (settings.smtpUser) payload.smtpUser = settings.smtpUser;
      if (smtpPass) payload.smtpPass = smtpPass;
      const res = await axios.post("/api/settings/test-smtp", payload);
      setMsg({ type: "success", text: res.data.message });
    } catch (err) {
      setMsg({ type: "error", text: (axios.isAxiosError(err) && err.response?.data?.error) || "Test failed" });
    } finally { setTesting(false); }
  }

  return (
    <section className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
      <h2 className="text-white font-semibold">SMTP Configuration</h2>
      {field("SMTP Host", "smtpHost", "text", "smtp.gmail.com")}
      {field("SMTP Port", "smtpPort", "number", "587")}
      {field("SMTP User", "smtpUser", "email", "you@gmail.com")}
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-1.5">SMTP Password</label>
        <input type="password" placeholder="Leave blank to keep existing" value={smtpPass}
          onChange={(e) => { setSmtpPass(e.target.value); setSettings((s) => ({ ...s, smtpPass: e.target.value })); }}
          className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500" />
      </div>

      <div className="border-t border-gray-700 pt-4 space-y-3">
        <p className="text-sm font-medium text-gray-300">Test SMTP Connection</p>
        <div className="flex flex-col sm:flex-row gap-2 [&>button]:justify-center">
          <input type="email" placeholder="Send test email to..." value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500" />
          <button onClick={handleTest} disabled={testing || !testEmail}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap">
            <Send className="w-4 h-4" /> {testing ? "Sending..." : "Send Test"}
          </button>
        </div>
        {msg && (
          <div className={`rounded-lg p-3 text-sm border ${
            msg.type === "success" ? "bg-green-500/10 border-green-500/30 text-green-400" : "bg-red-500/10 border-red-500/30 text-red-400"
          }`}>{msg.text}</div>
        )}
      </div>
    </section>
  );
}

function SenderEmailsSection() {
  const [list, setList] = useState<{ _id: string; name: string; email: string }[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    axios.get("/api/sender-emails").then((r) => setList(r.data));
  }, []);

  async function handleAdd() {
    if (!name || !email) return;
    setAdding(true); setMsg(null);
    try {
      const res = await axios.post("/api/sender-emails", { name, email });
      setList((l) => [res.data, ...l]);
      setName(""); setEmail("");
      setMsg({ type: "success", text: "Sender email added" });
    } catch (err) {
      setMsg({ type: "error", text: (axios.isAxiosError(err) && err.response?.data?.error) || "Failed to add" });
    } finally { setAdding(false); }
  }

  async function handleDelete(id: string) {
    await axios.delete("/api/sender-emails", { data: { id } });
    setList((l) => l.filter((s) => s._id !== id));
  }

  return (
    <section className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
      <h2 className="text-white font-semibold">Sender Email Addresses</h2>
      <p className="text-gray-400 text-sm">Add multiple sender emails to use in campaigns.</p>
      <div className="flex flex-col sm:flex-row gap-2 [&>button]:justify-center">
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500" />
        <input placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value)}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500" />
        <button onClick={handleAdd} disabled={adding || !name || !email}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap">
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>
      {msg && (
        <div className={`rounded-lg p-3 text-sm border ${
          msg.type === "success" ? "bg-green-500/10 border-green-500/30 text-green-400" : "bg-red-500/10 border-red-500/30 text-red-400"
        }`}>{msg.text}</div>
      )}
      <div className="space-y-2">
        {list.map((s) => (
          <div key={s._id} className="flex items-center justify-between bg-gray-800 rounded-lg px-4 py-2.5">
            <span className="text-white text-sm">{s.name} <span className="text-gray-400">&lt;{s.email}&gt;</span></span>
            <button aria-label="Delete sender" onClick={() => handleDelete(s._id)} className="text-gray-500 hover:text-red-400 transition-colors">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        {list.length === 0 && <p className="text-gray-500 text-sm">No sender emails added yet.</p>}
      </div>
    </section>
  );
}