import React from 'react';
import { FlaskConical, RotateCcw, Trash2, Volume2, Wind, Zap } from 'lucide-react';

const DEFAULT_TARGET_NAMES = {
  noise: 'Main Gate',
  air: 'Main Gate',
  energy: 'Academic Block',
  waste: 'Cafeteria & Hostel',
};

const NODE_NAMES = {
  'node-1': 'Main Gate',
  'node-2': 'Academic Block',
  'node-3': 'Cafeteria & Hostel',
};

export default function SimulationControls({
  onTriggerAnomaly,
  onResetNodes,
  selectedNode,
  isConnected,
}) {
  const getTargetLabel = (type) => {
    if (selectedNode && selectedNode !== 'all') {
      return NODE_NAMES[selectedNode] || selectedNode;
    }
    return DEFAULT_TARGET_NAMES[type];
  };

  const buttons = [
    {
      type: 'air',
      label: 'Air Pollution (PM2.5: 135)',
      icon: Wind,
      style: 'border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100',
    },
    {
      type: 'noise',
      label: 'Traffic Noise (88 dB)',
      icon: Volume2,
      style: 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100',
    },
    {
      type: 'energy',
      label: 'Energy Load (36 kWh)',
      icon: Zap,
      style: 'border-indigo-200 bg-indigo-50 text-indigo-900 hover:bg-indigo-100',
    },
    {
      type: 'waste',
      label: 'Bin Overflow (96%)',
      icon: Trash2,
      style: 'border-red-200 bg-red-50 text-red-900 hover:bg-red-100',
    },
  ];

  return (
    <section className="rounded-xl border border-dashed border-slate-300 bg-slate-100/70 p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-[#1B4332]">
            <FlaskConical className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Demo &amp; Fault Injection Console
            </h3>
            <p className="text-xs text-slate-600">
              Manually inject threshold anomalies to demonstrate real-time alerts &amp; scoring
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {buttons.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.type}
                type="button"
                disabled={!isConnected}
                onClick={() => onTriggerAnomaly(btn.type, selectedNode)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${btn.style}`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{btn.label}</span>
                <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                  {getTargetLabel(btn.type)}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            disabled={!isConnected}
            onClick={onResetNodes}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B4332] bg-[#1B4332] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset All Nodes</span>
          </button>
        </div>
      </div>
    </section>
  );
}
