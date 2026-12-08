import React, { useState } from 'react';
import { CheckCircle2, PlusCircle, ShieldAlert } from 'lucide-react';

const CATEGORIES = [
  { value: 'pollution', label: 'Pollution' },
  { value: 'noise', label: 'Noise' },
  { value: 'waste overflow', label: 'Waste Overflow' },
  { value: 'energy wastage', label: 'Energy Wastage' },
  { value: 'other', label: 'Other' },
];

export default function IncidentsPage({
  incidents,
  onCreateIncident,
  onUpdateStatus,
}) {
  const [category, setCategory] = useState('pollution');
  const [nodeId, setNodeId] = useState('node-1');
  const [priority, setPriority] = useState('Medium');
  const [description, setDescription] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await onCreateIncident({ category, nodeId, priority, description });
    setSubmitting(false);
    if (res?.error) {
      setError(res.error);
    } else {
      setDescription('');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Submission Form */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
        <div className="mb-4 flex items-center gap-2">
          <PlusCircle className="h-5 w-5 text-[#1B4332]" />
          <h2 className="text-base font-semibold text-slate-900">
            Report Environmental Incident
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3 text-slate-800"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">Location</label>
              <select
                value={nodeId}
                onChange={(e) => setNodeId(e.target.value)}
                className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3 text-slate-800"
              >
                <option value="node-1">Main Gate</option>
                <option value="node-2">Academic Block</option>
                <option value="node-3">Cafeteria &amp; Hostel</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-semibold text-slate-700">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3 text-slate-800"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">Description</label>
            <textarea
              rows={3}
              required
              minLength={5}
              placeholder="Describe the observed environmental issue..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-slate-50 p-2.5 text-slate-800 focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded border border-red-200 bg-red-50 p-2 text-red-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-900 disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Incident Report'}
          </button>
        </form>
      </div>

      {/* Incident List */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#1B4332]" />
            <h3 className="text-base font-semibold text-slate-900">
              Reported Incidents ({incidents.length})
            </h3>
          </div>
        </div>

        {incidents.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 py-12 text-center">
            <CheckCircle2 className="mb-2 h-6 w-6 text-emerald-700" />
            <p className="text-sm font-medium text-slate-800">No Incidents Reported</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Submitted incidents are tracked here and logged in the Activity Timeline.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {incidents.map((inc) => (
              <div
                key={inc.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      {inc.category}
                    </span>
                    <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-800">
                      {inc.nodeName}
                    </span>
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                      {inc.priority}
                    </span>
                    <span className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                      {inc.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-800">{inc.description}</p>
                  <div className="font-mono text-[10px] text-slate-500 tabular-nums">
                    Reported: {new Date(inc.createdAt).toLocaleString()}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {inc.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(inc.id, 'In Progress')}
                      className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      In Progress
                    </button>
                  )}
                  {inc.status !== 'Resolved' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(inc.id, 'Resolved')}
                      className="rounded bg-[#1B4332] px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-900"
                    >
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
