import React from 'react';
import { SlidersHorizontal, RotateCcw, Trash2, Volume2, Wind, Zap } from 'lucide-react';

export default function SimulationControls({
  onTriggerAnomaly,
  onResetNodes,
  selectedNode,
  isConnected,
}) {
  const buttons = [
    {
      type: 'noise',
      label: 'Spike Traffic Noise (88 dB)',
      icon: Volume2,
      style: 'border-[#9C4221] bg-[#C05621] text-[#FAF9F6] hover:bg-[#9C4221]',
    },
    {
      type: 'air',
      label: 'Spike Air Pollution (PM2.5: 135)',
      icon: Wind,
      style: 'border-[#1E4E8C] bg-[#2B6CB0] text-[#FAF9F6] hover:bg-[#1E4E8C]',
    },
    {
      type: 'waste',
      label: 'Trigger Bin Overflow (96%)',
      icon: Trash2,
      style: 'border-[#234E52] bg-[#2C7A7B] text-[#FAF9F6] hover:bg-[#234E52]',
    },
    {
      type: 'energy',
      label: 'Spike Energy Load (36 kWh)',
      icon: Zap,
      style: 'border-[#553C9A] bg-[#6B46C1] text-[#FAF9F6] hover:bg-[#553C9A]',
    },
  ];

  return (
    <section className="rounded-xl border border-[#E2DDD2] bg-[#FBF9F5] p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8E9DF] bg-[#E8F3EC] text-[#1B4332]">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#1C1917]">
              Simulation Controls (Digital Twin Fault Injection)
            </h3>
            <p className="text-xs text-[#57534E]">
              Inject real-time anomalies via Socket.io to test global alerts &amp; scoring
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
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${btn.style}`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{btn.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            disabled={!isConnected}
            onClick={onResetNodes}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#143326] bg-[#1B4332] px-4 py-2 text-xs font-semibold text-[#FAF9F6] shadow-sm transition hover:bg-[#2D6A4F] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset All Nodes to Normal</span>
          </button>
        </div>
      </div>
    </section>
  );
}
