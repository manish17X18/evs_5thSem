import React, { useMemo, useState } from 'react';
import { AlertOctagon, CheckCircle2, Info } from 'lucide-react';

export default function AnomaliesPage({ anomalies, zThreshold = 2.2 }) {
  const [nodeFilter, setNodeFilter] = useState('all');

  const filtered = useMemo(() => {
    return (anomalies || []).filter(
      (a) => nodeFilter === 'all' || a.nodeId === nodeFilter
    );
  }, [anomalies, nodeFilter]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertOctagon className="h-5 w-5 text-[#1B4332]" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Statistical Anomaly Detection
              </h2>
              <p className="text-xs text-slate-500">
                Rule-based rolling Z-score (&ge;{zThreshold}&sigma;) and step-change detection over buffered telemetry
              </p>
            </div>
          </div>

          <select
            aria-label="Filter anomalies by location"
            value={nodeFilter}
            onChange={(e) => setNodeFilter(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700"
          >
            <option value="all">All Locations</option>
            <option value="node-1">Main Gate</option>
            <option value="node-2">Academic Block</option>
            <option value="node-3">Cafeteria &amp; Hostel</option>
          </select>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
          <span>
            <strong>Detection Method:</strong> Compares each incoming reading against the rolling
            mean and standard deviation of the prior 40 buffered samples. Flags spikes or sudden
            drops exceeding the configurable Z-score threshold (no machine learning or predictive AI).
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 py-10 text-center">
            <CheckCircle2 className="mb-2 h-6 w-6 text-emerald-700" />
            <p className="text-sm font-medium text-slate-800">No Statistical Anomalies Detected</p>
            <p className="mt-0.5 text-xs text-slate-500">
              All incoming readings are within normal rolling variance. Use Simulation Controls on Overview to test a spike.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((a) => (
              <div
                key={a.id}
                className="rounded-lg border border-orange-200 bg-orange-50/60 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-orange-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                      {a.type}
                    </span>
                    <span className="text-xs font-semibold text-slate-900">
                      {a.nodeName} &mdash; {a.parameter}
                    </span>
                    <span className="rounded border border-orange-200 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-orange-900 tabular-nums">
                      Z = {a.zScore}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {new Date(a.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-800">{a.explanation}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
