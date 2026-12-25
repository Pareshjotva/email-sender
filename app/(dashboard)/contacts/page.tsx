"use client";
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { Plus, Upload, Trash2, Users, Sheet } from "lucide-react";
import GoogleSheetsImport from "@/components/dashboard/GoogleSheetsImport";

interface Contact { _id: string; email: string; name?: string; customFields?: Record<string, string>; createdAt: string }

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showSheets, setShowSheets] = useState(false);
  const [form, setForm] = useState({ email: "", name: "" });
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = (p = 1) => {
    setLoading(true);
    axios.get(`/api/contacts?page=${p}&limit=50`).then((r) => {
      setContacts(r.data.contacts); setTotal(r.data.total);
      setPages(r.data.pages); setPage(p);
    }).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  async function handleAdd() {
    setSaving(true);
    try { await axios.post("/api/contacts", form); setShowAdd(false); setForm({ email: "", name: "" }); load(); }
    catch (err) { alert((axios.isAxiosError(err) && err.response?.data?.error) || "Failed"); }
    finally { setSaving(false); }
  }

  async function handleCSV(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    const fd = new FormData(); fd.append("file", file);
    try {
      const r = await axios.post("/api/contacts/import", fd);
      alert(`Imported ${r.data.imported}, skipped ${r.data.skipped}`);
      load();
    } catch (err) { alert((axios.isAxiosError(err) && err.response?.data?.error) || "Import failed"); }
    finally { setImporting(false); if (fileRef.current) fileRef.current.value = ""; }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete contact?")) return;
    await axios.delete(`/api/contacts/${id}`); load(page);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">Contacts</h1>
          <p className="text-gray-400 mt-1">{total.toLocaleString()} total contacts</p>
        </div>
        <div className="grid grid-cols-2 w-full sm:w-auto sm:flex gap-2 [&>button]:justify-center [&>button]:max-sm:px-1 [&>button:last-of-type]:col-span-2">
          <button onClick={() => setShowSheets(true)} className="flex items-center gap-2 bg-green-700 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Sheet className="w-4 h-4" /> Google Sheets
          </button>
          <button onClick={() => fileRef.current?.click()} disabled={importing} className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Upload className="w-4 h-4" /> {importing ? "Importing..." : "CSV Upload"}
          </button>
          <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Plus className="w-4 h-4" /> Add Contact
          </button>
          <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleCSV} />
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <>
            <table className="record-table w-full text-sm">
              <thead className="border-b border-gray-800">
                <tr className="text-gray-400">
                  <th className="text-left px-6 py-3 font-medium">Email</th>
                  <th className="text-left px-6 py-3 font-medium">Name</th>
                  <th className="text-left px-6 py-3 font-medium">Custom Fields</th>
                  <th className="text-left px-6 py-3 font-medium">Added</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {contacts.map((c) => (
                  <tr key={c._id} className="text-gray-300 hover:bg-gray-800/50">
                    <td data-label="Email" className="px-6 py-3 text-white font-medium">{c.email}</td>
                    <td data-label="Name" className="px-6 py-3">{c.name || "—"}</td>
                    <td data-label="Custom Fields" className="px-6 py-3 text-gray-500 text-xs">
                      {c.customFields && Object.keys(c.customFields).length > 0
                        ? Object.entries(c.customFields).map(([k, v]) => `${k}: ${v}`).join(", ")
                        : "—"}
                    </td>
                    <td data-label="Added" className="px-6 py-3 text-gray-500">{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td data-label="Actions" className="px-6 py-3">
                      <button aria-label="Delete contact" onClick={() => handleDelete(c._id)} className="p-1.5 text-gray-500 hover:text-red-400 rounded transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {contacts.length === 0 && (
                  <tr><td colSpan={5} className="px-6 py-16 text-center text-gray-500">
                    <Users className="w-10 h-10 mx-auto mb-3 text-gray-700" />
                    No contacts yet. Upload a CSV or add manually.
                  </td></tr>
                )}
              </tbody>
            </table>
            {pages > 1 && (
              <div className="flex items-center justify-between flex-wrap gap-2 px-3 sm:px-6 py-4 border-t border-gray-800">
                <span className="text-gray-400 text-sm">Page {page} of {pages}</span>
                <div className="flex gap-2">
                  <button disabled={page === 1} onClick={() => load(page - 1)} className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-white rounded text-sm transition-colors">Prev</button>
                  <button disabled={page === pages} onClick={() => load(page + 1)} className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-40 text-white rounded text-sm transition-colors">Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {showAdd && (
        <div role="dialog" aria-modal="true" className="modal-layer fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-white font-semibold text-lg">Add Contact</h2>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Email *</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500" placeholder="user@example.com" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500" placeholder="John Doe" />
            </div>
            <div className="flex gap-3 justify-end pt-2">
              <button onClick={() => setShowAdd(false)} className="px-4 py-2 text-gray-400 border border-gray-700 rounded-lg text-sm hover:text-white transition-colors">Cancel</button>
              <button onClick={handleAdd} disabled={saving || !form.email} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors">
                {saving ? "Adding..." : "Add Contact"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showSheets && <GoogleSheetsImport onClose={() => setShowSheets(false)} onImported={() => { setShowSheets(false); load(); }} />}
    </div>
  );
}
