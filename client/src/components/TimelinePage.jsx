import React, { useMemo, useState } from 'react';
import { Clock, Filter } from 'lucide-react';

const TYPE_BADGE = {
  alert: 'bg-red-100 text-red-800 border-red-200',
  acknowledgement: 'bg-sky-100 text-sky-800 border-sky-200',
  resolution: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  recommendation: 'bg-amber-100 text-amber-800 border-amber-200',
  incident: 'bg-purple-100 text-purple-800 border-purple-200',
  anomaly: 'bg-orange-100 text-orange-800 border-orange-200',
  config: 'bg-slate-100 text-slate-800 border-slate-200',
};

export default function TimelinePage({ events }) {
  const [typeFilter, setTypeFilter] = useState('all');
  const [nodeFilter, setNodeFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  const filtered = useMemo(() => {
    return (events || []).filter((e) => {
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (nodeFilter !== 'all' && e.nodeId !== nodeFilter) return false;
      if (dateFilter && !e.timestamp.startsWith(dateFilter)) return false;
      return true;
    });
  }, [events, typeFilter, nodeFilter, dateFilter]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Clock className="h-5 w-5 text-[#1B4332]" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Environmental Activity Timeline
              </h2>
              <p className="text-xs text-slate-500">
                Chronological audit log of alerts, acknowledgements, resolutions, recommendations, anomalies, and incidents
              </p>
            </div>
          </div>
          <span className="rounded bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-slate-700">
            {filtered.length} events
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Filter className="h-3.5 w-3.5" /> Filters:
          </span>
          <select
            aria-label="Filter timeline by event type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Event Types</option>
            <option value="alert">Alerts</option>
            <option value="acknowledgement">Acknowledgements</option>
            <option value="resolution">Resolutions</option>
            <option value="recommendation">Recommendations</option>
            <option value="anomaly">Statistical Anomalies</option>
            <option value="incident">Incidents</option>
            <option value="config">Config Changes</option>
          </select>

          <select
            aria-label="Filter timeline by location"
            value={nodeFilter}
            onChange={(e) => setNodeFilter(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Locations</option>
            <option value="node-1">Main Gate</option>
            <option value="node-2">Academic Block</option>
            <option value="node-3">Cafeteria &amp; Hostel</option>
          </select>

          <input
            type="date"
            aria-label="Filter timeline by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Clear Date
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        {filtered.length === 0 ? (
          <p className="py-10 text-center text-xs text-slate-500">
            No timeline events match the selected filters yet.
          </p>
        ) : (
          <div className="space-y-3">
            {filtered.map((evt) => (
              <div
                key={evt.id}
                className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                        TYPE_BADGE[evt.type] || TYPE_BADGE.config
                      }`}
                    >
                      {evt.type}
                    </span>
                    <span className="text-xs font-semibold text-slate-900">
                      {evt.nodeName}
                    </span>
                    <span className="text-xs font-medium text-slate-700">{evt.title}</span>
                  </div>
                  <p className="text-xs text-slate-600">{evt.message}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                  {new Date(evt.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
