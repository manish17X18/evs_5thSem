import React, { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw, Sliders, ShieldCheck } from 'lucide-react';
import {
  DEFAULT_WEIGHTS,
  calculateDomainContributions,
  getStatusInfo,
} from '../utils/scoring';

const WEIGHT_ITEMS = [
  { key: 'air', label: 'Air Quality', color: 'accent-sky-700' },
  { key: 'noise', label: 'Noise Level', color: 'accent-amber-700' },
  { key: 'energy', label: 'Energy Load', color: 'accent-indigo-700' },
  { key: 'waste', label: 'Waste Bin', color: 'accent-teal-700' },
];

export default function SustainabilityHero({
  indexScore,
  campusAverageIndex,
  selectedNode,
  nodeLabel,
  scores,
  weights,
  onWeightsChange,
  onResetWeights,
  isDark = false,
}) {
  const [slidersOpen, setSlidersOpen] = useState(false);
  const status = getStatusInfo(indexScore);
  const contributions = calculateDomainContributions(scores, weights);

  const size = 164;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, indexScore));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const weightSum = weights.air + weights.noise + weights.energy + weights.waste;
  const deltaVsCampus =
    selectedNode !== 'all' && Number.isFinite(campusAverageIndex)
      ? Math.round((indexScore - campusAverageIndex) * 10) / 10
      : null;

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1B4332]" />
            Sustainability Index
          </span>
          <h2 className="mt-0.5 text-sm font-semibold text-slate-900">{nodeLabel}</h2>
        </div>

        <span
          className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${status.badgeClass}`}
        >
          {status.label}
        </span>
      </div>

      {/* Circular Gauge */}
      <div className="my-4 flex flex-col items-center justify-center">
        <div className="relative flex items-center justify-center">
          <svg width={size} height={size} className="-rotate-90 transform">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={isDark ? '#1E2D3A' : '#E2E8F0'}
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
            <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              / 100
            </span>
          </div>
        </div>

        {deltaVsCampus !== null && (
          <div className="mt-2 rounded bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 tabular-nums">
            {deltaVsCampus >= 0 ? `+${deltaVsCampus}` : deltaVsCampus} pts vs. Campus Avg (
            {Math.round(campusAverageIndex)})
          </div>
        )}
      </div>

      {/* Domain Contribution Breakdown */}
      <div className="mb-3 rounded-lg border border-slate-100 bg-slate-50 p-3">
        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <span>Score Contribution</span>
          <span className="font-mono tabular-nums text-slate-700">
            Total: {indexScore.toFixed(1)} pts
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Air Quality</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              +{contributions.air.toFixed(1)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Noise Level</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              +{contributions.noise.toFixed(1)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Energy Load</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              +{contributions.energy.toFixed(1)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-600">Waste Bin</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              +{contributions.waste.toFixed(1)}
            </span>
          </div>
        </div>
      </div>

      {/* Collapsible Weight Sliders */}
      <div className="border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={() => setSlidersOpen((prev) => !prev)}
          className="flex w-full items-center justify-between text-xs font-medium text-slate-700 transition hover:text-[#1B4332]"
        >
          <span className="flex items-center gap-1.5">
            <Sliders className="h-3.5 w-3.5 text-slate-500" />
            Adjust Domain Weights
          </span>
          {slidersOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          )}
        </button>

        {slidersOpen && (
          <div className="mt-3 space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
            {WEIGHT_ITEMS.map((item) => (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-mono tabular-nums text-slate-600">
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
                  className={`h-1.5 w-full cursor-pointer rounded bg-slate-200 ${item.color}`}
                />
              </div>
            ))}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] tabular-nums text-slate-500">
                Sum: {weightSum.toFixed(2)} (normalized)
              </span>
              <button
                type="button"
                onClick={onResetWeights}
                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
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
