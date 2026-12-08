import React from 'react';
import { AlertCircle, CheckCircle2, Clock, MapPin } from 'lucide-react';
import { calculateWeightedIndex, getStatusInfo } from '../utils/scoring';

export default function CampusOverview({
  nodes,
  selectedNode,
  onSelectNode,
  weights,
  alerts,
}) {
  if (!nodes || nodes.length === 0) return null;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-[#1B4332]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Campus Overview &mdash; Monitoring Locations
          </h2>
        </div>
        <span className="text-xs text-slate-500">
          Click any location to inspect detailed telemetry &amp; trends
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {nodes.map((node) => {
          const indexScore = calculateWeightedIndex(node.scores, weights);
          const status = getStatusInfo(indexScore);
          const isSelected = selectedNode === node.nodeId;
          const nodeAlerts = alerts.filter((a) => a.nodeId === node.nodeId);
          const needsAttention = nodeAlerts.length > 0 || indexScore < 60;
          const timeStr = new Date(node.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });

          return (
            <button
              key={node.nodeId}
              type="button"
              onClick={() => onSelectNode(isSelected ? 'all' : node.nodeId)}
              className={`group flex flex-col justify-between rounded-xl border bg-white p-4 text-left transition ${
                isSelected
                  ? 'border-[#1B4332] ring-2 ring-[#1B4332]/20'
                  : needsAttention
                  ? 'border-red-300 hover:border-red-400'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              {/* Top Row */}
              <div className="flex w-full items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase text-slate-500">
                      {node.nodeId}
                    </span>
                    {isSelected && (
                      <span className="rounded bg-[#1B4332] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        Selected
                      </span>
                    )}
                  </div>
                  <h3 className="mt-0.5 text-sm font-semibold text-slate-900">
                    {node.nodeName}
                  </h3>
                  <p className="text-[11px] text-slate-500">{node.zone}</p>
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span
                    className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${status.badgeClass}`}
                  >
                    {status.label}
                  </span>
                  <span
                    className={`font-mono text-xl font-bold tabular-nums ${status.textColor}`}
                  >
                    {Math.round(indexScore)}
                    <span className="text-xs font-normal text-slate-400">/100</span>
                  </span>
                </div>
              </div>

              {/* Parameter Scores Grid */}
              <div className="my-3 grid w-full grid-cols-4 gap-2 border-y border-slate-100 py-2.5 text-center">
                <div>
                  <span className="block text-[10px] font-medium text-slate-500">Air</span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-800">
                    {Math.round(node.scores.airScore)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-medium text-slate-500">Noise</span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-800">
                    {Math.round(node.scores.noiseScore)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-medium text-slate-500">Energy</span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-800">
                    {Math.round(node.scores.energyScore)}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-medium text-slate-500">Waste</span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-800">
                    {Math.round(node.scores.wasteScore)}
                  </span>
                </div>
              </div>

              {/* Footer: Attention & Timestamp */}
              <div className="flex w-full items-center justify-between text-[11px]">
                {needsAttention ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {nodeAlerts.length > 0
                      ? `${nodeAlerts.length} active alert${nodeAlerts.length > 1 ? 's' : ''}`
                      : 'Attention needed'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Nominal
                  </span>
                )}

                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-500">
                  <Clock className="h-3 w-3" />
                  {timeStr}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
