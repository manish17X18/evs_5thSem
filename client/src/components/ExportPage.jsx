import React, { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';

const API_BASE = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

export default function ExportPage() {
  const [dataset, setDataset] = useState('telemetry');
  const [format, setFormat] = useState('csv');
  const [nodeId, setNodeId] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [params, setParams] = useState([
    'pm25',
    'pm10',
    'gas_ppm',
    'noise_db',
    'energy_kwh',
    'waste_fill_pct',
  ]);
  const [statusMsg, setStatusMsg] = useState('');

  const toggleParam = (k) => {
    setParams((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));
  };

  const handleDownload = async () => {
    setStatusMsg('Preparing export...');
    const qs = new URLSearchParams({ dataset, format, nodeId });
    if (fromDate) qs.set('from', new Date(fromDate).toISOString());
    if (toDate) qs.set('to', new Date(toDate).toISOString());
    if (dataset === 'telemetry' && params.length > 0) {
      qs.set('params', params.join(','));
    }

    try {
      const res = await fetch(`${API_BASE}/api/export?${qs.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${dataset}-${nodeId}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMsg(`Downloaded ${dataset}-${nodeId}.${format}`);
    } catch (err) {
      setStatusMsg(`Export failed: ${err.message}`);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
        <FileSpreadsheet className="h-5 w-5 text-[#1B4332]" />
        <div>
          <h2 className="text-base font-semibold text-slate-900">Advanced Data Export</h2>
          <p className="text-xs text-slate-500">
            Export backend telemetry, alerts, incidents, or analytics in CSV or JSON format
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
        <div>
          <label className="mb-1 block font-semibold text-slate-700">Dataset</label>
          <select
            value={dataset}
            onChange={(e) => setDataset(e.target.value)}
            className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3"
          >
            <option value="telemetry">Telemetry Readings</option>
            <option value="alerts">Alerts (Active &amp; Resolved)</option>
            <option value="incidents">Environmental Incidents</option>
            <option value="analytics">Analytics Summary</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block font-semibold text-slate-700">Format</label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3"
          >
            <option value="csv">CSV (.csv)</option>
            <option value="json">JSON (.json)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block font-semibold text-slate-700">Location</label>
          <select
            value={nodeId}
            onChange={(e) => setNodeId(e.target.value)}
            className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3"
          >
            <option value="all">All Campus Locations</option>
            <option value="node-1">Main Gate</option>
            <option value="node-2">Academic Block</option>
            <option value="node-3">Cafeteria &amp; Hostel</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block font-semibold text-slate-700">From (Optional)</label>
          <input
            type="datetime-local"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3"
          />
        </div>

        <div>
          <label className="mb-1 block font-semibold text-slate-700">To (Optional)</label>
          <input
            type="datetime-local"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3"
          />
        </div>
      </div>

      {dataset === 'telemetry' && (
        <div className="mt-4">
          <span className="mb-2 block text-xs font-semibold text-slate-700">
            Telemetry Parameters
          </span>
          <div className="flex flex-wrap gap-2 text-xs">
            {['pm25', 'pm10', 'gas_ppm', 'noise_db', 'energy_kwh', 'waste_fill_pct'].map(
              (p) => (
                <label
                  key={p}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2.5 py-1"
                >
                  <input
                    type="checkbox"
                    checked={params.includes(p)}
                    onChange={() => toggleParam(p)}
                    className="accent-[#1B4332]"
                  />
                  <span className="font-mono">{p}</span>
                </label>
              )
            )}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-xs text-slate-500">{statusMsg}</span>
        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
        >
          <Download className="h-4 w-4" />
          Download {format.toUpperCase()} Export
        </button>
      </div>
    </div>
  );
}
