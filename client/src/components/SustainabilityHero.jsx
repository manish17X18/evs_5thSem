import React, { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Sliders, ShieldCheck } from 'lucide-react';
import { DEFAULT_WEIGHTS, getStatusInfo } from '../utils/scoring';

const WEIGHT_ITEMS = [
  { key: 'air', label: 'Air Quality', color: 'accent-[#2B6CB0]' },
  { key: 'noise', label: 'Noise Level', color: 'accent-[#C05621]' },
  { key: 'energy', label: 'Energy Load', color: 'accent-[#6B46C1]' },
  { key: 'waste', label: 'Waste Bin', color: 'accent-[#2C7A7B]' },
];

export default function SustainabilityHero({
  indexScore,
  nodeLabel,
  weights,
  onWeightsChange,
  onResetWeights,
}) {
  const [slidersOpen, setSlidersOpen] = useState(false);
  const status = getStatusInfo(indexScore);

  const size = 180;
  const strokeWidth = 16;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, indexScore));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const weightSum = weights.air + weights.noise + weights.energy + weights.waste;

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border-2 border-[#74C69D] bg-[#E8F3EC] p-6 shadow-sm">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#2D6A4F]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1B4332]" />
            Sustainability Index
          </span>
          <h2 className="mt-0.5 text-sm font-semibold text-[#1B4332]">{nodeLabel}</h2>
        </div>

        <span
          className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold ${status.badgeClass}`}
        >
          {status.label}
        </span>
      </div>

      {/* Circular Gauge */}
      <div className="my-5 flex flex-col items-center justify-center">
        <div className="relative flex items-center justify-center">
          <svg width={size} height={size} className="-rotate-90 transform">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke="#CFE6D8"
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={status.strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500 ease-out"
            />
          </svg>
          <div className="absolute flex flex-col items-center text-center">
            <span
              className={`font-mono text-4xl font-bold tracking-tight tabular-nums ${status.textColor}`}
            >
              {Math.round(clamped)}
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2D6A4F]">
              / 100
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[11px] font-medium text-[#2D6A4F]">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#2D6A4F]" /> Optimal &ge;80
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DD6B20]" /> Moderate 60–79
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C53030]" /> Critical &lt;60
          </span>
        </div>
      </div>

      {/* Collapsible Weight Sliders */}
      <div className="border-t border-[#B7DFC7] pt-3.5">
        <button
          type="button"
          onClick={() => setSlidersOpen((prev) => !prev)}
          className="flex w-full items-center justify-between text-xs font-semibold text-[#1B4332] transition hover:text-[#2D6A4F]"
        >
          <span className="flex items-center gap-1.5">
            <Sliders className="h-3.5 w-3.5 text-[#2D6A4F]" />
            Adjust Domain Weights
          </span>
          {slidersOpen ? (
            <ChevronUp className="h-4 w-4 text-[#2D6A4F]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#2D6A4F]" />
          )}
        </button>

        {slidersOpen && (
          <div className="mt-3 space-y-2.5 rounded-lg border border-[#B7DFC7] bg-[#F4FAF6] p-3.5">
            {WEIGHT_ITEMS.map((item) => (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#1C1917]">{item.label}</span>
                  <span className="font-mono tabular-nums text-[#57534E]">
                    {weights[item.key].toFixed(2)} (
                    {weightSum > 0
                      ? Math.round((weights[item.key] / weightSum) * 100)
                      : 0}
                    %)
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={weights[item.key]}
                  onChange={(e) =>
                    onWeightsChange({
                      ...weights,
                      [item.key]: parseFloat(e.target.value),
                    })
                  }
                  className={`h-1.5 w-full cursor-pointer rounded bg-[#D8E9DF] ${item.color}`}
                />
              </div>
            ))}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] tabular-nums text-[#57534E]">
                Sum: {weightSum.toFixed(2)} (normalized)
              </span>
              <button
                type="button"
                onClick={onResetWeights}
                className="inline-flex items-center gap-1 rounded-md border border-[#74C69D] bg-[#E8F3EC] px-2.5 py-1 text-[11px] font-semibold text-[#1B4332] transition hover:bg-[#D5EAD9]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset ({DEFAULT_WEIGHTS.air}/{DEFAULT_WEIGHTS.noise}/{DEFAULT_WEIGHTS.energy}/{DEFAULT_WEIGHTS.waste})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
