import React from 'react';
import { AlertTriangle, ArrowUpRight, X } from 'lucide-react';
import { formatNodeLabel } from '../utils/scoring';

export default function GlobalAlertBanner({
  alerts,
  selectedNode,
  onViewNode,
  onDismiss,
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
          ? 'border-[#FEB2B2] bg-[#FDF2F2] text-[#9B2C2C]'
          : 'border-[#F6E05E] bg-[#FEFCBF]/75 text-[#975A16]'
      }`}
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm">
          <AlertTriangle
            className={`h-4 w-4 shrink-0 ${
              isCritical ? 'text-[#C53030]' : 'text-[#D69E2E]'
            }`}
          />
          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${
              isCritical
                ? 'border-[#FEB2B2] bg-[#FAF9F6] text-[#9B2C2C]'
                : 'border-[#ECC94B] bg-[#FAF9F6] text-[#975A16]'
            }`}
          >
            [{nodeLabel}]
          </span>
          <span
            className={`rounded px-2 py-0.5 text-[11px] font-bold text-[#FAF9F6] ${
              isCritical ? 'bg-[#C53030]' : 'bg-[#D69E2E]'
            }`}
          >
            {primaryAlert.domain}{' '}
            {primaryAlert.severity === 'critical' ? 'Critical' : 'Warning'}:{' '}
            <span className="font-mono tabular-nums">{primaryAlert.value}</span>
          </span>
          <span className="hidden text-xs opacity-90 md:inline">
            &mdash; {primaryAlert.message}
          </span>
          {remainingCount > 0 && (
            <span className="rounded border border-[#E2DDD2] bg-[#FAF9F6] px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#1C1917]">
              +{remainingCount} more
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!isAlreadyViewing && (
            <button
              type="button"
              onClick={() => onViewNode(primaryAlert.nodeId)}
              className={`inline-flex items-center gap-1 rounded-md border bg-[#FAF9F6] px-2.5 py-1 text-xs font-semibold transition ${
                isCritical
                  ? 'border-[#FEB2B2] text-[#C53030] hover:bg-[#FFF5F5]'
                  : 'border-[#ECC94B] text-[#B7791F] hover:bg-[#FEFCBF]'
              }`}
            >
              <span>View Node</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDismiss(primaryAlert.id)}
            aria-label="Dismiss notification"
            className="rounded p-1 opacity-80 transition hover:bg-[#FAF9F6] hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
