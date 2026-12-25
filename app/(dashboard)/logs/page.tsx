"use client";
import { useEffect, useState } from "react";
import axios from "axios";

type Tab = "email" | "webhook";

interface EmailLog { _id: string; email: string; campaignId: string; status: string; error?: string; provider: string; retryCount: number; sentAt?: string; createdAt: string }
interface WebhookLog { _id: string; event: string; url: string; status: string; statusCode?: number; response?: string; retryCount: number; createdAt: string }

const STATUS_COLORS: Record<string, string> = {
  sent: "text-green-400", failed: "text-red-400", pending: "text-yellow-400",
  success: "text-green-400", opened: "text-blue-400", clicked: "text-purple-400",
};

export default function LogsPage() {
  const [tab, setTab] = useState<Tab>("email");
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [webhookLogs, setWebhookLogs] = useState<WebhookLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    const url = tab === "email" ? `/api/logs/email?page=${page}` : `/api/logs/webhook?page=${page}`;
    axios.get(url, { signal: controller.signal }).then((r) => {
      if (tab === "email") setEmailLogs(r.data.logs);
      else setWebhookLogs(r.data.logs);
      setPages(r.data.pages);
    }).catch(error => { if (!axios.isCancel(error)) console.error(error); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [tab, page]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Logs</h1>
        <p className="text-gray-400 mt-1">Email delivery and webhook logs</p>
      </div>

      <div className="flex gap-1 bg-gray-900 border border-gray-800 rounded-xl p-1 w-fit">
        {(["email", "webhook"] as Tab[]).map((t) => (
          <button key={t} onClick={() => { if (tab !== t || page !== 1) setLoading(true); setTab(t); setPage(1); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${tab === t ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white"}`}>
            {t} Logs
          </button>
        ))}
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>
        ) : tab === "email" ? (
          <table className="record-table w-full text-sm">
            <thead className="border-b border-gray-800">
              <tr className="text-gray-400">
                <th className="text-left px-6 py-3 font-medium">Email</th>
                <th className="text-left px-6 py-3 font-medium">Campaign</th>
                <th className="text-left px-6 py-3 font-medium">Status</th>
                <th className="text-left px-6 py-3 font-medium">Provider</th>
                <th className="text-left px-6 py-3 font-medium">Retries</th>
                <th className="text-left px-6 py-3 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {emailLogs.map((l) => (
                <tr key={l._id} className="text-gray-300 hover:bg-gray-800/50">
                  <td data-label="Email" className="px-6 py-3 text-white">{l.email}</td>
                  <td data-label="Campaign" className="px-6 py-3 text-gray-500 font-mono text-xs">{l.campaignId.slice(-8)}</td>
                  <td data-label="Status" className="px-6 py-3"><span className={`font-medium ${STATUS_COLORS[l.status] || "text-gray-400"}`}>{l.status}</span></td>
                  <td data-label="Provider" className="px-6 py-3 uppercase text-xs text-gray-500">{l.provider}</td>
                  <td data-label="Retries" className="px-6 py-3 text-gray-500">{l.retryCount}</td>
                  <td data-label="Time" className="px-6 py-3 text-gray-500 text-xs">{new Date(l.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {emailLogs.length === 0 && <tr><td colSpan={6} className="px-6 py-16 text-center text-gray-500">No email logs yet</td></tr>}
            </tbody>
          </table>
        ) : (
          <table className="record-table w-full text-sm">
            <thead className="border-b border-gray-800">
              <tr className="text-gray-400">
                <th className="text-left px-6 py-3 font-medium">Event</th>
                <th className="text-left px-6 py-3 font-medium">URL</th>
                <th className="text-left px-6 py-3 font-medium">Status</th>
                <th className="text-left px-6 py-3 font-medium">Code</th>
                <th className="text-left px-6 py-3 font-medium">Retries</th>
                <th className="text-left px-6 py-3 font-medium">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {webhookLogs.map((l) => (
                <tr key={l._id} className="text-gray-300 hover:bg-gray-800/50">
                  <td data-label="Event" className="px-6 py-3 font-mono text-xs text-indigo-400">{l.event}</td>
                  <td data-label="URL" className="px-6 py-3 text-gray-500 text-xs truncate max-w-[200px]">{l.url}</td>
                  <td data-label="Status" className="px-6 py-3"><span className={`font-medium ${STATUS_COLORS[l.status] || "text-gray-400"}`}>{l.status}</span></td>
                  <td data-label="Code" className="px-6 py-3 text-gray-500">{l.statusCode || "—"}</td>
                  <td data-label="Retries" className="px-6 py-3 text-gray-500">{l.retryCount}</td>
                  <td data-label="Time" className="px-6 py-3 text-gray-500 text-xs">{new Date(l.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {webhookLogs.length === 0 && <tr><td colSpan={6} className="px-6 py-16 text-center text-gray-500">No webhook logs yet</td></tr>}
            </tbody>
          </table>
        )}

        {pages > 1 && (
          <div className="flex items-center justify-between flex-wrap gap-2 px-3 sm:px-6 py-4 border-t border-gray-800">
            <span className="text-gray-400 text-sm">Page {page} of {pages}</span>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-white rounded text-sm transition-colors">Prev</button>
              <button disabled={page === pages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-white rounded text-sm transition-colors">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
