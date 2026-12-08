import React from 'react';
import { Wind, Volume2, Zap, Trash2 } from 'lucide-react';
import { getStatusInfo } from '../utils/scoring';

function getBarColor(score) {
  if (score >= 80) return 'bg-emerald-700';
  if (score >= 60) return 'bg-amber-600';
  if (score >= 40) return 'bg-orange-600';
  return 'bg-red-700';
}

export default function DomainScorecards({ currentData }) {
  if (!currentData) return null;

  const { scores } = currentData;

  const cards = [
    {
      id: 'air',
      title: 'Air Quality',
      score: scores.airScore,
      icon: Wind,
      sourceBadge:
        currentData.airSource === 'Open-Meteo Live API'
          ? 'Open-Meteo Live API'
          : 'Simulated',
      primaryMetric: `${currentData.pm25.toFixed(1)} µg/m³`,
      primaryLabel: 'PM2.5 Concentration',
      details: [
        { label: 'PM10', value: `${currentData.pm10.toFixed(1)} µg/m³` },
        { label: 'Gas / VOC', value: `${currentData.gas_ppm.toFixed(0)} ppm` },
      ],
      thresholdNote: 'Threshold: > 75 µg/m³ or 800 ppm',
    },
    {
      id: 'noise',
      title: 'Noise Level',
      score: scores.noiseScore,
      icon: Volume2,
      sourceBadge: currentData.noiseSource || 'Schedule Profile',
      primaryMetric: `${currentData.noise_db.toFixed(1)} dB`,
      primaryLabel: 'Ambient Sound',
      details: [
        { label: 'Baseline', value: '45–68 dB' },
        { label: 'Status', value: currentData.noise_db > 70 ? 'Elevated' : 'Normal' },
      ],
      thresholdNote: 'Threshold: > 70 dB',
    },
    {
      id: 'energy',
      title: 'Energy Consumption',
      score: scores.energyScore,
      icon: Zap,
      sourceBadge: currentData.energySource || 'Simulated',
      primaryMetric: `${currentData.energy_kwh.toFixed(1)} kWh`,
      primaryLabel: 'Active Power Load',
      details: [
        { label: 'Baseline', value: '8–22 kWh' },
        { label: 'Status', value: currentData.energy_kwh > 28 ? 'Peak Load' : 'Nominal' },
      ],
      thresholdNote: 'Threshold: > 28 kWh',
    },
    {
      id: 'waste',
      title: 'Waste Management',
      score: scores.wasteScore,
      icon: Trash2,
      primaryMetric: `${currentData.waste_fill_pct.toFixed(1)}%`,
      primaryLabel: 'Bin Fill Capacity',
      details: [
        { label: 'Auto-Empty', value: 'At 95% → 15%' },
        {
          label: 'Status',
          value: currentData.waste_fill_pct > 85 ? 'Collection Due' : 'OK',
        },
      ],
      thresholdNote: 'Threshold: > 85%',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {cards.map((card) => {
        const Icon = card.icon;
        const status = getStatusInfo(card.score);
        return (
          <div
            key={card.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#1B4332]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-semibold text-slate-900">{card.title}</h3>
                    {card.sourceBadge && (
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          card.sourceBadge === 'Open-Meteo Live API' ||
                          card.sourceBadge === 'Live Microphone' ||
                          card.sourceBadge === 'Weather + Schedule Model'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {card.sourceBadge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{card.primaryLabel}</p>
                </div>
              </div>

              <div className="text-right tabular-nums">
                <span className={`font-mono text-2xl font-bold ${status.textColor}`}>
                  {Math.round(card.score)}
                </span>
                <span className="ml-0.5 text-[11px] text-slate-400">/100</span>
              </div>
            </div>

            {/* Raw Primary Metric & Progress Bar */}
            <div className="my-3.5">
              <div className="mb-1.5 flex items-baseline justify-between">
                <span className="font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {card.primaryMetric}
                </span>
                <span className="text-[11px] text-slate-500">{card.thresholdNote}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${getBarColor(
                    card.score
                  )}`}
                  style={{ width: `${Math.max(0, Math.min(100, card.score))}%` }}
                />
              </div>
            </div>

            {/* Secondary Details */}
            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-2.5 text-xs">
              {card.details.map((d) => (
                <div key={d.label} className="flex flex-col">
                  <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                    {d.label}
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-800">
                    {d.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
