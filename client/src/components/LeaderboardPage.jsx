import React, { useMemo } from 'react';
import { Award, Info, TrendingDown, TrendingUp } from 'lucide-react';
import { calculateWeightedIndex, getStatusInfo, round2 } from '../utils/scoring';

export default function LeaderboardPage({ nodes, historyMap, weights, onSelectNode }) {
  const ranked = useMemo(() => {
    return [...(nodes || [])]
      .map((node) => {
        const liveScore = calculateWeightedIndex(node.scores, weights);
        const hist = historyMap?.[node.nodeId] || [];
        let delta = 0;
        let avgScore = liveScore;
        if (hist.length >= 2) {
          const firstScore = calculateWeightedIndex(hist[0].scores, weights);
          delta = round2(liveScore - firstScore);
          avgScore = round2(
            hist.reduce((acc, h) => acc + calculateWeightedIndex(h.scores, weights), 0) /
              hist.length
          );
        }
        return {
          ...node,
          liveScore,
          avgScore,
          delta,
          status: getStatusInfo(liveScore),
        };
      })
      .sort((a, b) => b.liveScore - a.liveScore);
  }, [nodes, historyMap, weights]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Award className="h-5 w-5 text-[#1B4332]" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Campus Sustainability Leaderboard
              </h2>
              <p className="text-xs text-slate-500">
                Real-time ranking of campus monitoring locations by weighted Sustainability Index
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
          <div>
            <strong>Ranking Formula:</strong> Locations are ranked in descending order of their
            live Sustainability Index ={' '}
            <span className="font-mono">
              ({weights.air.toFixed(2)} × Air) + ({weights.noise.toFixed(2)} × Noise) + (
              {weights.energy.toFixed(2)} × Energy) + ({weights.waste.toFixed(2)} × Waste)
            </span>{' '}
            (normalized to 0–100). Score delta compares the current reading against the earliest
            buffered reading in this session.
          </div>
        </div>
      </div>

      {/* Ranked Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {ranked.map((loc, idx) => (
          <div
            key={loc.nodeId}
            className={`rounded-xl border bg-white p-5 ${
              idx === 0 ? 'border-[#1B4332] ring-1 ring-[#1B4332]/20' : 'border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                  Rank #{idx + 1}
                </span>
                <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                  {loc.nodeName}
                </h3>
                <p className="text-xs text-slate-500">{loc.zone}</p>
              </div>
              <div className="text-right">
                <span className={`inline-block rounded border px-2 py-0.5 text-xs font-semibold ${loc.status.badgeClass}`}>
                  {loc.status.label}
                </span>
                <div className={`mt-1 font-mono text-3xl font-bold tabular-nums ${loc.status.textColor}`}>
                  {Math.round(loc.liveScore)}
                </div>
              </div>
            </div>

            <div className="my-4 space-y-2 border-y border-slate-100 py-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Air Quality (PM2.5)</span>
                <span className="font-mono font-semibold tabular-nums">
                  {loc.pm25.toFixed(1)} µg/m³ ({Math.round(loc.scores.airScore)}/100)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Energy Usage</span>
                <span className="font-mono font-semibold tabular-nums">
                  {loc.energy_kwh.toFixed(1)} kWh ({Math.round(loc.scores.energyScore)}/100)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Waste Bin Fill</span>
                <span className="font-mono font-semibold tabular-nums">
                  {loc.waste_fill_pct.toFixed(1)}% ({Math.round(loc.scores.wasteScore)}/100)
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-600">
                {loc.delta >= 0 ? (
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5 text-red-700" />
                )}
                {loc.delta >= 0 ? `+${loc.delta}` : loc.delta} pts (Session Avg: {Math.round(loc.avgScore)})
              </span>
              <button
                type="button"
                onClick={() => onSelectNode(loc.nodeId)}
                className="font-semibold text-[#1B4332] hover:underline"
              >
                Inspect &rarr;
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
