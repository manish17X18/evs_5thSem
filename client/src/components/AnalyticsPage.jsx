import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Info,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const API_BASE = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

const PARAM_CONFIG = [
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', color: '#0369A1' },
  { key: 'pm10', label: 'PM10', unit: 'µg/m³', color: '#475569' },
  { key: 'gas_ppm', label: 'Gas / VOC', unit: 'ppm', color: '#0F766E' },
  { key: 'noise_db', label: 'Noise Level', unit: 'dB', color: '#B45309' },
  { key: 'energy_kwh', label: 'Energy Usage', unit: 'kWh', color: '#4338CA' },
  { key: 'waste_fill_pct', label: 'Waste Fill', unit: '%', color: '#15803D' },
];

export default function AnalyticsPage({ historyMap, latestNodes, isDark = false }) {
  const gridColor = isDark ? '#1E2D3A' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0D151C' : '#FFFFFF',
    borderColor: isDark ? '#2C3F50' : '#E2E8F0',
    borderRadius: '0.5rem',
    fontSize: '12px',
    color: isDark ? '#F8FAFC' : '#0F172A',
  };
  const [timeframe, setTimeframe] = useState('hourly');
  const [locationFilter, setLocationFilter] = useState('all');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function fetchAnalytics() {
      try {
        const res = await fetch(`${API_BASE}/api/analytics?timeframe=${timeframe}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (active) {
          setAnalytics(data);
          setError(null);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load analytics');
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchAnalytics();
    const timer = setInterval(fetchAnalytics, 6000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [timeframe]);

  // Multi-location comparison bar data
  const comparisonBarData = useMemo(() => {
    if (!analytics?.locations) return [];
    return Object.values(analytics.locations).map((loc) => ({
      name: loc.nodeName,
      Sustainability: Math.round(loc.sustainabilityIndex.avg),
      PM25: loc.parameters.pm25.avg,
      Noise: loc.parameters.noise_db.avg,
      Energy: loc.parameters.energy_kwh.avg,
      Waste: loc.parameters.waste_fill_pct.avg,
    }));
  }, [analytics]);

  // Line chart series built from actual ringBuffer historyMap
  const lineSeriesData = useMemo(() => {
    const formatTime = (ts) =>
      new Date(ts).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

    if (locationFilter !== 'all') {
      return (historyMap[locationFilter] || []).slice(-30).map((r) => ({
        ...r,
        timeLabel: formatTime(r.timestamp),
      }));
    }

    const n1 = historyMap['node-1'] || [];
    const n2 = historyMap['node-2'] || [];
    const n3 = historyMap['node-3'] || [];
    const len = Math.min(n1.length, n2.length, n3.length, 30);
    const out = [];

    for (let i = 0; i < len; i++) {
      const r1 = n1[n1.length - len + i];
      const r2 = n2[n2.length - len + i];
      const r3 = n3[n3.length - len + i];
      out.push({
        timeLabel: formatTime(r1.timestamp),
        pm25: Number(((r1.pm25 + r2.pm25 + r3.pm25) / 3).toFixed(2)),
        pm10: Number(((r1.pm10 + r2.pm10 + r3.pm10) / 3).toFixed(2)),
        gas_ppm: Number(((r1.gas_ppm + r2.gas_ppm + r3.gas_ppm) / 3).toFixed(1)),
        noise_db: Number(((r1.noise_db + r2.noise_db + r3.noise_db) / 3).toFixed(2)),
        energy_kwh: Number(((r1.energy_kwh + r2.energy_kwh + r3.energy_kwh) / 3).toFixed(2)),
        waste_fill_pct: Number(
          ((r1.waste_fill_pct + r2.waste_fill_pct + r3.waste_fill_pct) / 3).toFixed(2)
        ),
      });
    }
    return out;
  }, [historyMap, locationFilter]);

  const activeAvailability = analytics?.viewAvailability?.[timeframe];

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-[#1B4332]" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Historical Environmental Analytics &amp; Comparisons
              </h2>
              <p className="text-xs text-slate-500">
                Computed from simulated telemetry stored in the in-memory ring buffer (100 readings/node)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Timeframe Selector */}
            <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
              {['hourly', 'daily', 'weekly'].map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded px-3 py-1 capitalize transition ${
                    timeframe === tf
                      ? 'bg-[#1B4332] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tf === 'hourly' ? 'Hourly / Live' : tf}
                </button>
              ))}
            </div>

            {/* Location Selector */}
            <select
              aria-label="Analytics Location Filter"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-[#1B4332] focus:outline-none"
            >
              <option value="all">Campus Average (All 3 Locations)</option>
              {latestNodes.map((n) => (
                <option key={n.nodeId} value={n.nodeId}>
                  {n.nodeName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Data Retention / Availability Notice */}
        {activeAvailability && (
          <div
            className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-xs ${
              activeAvailability.available
                ? 'border-slate-200 bg-slate-50 text-slate-700'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <strong>
                {activeAvailability.available ? 'Simulated Telemetry Window:' : 'Data Limitation Notice:'}
              </strong>{' '}
              {activeAvailability.reason}
            </div>
          </div>
        )}

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {loading && !analytics ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading historical analytics...
        </div>
      ) : (
        <>
          {/* Location Comparison & Summary */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Bar Chart Comparison */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
              <h3 className="mb-1 text-sm font-semibold text-slate-900">
                Location-Wise Average Comparison
              </h3>
              <p className="mb-4 text-xs text-slate-500">
                Sustainability Index vs. PM2.5, Noise, Energy, and Waste averages
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonBarData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                    <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 11 }} />
                    <YAxis tick={{ fill: tickColor, fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '11px', color: tickColor }} />
                    <Bar dataKey="Sustainability" fill={isDark ? '#34D399' : '#1B4332'} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="PM25" name="PM2.5 (µg/m³)" fill={isDark ? '#38BDF8' : '#0369A1'} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Noise" name="Noise (dB)" fill={isDark ? '#FBBF24' : '#B45309'} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Waste" name="Waste (%)" fill={isDark ? '#2DD4BF' : '#15803D'} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Worst-Performing & Improvements Summary */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="mb-3 text-sm font-semibold text-slate-900">
                  Worst-Performing Location by Parameter
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {Object.values(analytics?.worstByParameter || {}).map((item) => (
                    <div
                      key={item.parameter}
                      className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
                    >
                      <div className="text-[11px] font-medium text-slate-500">
                        {item.parameter}
                      </div>
                      <div className="mt-0.5 font-semibold text-slate-900">
                        {item.nodeName}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] tabular-nums text-red-700">
                        Avg: {item.avg} {item.unit} (Max {item.max})
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="mb-2.5 text-sm font-semibold text-slate-900">
                  Improvements &amp; Deteriorations
                </h3>
                <div className="space-y-2 text-xs">
                  {analytics?.summary?.improvements?.map((imp) => (
                    <div
                      key={imp.nodeId}
                      className="flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 p-2 text-emerald-900"
                    >
                      <TrendingUp className="h-4 w-4 shrink-0 text-emerald-700" />
                      <span>{imp.detail}</span>
                    </div>
                  ))}
                  {analytics?.summary?.deteriorations?.map((det) => (
                    <div
                      key={det.nodeId}
                      className="flex items-center gap-2 rounded border border-red-200 bg-red-50 p-2 text-red-900"
                    >
                      <TrendingDown className="h-4 w-4 shrink-0 text-red-700" />
                      <span>{det.detail}</span>
                    </div>
                  ))}
                  {analytics?.summary?.improvements?.length === 0 &&
                    analytics?.summary?.deteriorations?.length === 0 && (
                      <p className="text-slate-500">
                        Sustainability scores are currently stable across all three locations (&lt;1.5% variance).
                      </p>
                    )}
                </div>
              </div>
            </div>
          </div>

          {/* 6 Parameter Historical Charts */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {PARAM_CONFIG.map((param) => {
              const targetLoc =
                locationFilter !== 'all'
                  ? analytics?.locations?.[locationFilter]?.parameters?.[param.key]
                  : null;
              return (
                <div
                  key={param.key}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="mb-2 flex items-start justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">
                        {param.label} ({param.unit})
                      </h4>
                      {targetLoc && (
                        <p className="font-mono text-[11px] tabular-nums text-slate-500">
                          Min {targetLoc.min} &bull; Avg {targetLoc.avg} &bull; Max {targetLoc.max}
                        </p>
                      )}
                    </div>
                    {targetLoc && (
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                          targetLoc.pctChange > 0
                            ? 'bg-red-50 text-red-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {targetLoc.pctChange > 0 ? '+' : ''}
                        {targetLoc.pctChange}%
                      </span>
                    )}
                  </div>

                  <div className="h-40 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={lineSeriesData} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                        <XAxis dataKey="timeLabel" tick={{ fontSize: 10, fill: tickColor }} minTickGap={22} />
                        <YAxis tick={{ fontSize: 10, fill: tickColor }} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${Number(v).toFixed(1)} ${param.unit}`, param.label]} />
                        <Line
                          type="monotone"
                          dataKey={param.key}
                          stroke={isDark && param.color === '#475569' ? '#CBD5E1' : param.color}
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
