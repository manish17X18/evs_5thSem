import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { formatNodeLabel } from '../utils/scoring';

const SEVERITY_OPTIONS = ['all', 'critical', 'warning'];
const CATEGORY_OPTIONS = ['all', 'Air Quality', 'Noise Level', 'Energy Load', 'Waste Bin'];

export default function AlertsFeed({
  alerts,
  selectedNode,
  onViewNode,
  onAcknowledge,
  onResolve,
  onOpenAlertsTab,
}) {
  const [severityFilter, setSeverityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      if (categoryFilter !== 'all' && a.domain !== categoryFilter) return false;
      return true;
    });
  }, [alerts, severityFilter, categoryFilter]);

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5">
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-slate-700" />
          <h3 className="text-sm font-semibold text-slate-900">
            Active Alerts (All Locations)
          </h3>
          {alerts.length > 0 && (
            <span className="rounded bg-red-700 px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-white">
              {alerts.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAlertsTab}
          className="text-xs font-medium text-[#1B4332] hover:underline"
        >
          View History &rarr;
        </button>
      </div>

      {/* Filters */}
      <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-3">
        <Filter className="h-3.5 w-3.5 text-slate-400" />
        <select
          aria-label="Filter alerts by severity"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="h-7 rounded border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-700 focus:border-[#1B4332] focus:outline-none"
        >
          {SEVERITY_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'all' ? 'All Severities' : opt.charAt(0).toUpperCase() + opt.slice(1)}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter alerts by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-7 rounded border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-700 focus:border-[#1B4332] focus:outline-none"
        >
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'all' ? 'All Categories' : opt}
            </option>
          ))}
        </select>
      </div>

      {/* Alert List */}
      <div className="flex-1 space-y-2.5 overflow-y-auto pr-1" style={{ maxHeight: '320px' }}>
        {filteredAlerts.length === 0 ? (
          <div className="flex h-44 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-center">
            <CheckCircle2 className="mb-2 h-6 w-6 text-emerald-700" />
            <p className="text-sm font-medium text-slate-800">
              {alerts.length === 0 ? 'All Systems Nominal' : 'No Matching Alerts'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {alerts.length === 0
                ? 'No active threshold breaches across any campus location.'
                : 'Try clearing the severity or category filter.'}
            </p>
          </div>
        ) : (
          filteredAlerts.map((alert) => {
            const isCritical = alert.severity === 'critical';
            const isAck = alert.status === 'Acknowledged';
            const nodeLabel = formatNodeLabel(alert.nodeId, alert.nodeName);
            const isViewingNode = selectedNode === alert.nodeId;
            const timeStr = new Date(alert.createdAt || alert.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });

            return (
              <div
                key={alert.id}
                className={`rounded-lg border p-3 ${
                  isCritical
                    ? 'border-red-200 bg-red-50/70'
                    : 'border-amber-200 bg-amber-50/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isCritical ? 'text-red-700' : 'text-amber-700'
                      }`}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded border bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            isCritical
                              ? 'border-red-200 text-red-800'
                              : 'border-amber-200 text-amber-800'
                          }`}
                        >
                          [{nodeLabel}]
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white ${
                            isCritical ? 'bg-red-700' : 'bg-amber-600'
                          }`}
                        >
                          {alert.domain} &bull; {alert.severity}
                        </span>
                        {isAck && (
                          <span className="rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800">
                            Acknowledged
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-800">
                        <span>
                          <strong>{alert.parameter || alert.domain}:</strong>{' '}
                          <span className="font-mono font-semibold tabular-nums">
                            {alert.value}
                          </span>
                        </span>
                        {alert.threshold && (
                          <span className="font-mono text-[11px] text-slate-500">
                            Threshold: {alert.threshold}
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span className="font-mono tabular-nums">{timeStr}</span>
                        {!isViewingNode && (
                          <button
                            type="button"
                            onClick={() => onViewNode(alert.nodeId)}
                            className="inline-flex items-center gap-0.5 font-semibold text-[#1B4332] underline decoration-emerald-600/50 underline-offset-2 transition hover:text-emerald-800"
                          >
                            <span>View Node</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {!isAck && (
                      <button
                        type="button"
                        onClick={() => onAcknowledge(alert.id)}
                        title="Acknowledge Alert"
                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
                      >
                        <Check className="h-3 w-3" />
                        <span className="hidden sm:inline">Ack</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onResolve(alert.id)}
                      title="Resolve Alert"
                      className="inline-flex items-center gap-1 rounded border border-[#1B4332] bg-[#1B4332] px-2 py-1 text-[11px] font-medium text-white transition hover:bg-emerald-900"
                    >
                      <span>Resolve</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
