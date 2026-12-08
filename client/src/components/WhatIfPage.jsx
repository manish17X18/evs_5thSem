import React, { useMemo, useState } from 'react';
import { FlaskConical, Plus, RotateCcw } from 'lucide-react';
import { aggregateCampusAverage, clamp, getStatusInfo, round2 } from '../utils/scoring';

export default function WhatIfPage({ latestNodes, weights }) {
  const baseline = useMemo(() => aggregateCampusAverage(latestNodes), [latestNodes]);

  const [pm25, setPm25] = useState(40);
  const [noiseDb, setNoiseDb] = useState(55);
  const [energyKwh, setEnergyKwh] = useState(14);
  const [wastePct, setWastePct] = useState(40);
  const [savedScenarios, setSavedScenarios] = useState([]);

  const scenarioScores = useMemo(() => {
    const airScore = clamp(100 - (pm25 / 150) * 100, 0, 100);
    const noiseScore = clamp(100 - ((noiseDb - 40) / 60) * 100, 0, 100);
    const energyScore = clamp(100 - ((energyKwh - 5) / 35) * 100, 0, 100);
    const wasteScore = clamp(100 - wastePct, 0, 100);
    const totalW = weights.air + weights.noise + weights.energy + weights.waste || 1;
    const index =
      (weights.air * airScore +
        weights.noise * noiseScore +
        weights.energy * energyScore +
        weights.waste * wasteScore) /
      totalW;

    return {
      airScore: round2(airScore),
      noiseScore: round2(noiseScore),
      energyScore: round2(energyScore),
      wasteScore: round2(wasteScore),
      index: round2(clamp(index, 0, 100)),
    };
  }, [pm25, noiseDb, energyKwh, wastePct, weights]);

  const liveIndex = baseline ? baseline.sustainabilityIndex : 0;
  const delta = round2(scenarioScores.index - liveIndex);
  const status = getStatusInfo(scenarioScores.index);

  const handleReset = () => {
    if (baseline) {
      setPm25(Math.round(baseline.pm25));
      setNoiseDb(Math.round(baseline.noise_db));
      setEnergyKwh(Math.round(baseline.energy_kwh));
      setWastePct(Math.round(baseline.waste_fill_pct));
    } else {
      setPm25(40);
      setNoiseDb(55);
      setEnergyKwh(14);
      setWastePct(40);
    }
  };

  const handleSaveScenario = () => {
    setSavedScenarios((prev) => [
      {
        id: Date.now(),
        name: `Scenario #${prev.length + 1}`,
        pm25,
        noiseDb,
        energyKwh,
        wastePct,
        index: scenarioScores.index,
        delta,
      },
      ...prev.slice(0, 4),
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FlaskConical className="h-5 w-5 text-[#1B4332]" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                What-If Scenario Simulator (Isolated Sandbox)
              </h2>
              <p className="text-xs text-slate-500">
                Explore hypothetical parameter changes without affecting live Socket.IO telemetry or alerts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Match Live Baseline
            </button>
            <button
              type="button"
              onClick={handleSaveScenario}
              className="inline-flex items-center gap-1 rounded-md bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              <Plus className="h-3.5 w-3.5" />
              Save Scenario
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sliders */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold text-slate-900">Hypothetical Parameters</h3>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>PM2.5 Concentration</span>
              <span className="font-mono font-semibold">{pm25} µg/m³</span>
            </div>
            <input
              type="range"
              min="5"
              max="150"
              value={pm25}
              onChange={(e) => setPm25(Number(e.target.value))}
              className="w-full accent-[#1B4332]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>Noise Level</span>
              <span className="font-mono font-semibold">{noiseDb} dB</span>
            </div>
            <input
              type="range"
              min="40"
              max="100"
              value={noiseDb}
              onChange={(e) => setNoiseDb(Number(e.target.value))}
              className="w-full accent-[#1B4332]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>Energy Consumption</span>
              <span className="font-mono font-semibold">{energyKwh} kWh</span>
            </div>
            <input
              type="range"
              min="5"
              max="40"
              value={energyKwh}
              onChange={(e) => setEnergyKwh(Number(e.target.value))}
              className="w-full accent-[#1B4332]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>Waste Bin Fill</span>
              <span className="font-mono font-semibold">{wastePct}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={wastePct}
              onChange={(e) => setWastePct(Number(e.target.value))}
              className="w-full accent-[#1B4332]"
            />
          </div>
        </div>

        {/* Estimated Impact */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold text-slate-900">Estimated Impact</h3>
          <div className="mt-4 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div>
              <div className="text-xs text-slate-500">Projected Sustainability Index</div>
              <div className={`mt-1 font-mono text-4xl font-bold tabular-nums ${status.textColor}`}>
                {Math.round(scenarioScores.index)}
                <span className="text-sm font-normal text-slate-400">/100</span>
              </div>
              <span className={`mt-1 inline-block rounded border px-2 py-0.5 text-xs font-semibold ${status.badgeClass}`}>
                {status.label}
              </span>
            </div>

            <div className="text-right font-mono text-xs tabular-nums">
              <div className="text-slate-500">Live Campus Avg: {Math.round(liveIndex)}</div>
              <div className={`mt-1 text-base font-bold ${delta >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                {delta >= 0 ? `+${delta}` : delta} pts
              </div>
            </div>
          </div>

          {savedScenarios.length > 0 && (
            <div className="mt-4">
              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Saved Scenario Comparisons
              </h4>
              <div className="space-y-2 text-xs">
                {savedScenarios.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded border border-slate-200 bg-slate-50 px-3 py-2 font-mono tabular-nums"
                  >
                    <span className="font-sans font-semibold text-slate-800">{s.name}</span>
                    <span>
                      PM2.5 {s.pm25} | {s.noiseDb}dB | {s.energyKwh}kWh | {s.wastePct}%
                    </span>
                    <span className="font-bold text-[#1B4332]">
                      {Math.round(s.index)} ({s.delta >= 0 ? `+${s.delta}` : s.delta})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
