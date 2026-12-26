"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import { Plus, Pencil, Trash2, Send, Calendar } from "lucide-react";
import dynamic from "next/dynamic";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });
import "react-quill-new/dist/quill.snow.css";

interface Campaign {
  _id: string; body: string; previewCount?: number; name: string; subject: string; senderName: string;
  senderEmail: string; status: string; totalContacts: number;
  sentCount: number; failedCount: number; createdAt: string; scheduledAt?: string;
}

const STATUS_COLORS: Record<string, string> = {
  sent: "bg-green-500/20 text-green-400", failed: "bg-red-500/20 text-red-400",
  queued: "bg-blue-500/20 text-blue-400", preview: "bg-purple-500/20 text-purple-400",
  sending: "bg-blue-500/20 text-blue-400", scheduled: "bg-yellow-500/20 text-yellow-400",
  draft: "bg-gray-500/20 text-gray-400",
};

interface SenderEmail { _id: string; name: string; email: string; }
interface EmailTemplate { _id: string; name: string; subject: string; body: string; }

const EMPTY = { name: "", subject: "", body: "", senderName: "", senderEmail: "", scheduledAt: "" };

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [senderEmails, setSenderEmails] = useState<SenderEmail[]>([]);
  const [htmlMode, setHtmlMode] = useState(false);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");

  useEffect(() => {
    axios.get("/api/sender-emails").then((r) => setSenderEmails(r.data));
    axios.get("/api/templates").then((r) => setTemplates(r.data));
  }, []);

  const load = () => axios.get("/api/campaigns").then((r) => setCampaigns(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!campaigns.some(c => ["queued", "sending", "scheduled"].includes(c.status))) return;
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [campaigns]);

  function openCreate() {
    setForm(EMPTY); setEditId(null); setError(""); setHtmlMode(false); setSelectedTemplate(""); setShowModal(true);
  }
  function openEdit(c: Campaign) {
    setForm({ name: c.name, subject: c.subject, body: c.body, senderName: c.senderName, senderEmail: c.senderEmail, scheduledAt: c.scheduledAt || "" });
    setEditId(c._id); setError(""); setHtmlMode(false); setSelectedTemplate(""); setShowModal(true);
  }

  async function handleSave() {
    setSaving(true); setError("");
    try {
      const payload = { ...form, scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : undefined };
      if (editId) await axios.patch(`/api/campaigns/${editId}`, payload);
      else await axios.post("/api/campaigns", payload);
      setShowModal(false); load();
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.error) || "Failed to save");
    } finally { setSaving(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this campaign?")) return;
    await axios.delete(`/api/campaigns/${id}`);
    load();
  }

  async function handleSaveTemplate() {
    if (!form.body.trim()) {
      setError("Add email body before saving a template");
      return;
    }
    if (!form.subject.trim()) {
      setError("Add a subject before saving a template");
      return;
    }
    const name = window.prompt("Template name");
    if (!name?.trim()) return;
    try {
      const { data } = await axios.post("/api/templates", {
        name: name.trim(),
        subject: form.subject,
        body: form.body,
      });
      setTemplates((current) => [data, ...current.filter((template) => template._id !== data._id)]);
      setSelectedTemplate(data._id);
      setError("");
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.error) || "Failed to save template");
    }
  }

  async function handleDeleteTemplate() {
    if (!selectedTemplate || !window.confirm("Delete this template?")) return;
    try {
      await axios.delete(`/api/templates/${selectedTemplate}`);
      setTemplates((current) => current.filter((template) => template._id !== selectedTemplate));
      setSelectedTemplate("");
    } catch (err) {
      setError((axios.isAxiosError(err) && err.response?.data?.error) || "Failed to delete template");
    }
  }

  function applyTemplate(id: string) {
    setSelectedTemplate(id);
    const template = templates.find((item) => item._id === id);
    if (template) setForm((current) => ({ ...current, subject: template.subject, body: template.body }));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Campaigns</h1>
          <p className="text-gray-400 mt-1">Manage your email campaigns</p>
        </div>
        <button onClick={openCreate} className="flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="grid gap-4">
          {campaigns.map((c) => (
            <div key={c._id} className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="text-white font-semibold sm:truncate">{c.name}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[c.status]}`}>{c.status}</span>
                  </div>
                  <p className="text-gray-400 text-sm">{c.subject}</p>
                  <p className="text-gray-500 text-xs mt-1">From: {c.senderName} &lt;{c.senderEmail}&gt;</p>
                  <div className="flex flex-wrap gap-3 mt-3 text-xs text-gray-400">
                    <span className="text-green-400">✓ {c.sentCount} sent</span>
                    <span className="text-red-400">✗ {c.failedCount} failed</span>
                    {!!c.previewCount && <span>{c.previewCount} previews</span>}
                    <span>{c.totalContacts} total</span>
                    {c.scheduledAt && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{new Date(c.scheduledAt).toLocaleString()}</span>}
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-1 ml-2">
                  {c.status === "draft" && (
                    <button aria-label="Edit campaign" onClick={() => openEdit(c)} className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors">
                      <Pencil className="w-4 h-4" />
                    </button>
                  )}
                  <button aria-label="Delete campaign" disabled={c.status === "sending"} onClick={() => handleDelete(c._id)} className="p-2 text-gray-400 hover:text-red-400 hover:bg-gray-800 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {campaigns.length === 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-16 text-center">
              <Send className="w-12 h-12 text-gray-700 mx-auto mb-4" />
              <p className="text-gray-400">No campaigns yet. Create your first one!</p>
            </div>
          )}
        </div>
      )}

      {showModal && (
        <div role="dialog" aria-modal="true" className="modal-layer fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-800">
              <h2 className="text-white font-semibold text-lg">{editId ? "Edit Campaign" : "New Campaign"}</h2>
            </div>
            <div className="p-6 space-y-4">
              {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-3 text-sm">{error}</div>}
              {[
                { label: "Campaign Name", key: "name", placeholder: "Summer Sale 2024" },
                { label: "Subject Line", key: "subject", placeholder: "Don't miss our biggest sale!" },
              ].map(({ label, key, placeholder }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>
                  <input
                    value={form[key as keyof typeof form]} placeholder={placeholder}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">From (Sender)</label>
                {senderEmails.length > 0 ? (
                  <select
                    value={`${form.senderName}||${form.senderEmail}`}
                    onChange={(e) => {
                      const [name, email] = e.target.value.split("||");
                      setForm({ ...form, senderName: name, senderEmail: email });
                    }}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="||">-- Select sender --</option>
                    {senderEmails.map((s) => (
                      <option key={s._id} value={`${s.name}||${s.email}`}>{s.name} &lt;{s.email}&gt;</option>
                    ))}
                  </select>
                ) : (
                  <div className="space-y-2">
                    <input value={form.senderName} placeholder="Sender Name"
                      onChange={(e) => setForm({ ...form, senderName: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500" />
                    <input value={form.senderEmail} placeholder="Sender Email"
                      onChange={(e) => setForm({ ...form, senderEmail: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500" />
                    <p className="text-xs text-gray-500">Add sender emails in <a href="/settings" className="text-indigo-400 underline">Settings</a> for a dropdown.</p>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Schedule (optional)</label>
                <input
                  type="datetime-local" value={form.scheduledAt}
                  onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="rounded-lg border border-gray-700 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <label className="text-sm font-medium text-gray-300">Email Templates</label>
                  <button type="button" onClick={handleSaveTemplate}
                    className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
                    Save as Template
                  </button>
                </div>
                <div className="flex gap-2">
                  <select value={selectedTemplate} onChange={(e) => applyTemplate(e.target.value)}
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm">
                    <option value="">-- Select template --</option>
                    {templates.map((template) => <option key={template._id} value={template._id}>{template.name}</option>)}
                  </select>
                  <button type="button" onClick={handleDeleteTemplate} disabled={!selectedTemplate}
                    className="px-3 py-2 text-red-400 hover:text-red-300 disabled:opacity-40 text-sm">
                    Delete
                  </button>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between gap-3 mb-1.5">
                  <label className="block text-sm font-medium text-gray-300">Email Body</label>
                  <button type="button" onClick={() => setHtmlMode((enabled) => !enabled)}
                    className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors">
                    {htmlMode ? "Rich Text" : "HTML Source"}
                  </button>
                </div>
                <div className="rounded-lg overflow-hidden border border-gray-700">
                  {htmlMode ? (
                    <textarea value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })}
                      placeholder="<p>Your HTML email...</p>"
                      className="w-full min-h-52 bg-gray-950 text-green-300 font-mono text-sm p-4 focus:outline-none resize-y" />
                  ) : (
                    <ReactQuill
                      theme="snow" value={form.body}
                      onChange={(v) => setForm({ ...form, body: v })}
                      className="bg-white text-gray-900"
                      style={{ minHeight: "200px" }}
                    />
                  )}
                </div>
                {htmlMode && <p className="text-xs text-gray-500 mt-1.5">Paste complete HTML. Use {"{{name}}"} for the recipient name.</p>}
              </div>
            </div>
            <div className="p-6 border-t border-gray-800 flex flex-wrap gap-2 justify-end">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-gray-400 hover:text-white border border-gray-700 rounded-lg text-sm transition-colors">
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors">
                {saving ? "Saving..." : editId ? "Save Changes" : form.scheduledAt ? "Schedule" : "Queue campaign"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
