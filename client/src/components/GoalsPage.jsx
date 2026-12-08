import React, { useEffect, useMemo, useState } from 'react';
import { Save, Target } from 'lucide-react';
import { aggregateCampusAverage, calculateWeightedIndex, clamp, round2 } from '../utils/scoring';

export default function GoalsPage({ goals, latestNodes, historyMap, weights, onSaveGoals }) {
  const [draft, setDraft] = useState(goals);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(goals);
  }, [goals]);

  const campusAvg = useMemo(() => aggregateCampusAverage(latestNodes), [latestNodes]);

  const progressItems = useMemo(() => {
    if (!campusAvg) return [];
    const currentIdx = calculateWeightedIndex(campusAvg.scores, weights);

    // For "lower is better" metrics, compute % attainment toward target
    const airAttainment = clamp((goals.maxPm25 / Math.max(campusAvg.pm25, 1)) * 100, 0, 100);
    const energyAttainment = clamp(
      (goals.maxEnergyKwh / Math.max(campusAvg.energy_kwh, 1)) * 100,
      0,
      100
    );
    const wasteAttainment = clamp(
      (goals.maxWasteFillPct / Math.max(campusAvg.waste_fill_pct, 1)) * 100,
      0,
      100
    );
    const idxAttainment = clamp(
      (currentIdx / Math.max(goals.targetSustainabilityIndex, 1)) * 100,
      0,
      100
    );

    return [
      {
        label: 'Sustainability Index Target',
        current: `${currentIdx.toFixed(1)} / 100`,
        target: `>= ${goals.targetSustainabilityIndex} / 100`,
        pct: round2(idxAttainment),
        met: currentIdx >= goals.targetSustainabilityIndex,
      },
      {
        label: 'Air Quality (PM2.5) Target',
        current: `${campusAvg.pm25.toFixed(1)} µg/m³`,
        target: `<= ${goals.maxPm25} µg/m³`,
        pct: round2(airAttainment),
        met: campusAvg.pm25 <= goals.maxPm25,
      },
      {
        label: 'Energy Consumption Target',
        current: `${campusAvg.energy_kwh.toFixed(1)} kWh`,
        target: `<= ${goals.maxEnergyKwh} kWh`,
        pct: round2(energyAttainment),
        met: campusAvg.energy_kwh <= goals.maxEnergyKwh,
      },
      {
        label: 'Waste Bin Fill Target',
        current: `${campusAvg.waste_fill_pct.toFixed(1)}%`,
        target: `<= ${goals.maxWasteFillPct}%`,
        pct: round2(wasteAttainment),
        met: campusAvg.waste_fill_pct <= goals.maxWasteFillPct,
      },
    ];
  }, [campusAvg, goals, weights]);

  const sampleCount = Object.values(historyMap || {}).reduce(
    (acc, list) => acc + list.length,
    0
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    const res = await onSaveGoals(draft);
    if (res?.error) {
      setError(res.error);
    } else {
      setSavedMsg('Goals updated.');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Progress Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-[#1B4332]" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Sustainability Goals &amp; Progress
              </h2>
              <p className="text-xs text-slate-500">
                Calculated from actual live campus averages ({sampleCount} buffered readings)
              </p>
            </div>
          </div>
        </div>

        {!campusAvg ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-xs text-slate-500">
            Insufficient live readings to evaluate goal progress yet.
          </div>
        ) : (
          <div className="space-y-4">
            {progressItems.map((item) => (
              <div key={item.label} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900">{item.label}</span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                      item.met
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.met ? 'On Target' : 'Needs Improvement'}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between font-mono text-xs text-slate-600 tabular-nums">
                  <span>Current: {item.current}</span>
                  <span>Target: {item.target}</span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all ${
                      item.met ? 'bg-emerald-700' : 'bg-amber-600'
                    }`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Configure Targets */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">
          Configure Campus Targets
        </h3>
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-slate-700">
              Minimum Sustainability Index (10–100)
            </label>
            <input
              type="number"
              min="10"
              max="100"
              value={draft.targetSustainabilityIndex}
              onChange={(e) =>
                setDraft({ ...draft, targetSustainabilityIndex: Number(e.target.value) })
              }
              className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3 font-mono"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">
              Max PM2.5 Target (µg/m³)
            </label>
            <input
              type="number"
              min="5"
              max="150"
              value={draft.maxPm25}
              onChange={(e) => setDraft({ ...draft, maxPm25: Number(e.target.value) })}
              className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3 font-mono"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">
              Max Energy Consumption Target (kWh)
            </label>
            <input
              type="number"
              min="5"
              max="50"
              value={draft.maxEnergyKwh}
              onChange={(e) =>
                setDraft({ ...draft, maxEnergyKwh: Number(e.target.value) })
              }
              className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3 font-mono"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">
              Max Waste Bin Fill Target (%)
            </label>
            <input
              type="number"
              min="10"
              max="100"
              value={draft.maxWasteFillPct}
              onChange={(e) =>
                setDraft({ ...draft, maxWasteFillPct: Number(e.target.value) })
              }
              className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3 font-mono"
            />
          </div>

          {error && <p className="text-red-700">{error}</p>}
          {savedMsg && <p className="text-emerald-700">{savedMsg}</p>}

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
          >
            <Save className="h-3.5 w-3.5" />
            Save Targets
          </button>
        </form>
      </div>
    </div>
  );
}
