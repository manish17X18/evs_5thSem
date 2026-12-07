import React from 'react';
import { Wind, Volume2, Zap, Trash2 } from 'lucide-react';

export default function DomainScorecards({ currentData }) {
  if (!currentData) return null;

  const { scores } = currentData;

  const cards = [
    {
      id: 'air',
      title: 'Air Quality',
      score: scores.airScore,
      icon: Wind,
      cardClass: 'bg-[#E6F2FA] border border-[#C3DDF2] border-t-4 border-t-[#2B6CB0]',
      iconBg: 'bg-[#D3E8F7] text-[#1E4E8C] border-[#B2D4EF]',
      titleColor: 'text-[#1E4E8C]',
      scoreColor: 'text-[#1E4E8C]',
      barTrack: 'bg-[#CBE1F2]',
      barFill: 'bg-[#3182CE]',
      dividerColor: 'border-[#CBE1F2]',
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
      cardClass: 'bg-[#FDF0E1] border border-[#F5D6B5] border-t-4 border-t-[#C05621]',
      iconBg: 'bg-[#FAE2C7] text-[#9C4221] border-[#F2CBA0]',
      titleColor: 'text-[#9C4221]',
      scoreColor: 'text-[#9C4221]',
      barTrack: 'bg-[#F5DEC4]',
      barFill: 'bg-[#DD6B20]',
      dividerColor: 'border-[#F2D7B8]',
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
      cardClass: 'bg-[#EFEAF8] border border-[#D8CCF0] border-t-4 border-t-[#6B46C1]',
      iconBg: 'bg-[#E2D9F3] text-[#553C9A] border-[#CBBCEB]',
      titleColor: 'text-[#553C9A]',
      scoreColor: 'text-[#553C9A]',
      barTrack: 'bg-[#DDD3F0]',
      barFill: 'bg-[#805AD5]',
      dividerColor: 'border-[#DDD3F0]',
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
      cardClass: 'bg-[#E3F5F1] border border-[#BFE8DF] border-t-4 border-t-[#2C7A7B]',
      iconBg: 'bg-[#CFECE6] text-[#234E52] border-[#AEDFD5]',
      titleColor: 'text-[#234E52]',
      scoreColor: 'text-[#234E52]',
      barTrack: 'bg-[#C7E8E1]',
      barFill: 'bg-[#319795]',
      dividerColor: 'border-[#C7E8E1]',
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
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className={`flex flex-col justify-between rounded-xl p-6 shadow-sm transition-shadow duration-200 hover:shadow-md ${card.cardClass}`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg border ${card.iconBg}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className={`text-sm font-bold ${card.titleColor}`}>{card.title}</h3>
                  <p className="text-xs text-[#57534E]">{card.primaryLabel}</p>
                </div>
              </div>

              <div className="text-right tabular-nums">
                <span className={`font-mono text-2xl font-bold ${card.scoreColor}`}>
                  {Math.round(card.score)}
                </span>
                <span className="ml-0.5 text-[11px] font-medium text-[#57534E]">/100</span>
              </div>
            </div>

            {/* Raw Primary Metric & Progress Bar */}
            <div className="my-4">
              <div className="mb-2 flex items-baseline justify-between">
                <span className={`font-mono text-xl font-bold tabular-nums ${card.titleColor}`}>
                  {card.primaryMetric}
                </span>
                <span className="text-[11px] font-medium text-[#57534E]">{card.thresholdNote}</span>
              </div>
              <div className={`h-2.5 w-full overflow-hidden rounded-full ${card.barTrack}`}>
                <div
                  className={`h-full rounded-full transition-all duration-300 ${card.barFill}`}
                  style={{ width: `${Math.max(0, Math.min(100, card.score))}%` }}
                />
              </div>
            </div>

            {/* Secondary Details */}
            <div className={`grid grid-cols-2 gap-3 border-t pt-3 text-xs ${card.dividerColor}`}>
              {card.details.map((d) => (
                <div key={d.label} className="flex flex-col">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#57534E]">
                    {d.label}
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#1C1917]">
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
