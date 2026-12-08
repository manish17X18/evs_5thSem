import React, { useEffect, useState } from 'react';
import { Info, Save, Settings } from 'lucide-react';

export default function AdminConfigPage({
  config,
  onSaveThresholds,
  onSaveSimulator,
  onSaveLocation,
}) {
  const [thresholds, setThresholds] = useState(config.thresholds);
  const [simulator, setSimulator] = useState(config.simulator);
  const [locations, setLocations] = useState(config.locations || []);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setThresholds(config.thresholds);
    setSimulator(config.simulator);
    setLocations(config.locations || []);
  }, [config]);

  const handleSaveThresholds = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const res = await onSaveThresholds(thresholds);
    if (res?.error) setError(res.error);
    else setFeedback('Alert thresholds updated on backend.');
  };

  const handleSaveSimulator = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const res = await onSaveSimulator(simulator);
    if (res?.error) setError(res.error);
    else setFeedback('Simulator parameters updated.');
  };

  const handleLocationSave = async (loc) => {
    setError('');
    setFeedback('');
    const res = await onSaveLocation(loc.nodeId, {
      nodeName: loc.nodeName,
      zone: loc.zone,
    });
    if (res?.error) setError(res.error);
    else setFeedback(`Location ${loc.nodeId} updated.`);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2.5">
          <Settings className="h-5 w-5 text-[#1B4332]" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Admin Configuration Panel
            </h2>
            <p className="text-xs text-slate-500">
              Configure alert thresholds, simulator intervals, and campus location metadata (backend-validated)
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
          <span>
            <strong>Prototype Notice:</strong> Configuration changes take effect immediately in
            memory without authentication (no login/RBAC is implemented in this prototype).
          </span>
        </div>

        {error && (
          <div className="mt-3 rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
            {error}
          </div>
        )}
        {feedback && (
          <div className="mt-3 rounded border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
            {feedback}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Thresholds */}
        <form
          onSubmit={handleSaveThresholds}
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 text-xs"
        >
          <h3 className="text-sm font-semibold text-slate-900">Alert Thresholds</h3>
          {thresholds &&
            Object.entries(thresholds).map(([key, val]) => (
              <div key={key} className="grid grid-cols-3 items-center gap-2">
                <span className="font-mono font-semibold text-slate-700">
                  {key} ({val.unit})
                </span>
                <input
                  type="number"
                  value={val.warning}
                  onChange={(e) =>
                    setThresholds({
                      ...thresholds,
                      [key]: { ...val, warning: Number(e.target.value) },
                    })
                  }
                  placeholder="Warning"
                  className="h-8 rounded border border-slate-300 bg-slate-50 px-2 font-mono"
                />
                <input
                  type="number"
                  value={val.critical}
                  onChange={(e) =>
                    setThresholds({
                      ...thresholds,
                      [key]: { ...val, critical: Number(e.target.value) },
                    })
                  }
                  placeholder="Critical"
                  className="h-8 rounded border border-slate-300 bg-slate-50 px-2 font-mono"
                />
              </div>
            ))}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-3.5 py-2 font-semibold text-white hover:bg-emerald-900"
          >
            <Save className="h-3.5 w-3.5" /> Save Thresholds
          </button>
        </form>

        {/* Simulator Config */}
        <form
          onSubmit={handleSaveSimulator}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs"
        >
          <h3 className="text-sm font-semibold text-slate-900">Simulator Settings</h3>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">
              Update Interval (1000–30000 ms)
            </label>
            <input
              type="number"
              min="1000"
              max="30000"
              step="500"
              value={simulator?.tickIntervalMs ?? 3000}
              onChange={(e) =>
                setSimulator({ ...simulator, tickIntervalMs: Number(e.target.value) })
              }
              className="h-9 w-full rounded border border-slate-300 bg-slate-50 px-3 font-mono"
            />
          </div>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">
              Anomaly Z-Score Threshold (1.2–5.0)
            </label>
            <input
              type="number"
              min="1.2"
              max="5.0"
              step="0.1"
              value={simulator?.anomalyZThreshold ?? 2.2}
              onChange={(e) =>
                setSimulator({ ...simulator, anomalyZThreshold: Number(e.target.value) })
              }
              className="h-9 w-full rounded border border-slate-300 bg-slate-50 px-3 font-mono"
            />
          </div>

          <label className="flex items-center gap-2 font-medium text-slate-800">
            <input
              type="checkbox"
              checked={simulator?.running ?? true}
              onChange={(e) => setSimulator({ ...simulator, running: e.target.checked })}
              className="accent-[#1B4332]"
            />
            Simulator Running
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-3.5 py-2 font-semibold text-white hover:bg-emerald-900"
          >
            <Save className="h-3.5 w-3.5" /> Update Simulator
          </button>
        </form>
      </div>

      {/* Campus Locations */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">
          Campus Monitoring Locations
        </h3>
        <div className="space-y-2.5">
          {locations.map((loc, idx) => (
            <div key={loc.nodeId} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <span className="flex items-center font-mono font-semibold text-slate-600">
                {loc.nodeId}
              </span>
              <input
                type="text"
                value={loc.nodeName}
                onChange={(e) => {
                  const next = [...locations];
                  next[idx] = { ...loc, nodeName: e.target.value };
                  setLocations(next);
                }}
                className="h-8 rounded border border-slate-300 bg-slate-50 px-2.5"
              />
              <input
                type="text"
                value={loc.zone}
                onChange={(e) => {
                  const next = [...locations];
                  next[idx] = { ...loc, zone: e.target.value };
                  setLocations(next);
                }}
                className="h-8 rounded border border-slate-300 bg-slate-50 px-2.5"
              />
              <button
                type="button"
                onClick={() => handleLocationSave(loc)}
                className="h-8 rounded border border-slate-300 bg-white px-3 font-medium text-slate-700 hover:bg-slate-100"
              >
                Update Location
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
