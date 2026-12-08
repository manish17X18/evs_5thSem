import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Filter,
  History,
  Lightbulb,
  PlayCircle,
} from 'lucide-react';

const PRIORITY_STYLES = {
  Critical: 'bg-red-700 text-white',
  High: 'bg-orange-600 text-white',
  Medium: 'bg-amber-600 text-white',
  Low: 'bg-slate-600 text-white',
};

export default function RecommendationsPage({
  activeRecommendations,
  recommendationHistory,
  onUpdateStatus,
}) {
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');

  const filteredActive = useMemo(() => {
    return activeRecommendations.filter((r) => {
      if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
      if (locationFilter !== 'all' && r.nodeId !== locationFilter) return false;
      return true;
    });
  }, [activeRecommendations, priorityFilter, locationFilter]);

  const filteredHistory = useMemo(() => {
    return recommendationHistory.filter((r) => {
      if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
      if (locationFilter !== 'all' && r.nodeId !== locationFilter) return false;
      return true;
    });
  }, [recommendationHistory, priorityFilter, locationFilter]);

  const formatTs = (ts) =>
    ts
      ? new Date(ts).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      : '—';

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Lightbulb className="h-5 w-5 text-[#1B4332]" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Environmental Recommendation Engine
              </h2>
              <p className="text-xs text-slate-500">
                Rule-based actionable interventions derived from live thresholds and sustainability scores
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
            <span className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
              Pending / Active: {activeRecommendations.length}
            </span>
            <span className="rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
              Completed: {recommendationHistory.length}
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Filter className="h-3.5 w-3.5" /> Filters:
          </span>
          <select
            aria-label="Filter recommendations by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-[#1B4332] focus:outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            aria-label="Filter recommendations by location"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-[#1B4332] focus:outline-none"
          >
            <option value="all">All Locations</option>
            <option value="node-1">Main Gate</option>
            <option value="node-2">Academic Block</option>
            <option value="node-3">Cafeteria &amp; Hostel</option>
          </select>
        </div>
      </div>

      {/* Active Recommendations */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">
          Actionable Recommendations ({filteredActive.length})
        </h3>

        {filteredActive.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 py-10 text-center">
            <CheckCircle2 className="mb-2 h-6 w-6 text-emerald-700" />
            <p className="text-sm font-medium text-slate-800">
              No Pending Recommendations
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              All campus locations are operating within optimal environmental parameters.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredActive.map((rec) => (
              <div
                key={rec.id}
                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        PRIORITY_STYLES[rec.priority] || 'bg-slate-700 text-white'
                      }`}
                    >
                      {rec.priority} Priority
                    </span>
                    <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-800">
                      {rec.nodeName}
                    </span>
                    <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {rec.parameter}: <strong className="font-mono">{rec.readingValue}</strong>
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        rec.status === 'In Progress'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>

                  <h4 className="text-sm font-semibold text-slate-900">{rec.title}</h4>
                  <p className="text-xs text-slate-600">{rec.reason}</p>

                  <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500 tabular-nums">
                    <Clock className="h-3 w-3" />
                    <span>Generated: {formatTs(rec.createdAt)}</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {rec.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(rec.id, 'In Progress')}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                    >
                      <PlayCircle className="h-3.5 w-3.5 text-sky-700" />
                      Start
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(rec.id, 'Completed')}
                    className="inline-flex items-center gap-1 rounded-md border border-[#1B4332] bg-[#1B4332] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-900"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Completed
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recommendation History */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center gap-2">
          <History className="h-4 w-4 text-slate-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Completed Recommendation History ({filteredHistory.length})
          </h3>
        </div>

        {filteredHistory.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No completed recommendations recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">Location</th>
                  <th className="px-3 py-2 font-semibold">Priority</th>
                  <th className="px-3 py-2 font-semibold">Parameter / Reading</th>
                  <th className="px-3 py-2 font-semibold">Recommendation</th>
                  <th className="px-3 py-2 font-semibold">Completed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredHistory.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium text-slate-900">{item.nodeName}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          PRIORITY_STYLES[item.priority] || 'bg-slate-600 text-white'
                        }`}
                      >
                        {item.priority}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-700">
                      {item.parameter} ({item.readingValue})
                    </td>
                    <td className="px-3 py-2 text-slate-700">{item.title}</td>
                    <td className="px-3 py-2 font-mono text-slate-500">
                      {formatTs(item.completedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
