"use client";
import { useEffect, useState } from "react";
import axios from "axios";

interface SheetFile { id: string; name: string }

export default function GoogleSheetsImport({ onClose, onImported }: { onClose: () => void; onImported: () => void }) {
  const [files, setFiles] = useState<SheetFile[]>([]);
  const [selectedFile, setSelectedFile] = useState("");
  const [range, setRange] = useState("Sheet1");
  const [rows, setRows] = useState<string[][]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<{ email: string; name: string }>({ email: "", name: "" });
  const [step, setStep] = useState<"select" | "preview" | "map">("select");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    axios.get("/api/google/sheets").then((r) => setFiles(r.data.files || [])).catch((e) => setError((axios.isAxiosError(e) && e.response?.data?.error) || "Google not connected")).finally(() => setLoading(false));
  }, []);

  async function fetchSheet() {
    if (!selectedFile) return;
    setLoading(true); setError("");
    try {
      const r = await axios.get(`/api/google/sheets?spreadsheetId=${selectedFile}&range=${range}`);
      const data: string[][] = r.data.rows;
      if (!data?.length) { setError("Sheet is empty"); return; }
      setHeaders(data[0]); setRows(data.slice(1, 6));
      setMapping({ email: data[0].find((h) => h.toLowerCase().includes("email")) || "", name: data[0].find((h) => h.toLowerCase().includes("name")) || "" });
      setStep("preview");
    } catch (e) { setError((axios.isAxiosError(e) && e.response?.data?.error) || "Failed to fetch sheet"); }
    finally { setLoading(false); }
  }

  async function handleImport() {
    if (!mapping.email) { setError("Email column is required"); return; }
    setLoading(true); setError("");
    try {
      const r = await axios.get(`/api/google/sheets?spreadsheetId=${selectedFile}&range=${range}`);
      const allRows: string[][] = r.data.rows;
      const hdrs = allRows[0];
      const emailIdx = hdrs.indexOf(mapping.email);
      const nameIdx = hdrs.indexOf(mapping.name);

      const contacts = allRows.slice(1).map((row) => ({
        email: row[emailIdx], name: nameIdx >= 0 ? row[nameIdx] : undefined,
        customFields: Object.fromEntries(hdrs.filter((_, i) => i !== emailIdx && i !== nameIdx).map((h, i) => [h, row[i] || ""])),
      })).filter((c) => c.email);

      let imported = 0;
      for (const c of contacts) {
        try { await axios.post("/api/contacts", c); imported++; } catch {}
      }
      alert(`Imported ${imported} contacts`);
      onImported();
    } catch (e) { setError((axios.isAxiosError(e) && e.response?.data?.error) || "Import failed"); }
    finally { setLoading(false); }
  }

  return (
    <div role="dialog" aria-modal="true" className="modal-layer fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-2xl">
        <div className="p-6 border-b border-gray-800">
          <h2 className="text-white font-semibold text-lg">Import from Google Sheets</h2>
        </div>
        <div className="p-6 space-y-4">
          {error && <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-3 text-sm">{error}</div>}

          {loading && <div className="flex justify-center py-8"><div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>}

          {!loading && step === "select" && (
            <>
              {files.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-400 mb-4">Google account not connected</p>
                  <a href="/api/google" className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium">Connect Google</a>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Select Spreadsheet</label>
                    <select value={selectedFile} onChange={(e) => setSelectedFile(e.target.value)}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500">
                      <option value="">Choose a spreadsheet...</option>
                      {files.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1.5">Sheet / Range</label>
                    <input value={range} onChange={(e) => setRange(e.target.value)}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500" placeholder="Sheet1" />
                  </div>
                  <button onClick={fetchSheet} disabled={!selectedFile} className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white py-2.5 rounded-lg text-sm font-medium transition-colors">
                    Preview Sheet
                  </button>
                </>
              )}
            </>
          )}

          {!loading && step === "preview" && (
            <>
              <div className="overflow-x-auto rounded-lg border border-gray-700">
                <table className="w-full text-xs">
                  <thead className="bg-gray-800">
                    <tr>{headers.map((h) => <th key={h} className="px-3 py-2 text-left text-gray-300 font-medium">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {rows.map((row, i) => (
                      <tr key={i}>{row.map((cell, j) => <td key={j} className="px-3 py-2 text-gray-400">{cell}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Email Column *</label>
                  <select value={mapping.email} onChange={(e) => setMapping({ ...mapping, email: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500">
                    <option value="">Select column</option>
                    {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1.5">Name Column</label>
                  <select value={mapping.name} onChange={(e) => setMapping({ ...mapping, name: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500">
                    <option value="">None</option>
                    {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
              </div>
              <button onClick={handleImport} disabled={!mapping.email} className="w-full bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white py-2.5 rounded-lg text-sm font-medium transition-colors">
                Import Contacts
              </button>
            </>
          )}
        </div>
        <div className="p-6 border-t border-gray-800 flex justify-end">
          <button onClick={onClose} className="px-4 py-2 text-gray-400 border border-gray-700 rounded-lg text-sm hover:text-white transition-colors">Close</button>
        </div>
      </div>
    </div>
  );
}
