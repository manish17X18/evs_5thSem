import React from 'react';
import { AlertTriangle, ArrowUpRight, Bell, CheckCircle2, X } from 'lucide-react';
import { formatNodeLabel } from '../utils/scoring';

export default function AlertsFeed({
  alerts,
  selectedNode,
  onViewNode,
  onDismiss,
  onClearAll,
}) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-[#FEB2B2] bg-[#FDF2F2] p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#C53030]" />
          <h3 className="text-sm font-semibold text-[#742A2A]">
            Active Alerts (All Campus Nodes)
          </h3>
          {alerts.length > 0 && (
            <span className="rounded-md bg-[#C53030] px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#FAF9F6]">
              {alerts.length}
            </span>
          )}
        </div>

        {alerts.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-semibold text-[#9B2C2C] transition hover:text-[#742A2A]"
          >
            Acknowledge All
          </button>
        )}
      </div>

      <div className="flex-1 space-y-2.5 overflow-y-auto pr-1" style={{ maxHeight: '340px' }}>
        {alerts.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center rounded-lg border border-dashed border-[#C6E5D3] bg-[#F4FAF6] p-4 text-center">
            <CheckCircle2 className="mb-2 h-6 w-6 text-[#2D6A4F]" />
            <p className="text-sm font-semibold text-[#1B4332]">All Systems Nominal</p>
            <p className="mt-0.5 text-xs text-[#2D6A4F]">
              No threshold breaches detected across any campus node.
            </p>
          </div>
        ) : (
          alerts.map((alert) => {
            const isCritical = alert.severity === 'critical';
            const nodeLabel = formatNodeLabel(alert.nodeId, alert.nodeName);
            const isViewingNode = selectedNode === alert.nodeId;
            const timeStr = new Date(alert.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            });

            return (
              <div
                key={alert.id}
                className={`rounded-lg border p-3.5 ${
                  isCritical
                    ? 'border-[#FEB2B2] bg-[#FFF5F5]'
                    : 'border-[#F6E05E] bg-[#FEFCBF]/55'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isCritical ? 'text-[#C53030]' : 'text-[#B7791F]'
                      }`}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                            isCritical
                              ? 'border-[#FEB2B2] bg-[#FAF9F6] text-[#9B2C2C]'
                              : 'border-[#ECC94B] bg-[#FAF9F6] text-[#975A16]'
                          }`}
                        >
                          [{nodeLabel}]
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FAF9F6] ${
                            isCritical ? 'bg-[#C53030]' : 'bg-[#D69E2E]'
                          }`}
                        >
                          {alert.domain} {isCritical ? 'Critical' : 'Warning'}:{' '}
                          <span className="font-mono tabular-nums">{alert.value}</span>
                        </span>
                      </div>

                      <p className="mt-1.5 text-xs text-[#1C1917]">{alert.message}</p>

                      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[#57534E]">
                        <span className="font-mono tabular-nums">{timeStr}</span>
                        {!isViewingNode && (
                          <button
                            type="button"
                            onClick={() => onViewNode(alert.nodeId)}
                            className="inline-flex items-center gap-0.5 font-semibold text-[#1B4332] underline decoration-[#74C69D] underline-offset-2 transition hover:text-[#2D6A4F]"
                          >
                            <span>View Node</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDismiss(alert.id)}
                    title="Dismiss / Acknowledge"
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#E2DDD2] bg-[#FAF9F6] px-2 py-1 text-[11px] font-medium text-[#1C1917] transition hover:bg-[#F3F2EE]"
                  >
                    <X className="h-3 w-3" />
                    <span className="hidden sm:inline">Ack</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
