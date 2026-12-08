import React from 'react';
import { AlertTriangle, ArrowUpRight, X } from 'lucide-react';
import { formatNodeLabel } from '../utils/scoring';

export default function GlobalAlertBanner({
  alerts,
  selectedNode,
  onViewNode,
  onDismiss,
  onResolve,
}) {
  if (!alerts || alerts.length === 0) return null;

  const primaryAlert =
    alerts.find((a) => a.severity === 'critical') || alerts[0];
  const isCritical = primaryAlert.severity === 'critical';
  const nodeLabel = formatNodeLabel(primaryAlert.nodeId, primaryAlert.nodeName);
  const isAlreadyViewing = selectedNode === primaryAlert.nodeId;
  const remainingCount = alerts.length - 1;

  return (
    <div
      role="alert"
      className={`border-b px-4 py-2.5 sm:px-6 ${
        isCritical
          ? 'border-red-200 bg-red-50 text-red-900'
          : 'border-amber-200 bg-amber-50 text-amber-900'
      }`}
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <AlertTriangle
            className={`h-4 w-4 shrink-0 ${
              isCritical ? 'text-red-700' : 'text-amber-700'
            }`}
          />
          <span
            className={`rounded border bg-white px-2 py-0.5 font-mono text-[11px] font-semibold ${
              isCritical
                ? 'border-red-200 text-red-800'
                : 'border-amber-200 text-amber-800'
            }`}
          >
            [{nodeLabel}]
          </span>
          <span
            className={`rounded px-2 py-0.5 text-[11px] font-bold text-white ${
              isCritical ? 'bg-red-700' : 'bg-amber-600'
            }`}
          >
            {primaryAlert.domain}{' '}
            {primaryAlert.severity === 'critical' ? 'Critical' : 'Warning'}:{' '}
            <span className="font-mono tabular-nums">{primaryAlert.value}</span>
          </span>
          {primaryAlert.threshold && (
            <span className="hidden font-mono text-xs opacity-80 sm:inline">
              (Threshold: {primaryAlert.threshold})
            </span>
          )}
          {remainingCount > 0 && (
            <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-slate-700">
              +{remainingCount} more
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isAlreadyViewing && (
            <button
              type="button"
              onClick={() => onViewNode(primaryAlert.nodeId)}
              className={`inline-flex items-center gap-1 rounded border bg-white px-2.5 py-1 text-xs font-semibold transition ${
                isCritical
                  ? 'border-red-200 text-red-800 hover:bg-red-100'
                  : 'border-amber-200 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <span>View Node</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
          {onResolve && (
            <button
              type="button"
              onClick={() => onResolve(primaryAlert.id)}
              className="rounded bg-[#1B4332] px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-900"
            >
              Resolve
            </button>
          )}
          <button
            type="button"
            onClick={() => onDismiss(primaryAlert.id)}
            aria-label="Acknowledge notification"
            title="Acknowledge"
            className="rounded p-1 opacity-75 transition hover:bg-white/70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
