"use client";
import { useEffect, useState } from "react";
import axios from "axios";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Send, XCircle, Clock, MousePointerClick, Eye } from "lucide-react";

interface Stats { sent: number; failed: number; pending: number; opened: number; clicked: number }
interface Campaign { _id: string; name: string; sentCount: number; failedCount: number; totalContacts: number; status: string; createdAt: string }

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: typeof Send; color: string }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 sm:p-6">
      <div className="flex items-center justify-between gap-1 mb-3">
        <span className="text-gray-400 text-sm">{label}</span>
        <div className={`size-7 sm:size-9 shrink-0 rounded-lg flex items-center justify-center ${color}`}>
          <Icon className="w-4 h-4 text-white" />
        </div>
      </div>
      <p className="text-2xl sm:text-3xl font-bold text-white">{value.toLocaleString()}</p>
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  sent: "bg-green-500/20 text-green-400",
  failed: "bg-red-500/20 text-red-400",
  sending: "bg-blue-500/20 text-blue-400",
  scheduled: "bg-yellow-500/20 text-yellow-400",
  draft: "bg-gray-500/20 text-gray-400",
};

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({ sent: 0, failed: 0, pending: 0, opened: 0, clicked: 0 });
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get("/api/analytics").then((r) => {
      setStats(r.data.stats);
      setCampaigns(r.data.recentCampaigns);
    }).finally(() => setLoading(false));
  }, []);

  const chartData = campaigns.map((c) => ({ name: c.name.slice(0, 12), sent: c.sentCount, failed: c.failedCount }));

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-gray-400 mt-1">Overview of your email campaigns</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 [&>div:first-child]:max-md:col-span-2">
        <StatCard label="Emails Sent" value={stats.sent} icon={Send} color="bg-green-600" />
        <StatCard label="Failed" value={stats.failed} icon={XCircle} color="bg-red-600" />
        <StatCard label="Pending" value={stats.pending} icon={Clock} color="bg-yellow-600" />
        <StatCard label="Opened" value={stats.opened} icon={Eye} color="bg-blue-600" />
        <StatCard label="Clicked" value={stats.clicked} icon={MousePointerClick} color="bg-purple-600" />
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 sm:p-6">
        <h2 className="text-white font-semibold mb-6">Campaign Performance</h2>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="name" stroke="#6b7280" tick={{ fontSize: 12 }} />
              <YAxis width={32} stroke="#6b7280" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: "8px", color: "#fff" }} />
              <Bar dataKey="sent" fill="#4f46e5" radius={[4, 4, 0, 0]} name="Sent" />
              <Bar dataKey="failed" fill="#ef4444" radius={[4, 4, 0, 0]} name="Failed" />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-500">No campaign data yet</div>
        )}
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 sm:p-6">
        <h2 className="text-white font-semibold mb-4">Recent Campaigns</h2>
        <div className="overflow-x-auto">
          <table className="record-table w-full text-sm">
            <thead>
              <tr className="text-gray-400 border-b border-gray-800">
                <th className="text-left pb-3 font-medium">Name</th>
                <th className="text-left pb-3 font-medium">Status</th>
                <th className="text-right pb-3 font-medium">Sent</th>
                <th className="text-right pb-3 font-medium">Failed</th>
                <th className="text-right pb-3 font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {campaigns.map((c) => (
                <tr key={c._id} className="text-gray-300">
                  <td data-label="Name" className="py-3 font-medium text-white">{c.name}</td>
                  <td data-label="Status" className="py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[c.status] || "bg-gray-500/20 text-gray-400"}`}>
                      {c.status}
                    </span>
                  </td>
                  <td data-label="Sent" className="py-3 text-right text-green-400">{c.sentCount}</td>
                  <td data-label="Failed" className="py-3 text-right text-red-400">{c.failedCount}</td>
                  <td data-label="Total" className="py-3 text-right">{c.totalContacts}</td>
                </tr>
              ))}
              {campaigns.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-gray-500">No campaigns yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
