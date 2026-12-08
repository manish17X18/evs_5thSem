import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  Filter,
  History,
} from 'lucide-react';
import { formatNodeLabel } from '../utils/scoring';

export default function AlertsPage({
  activeAlerts,
  alertHistory,
  onAcknowledge,
  onResolve,
  onViewNode,
}) {
  const [severityFilter, setSeverityFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [parameterFilter, setParameterFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const combined = useMemo(() => {
    const list = [...activeAlerts, ...alertHistory];
    return list.filter((a) => {
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      if (locationFilter !== 'all' && a.nodeId !== locationFilter) return false;
      if (parameterFilter !== 'all' && (a.parameter || a.domain) !== parameterFilter) {
        return false;
      }
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      return true;
    });
  }, [activeAlerts, alertHistory, severityFilter, locationFilter, parameterFilter, statusFilter]);

  const liveFiltered = useMemo(
    () => combined.filter((a) => a.status === 'Active' || a.status === 'Acknowledged'),
    [combined]
  );

  const historyFiltered = useMemo(
    () => combined.filter((a) => a.status === 'Resolved'),
    [combined]
  );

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
            <Bell className="h-5 w-5 text-[#1B4332]" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Alert Management &amp; Resolution Lifecycle
              </h2>
              <p className="text-xs text-slate-500">
                Deduplicated real-time threshold alerts with Active &rarr; Acknowledged &rarr; Resolved tracking
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
            <span className="rounded border border-red-200 bg-red-50 px-2.5 py-1 font-semibold text-red-800">
              Active/Ack: {activeAlerts.length}
            </span>
            <span className="rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
              Resolved History: {alertHistory.length}
            </span>
          </div>
        </div>

        {/* Multi-dimension Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-3">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Filter className="h-3.5 w-3.5" /> Filters:
          </span>

          <select
            aria-label="Filter by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-[#1B4332] focus:outline-none"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
          </select>

          <select
            aria-label="Filter by location"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-[#1B4332] focus:outline-none"
          >
            <option value="all">All Locations</option>
            <option value="node-1">Main Gate</option>
            <option value="node-2">Academic Block</option>
            <option value="node-3">Cafeteria &amp; Hostel</option>
          </select>

          <select
            aria-label="Filter by parameter"
            value={parameterFilter}
            onChange={(e) => setParameterFilter(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-[#1B4332] focus:outline-none"
          >
            <option value="all">All Parameters</option>
            <option value="PM2.5">PM2.5</option>
            <option value="Gas / VOC">Gas / VOC</option>
            <option value="Ambient Noise">Ambient Noise</option>
            <option value="Power Load">Power Load</option>
            <option value="Bin Fill Level">Bin Fill Level</option>
          </select>

          <select
            aria-label="Filter by lifecycle status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-[#1B4332] focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Acknowledged">Acknowledged</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>
      </div>

      {/* Live Active & Acknowledged Alerts */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">
          Live Alerts ({liveFiltered.length})
        </h3>

        {liveFiltered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 py-10 text-center">
            <CheckCircle2 className="mb-2 h-6 w-6 text-emerald-700" />
            <p className="text-sm font-medium text-slate-800">No Active Threshold Breaches</p>
            <p className="mt-0.5 text-xs text-slate-500">
              All monitored parameters are within normal operating limits or resolved.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {liveFiltered.map((alert) => {
              const isCritical = alert.severity === 'critical';
              const isAck = alert.status === 'Acknowledged';
              return (
                <div
                  key={alert.id}
                  className={`flex flex-col justify-between gap-3 rounded-lg border p-4 sm:flex-row sm:items-center ${
                    isCritical
                      ? 'border-red-200 bg-red-50/60'
                      : 'border-amber-200 bg-amber-50/60'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <AlertTriangle
                        className={`h-4 w-4 ${
                          isCritical ? 'text-red-700' : 'text-amber-700'
                        }`}
                      />
                      <span className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                        {formatNodeLabel(alert.nodeId, alert.nodeName)}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase text-white ${
                          isCritical ? 'bg-red-700' : 'bg-amber-600'
                        }`}
                      >
                        {alert.severity}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          isAck
                            ? 'border-sky-200 bg-sky-50 text-sky-800'
                            : 'border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        {alert.status}
                      </span>
                    </div>

                    <div className="text-xs text-slate-800">
                      <strong>{alert.parameter || alert.domain}:</strong>{' '}
                      <span className="font-mono font-bold tabular-nums">{alert.value}</span>{' '}
                      <span className="text-slate-500">(Threshold: {alert.threshold})</span>
                      <span className="mx-1.5 text-slate-300">|</span>
                      <span>{alert.message}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-500 tabular-nums">
                      <span>Created: {formatTs(alert.createdAt)}</span>
                      {alert.acknowledgedAt && (
                        <span>Acknowledged: {formatTs(alert.acknowledgedAt)}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => onViewNode(alert.nodeId)}
                        className="inline-flex items-center gap-0.5 font-sans font-semibold text-[#1B4332] underline underline-offset-2"
                      >
                        Inspect Location <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {alert.status === 'Active' && (
                      <button
                        type="button"
                        onClick={() => onAcknowledge(alert.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Acknowledge
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onResolve(alert.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#1B4332] bg-[#1B4332] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-900"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Resolve
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Alert Resolution History */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center gap-2">
          <History className="h-4 w-4 text-slate-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Resolution History ({historyFiltered.length})
          </h3>
        </div>

        {historyFiltered.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            No resolved alerts recorded in this session yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">Location</th>
                  <th className="px-3 py-2 font-semibold">Parameter</th>
                  <th className="px-3 py-2 font-semibold">Severity</th>
                  <th className="px-3 py-2 font-semibold">Measured / Threshold</th>
                  <th className="px-3 py-2 font-semibold">Created</th>
                  <th className="px-3 py-2 font-semibold">Acknowledged</th>
                  <th className="px-3 py-2 font-semibold">Resolved</th>
                  <th className="px-3 py-2 font-semibold">Resolution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {historyFiltered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-medium text-slate-900">{item.nodeName}</td>
                    <td className="px-3 py-2 text-slate-700">{item.parameter || item.domain}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          item.severity === 'critical'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.severity}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-700">
                      {item.value} / {item.threshold}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-500">{formatTs(item.createdAt)}</td>
                    <td className="px-3 py-2 font-mono text-slate-500">
                      {formatTs(item.acknowledgedAt)}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-500">{formatTs(item.resolvedAt)}</td>
                    <td className="px-3 py-2">
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                        {item.autoResolved ? 'Auto-Resolved' : 'Manual'}
                      </span>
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
