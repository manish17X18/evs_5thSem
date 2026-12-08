import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';

function computeStats(data, key) {
  if (!data || data.length === 0) return { min: 0, avg: 0, max: 0 };
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  for (const d of data) {
    const val = Number(d[key]);
    if (Number.isFinite(val)) {
      if (val < min) min = val;
      if (val > max) max = val;
      sum += val;
    }
  }
  return {
    min: min === Infinity ? 0 : min.toFixed(1),
    avg: (sum / data.length).toFixed(1),
    max: max === -Infinity ? 0 : max.toFixed(1),
  };
}

function ChartCard({
  title,
  subtitle,
  data,
  dataKey,
  secondaryKey,
  secondaryName,
  secondaryColor,
  primaryName,
  unit,
  color,
  gradientId,
  isDark,
}) {
  const stats = computeStats(data, dataKey);
  const gridColor = isDark ? '#1E2D3A' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const axisColor = isDark ? '#2C3F50' : '#CBD5E1';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums text-slate-600">
          <span className="rounded bg-slate-100 px-1.5 py-0.5">Min {stats.min}</span>
          <span className="rounded bg-slate-100 px-1.5 py-0.5">Avg {stats.avg}</span>
          <span className="rounded bg-slate-100 px-1.5 py-0.5">Max {stats.max}</span>
        </div>
      </div>

      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={isDark ? 0.28 : 0.18} />
                <stop offset="95%" stopColor={color} stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
            <XAxis
              dataKey="timeLabel"
              tick={{ fill: tickColor, fontSize: 10 }}
              tickLine={false}
              axisLine={{ stroke: axisColor }}
              minTickGap={22}
            />
            <YAxis
              tick={{ fill: tickColor, fontSize: 10 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? '#0D151C' : '#FFFFFF',
                borderColor: isDark ? '#2C3F50' : '#E2E8F0',
                borderRadius: '0.5rem',
                fontSize: '12px',
                color: isDark ? '#F8FAFC' : '#0F172A',
              }}
              formatter={(value, name) => [`${Number(value).toFixed(1)} ${unit}`, name]}
              labelStyle={{
                color: isDark ? '#94A3B8' : '#475569',
                marginBottom: '2px',
                fontWeight: 600,
              }}
            />
            {secondaryKey && (
              <Legend
                verticalAlign="top"
                height={24}
                iconType="line"
                wrapperStyle={{ fontSize: '11px', color: tickColor }}
              />
            )}
            <Area
              type="monotone"
              name={primaryName || title}
              dataKey={dataKey}
              stroke={color}
              strokeWidth={2}
              fillOpacity={1}
              fill={`url(#${gradientId})`}
              isAnimationActive={false}
            />
            {secondaryKey && (
              <Area
                type="monotone"
                name={secondaryName}
                dataKey={secondaryKey}
                stroke={secondaryColor}
                strokeWidth={1.75}
                fillOpacity={0}
                isAnimationActive={false}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function LiveTrendCharts({ chartData, selectedLocationLabel, isDark = false }) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#1B4332] dark:text-emerald-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Historical Trends (Last 25 Readings) &mdash; {selectedLocationLabel}
          </h2>
        </div>
        <span className="text-xs text-slate-500">3s real-time sampling interval</span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ChartCard
          title="Air Quality (PM2.5 & PM10)"
          subtitle="Particulate Matter (µg/m³)"
          data={chartData}
          dataKey="pm25"
          primaryName="PM2.5"
          secondaryKey="pm10"
          secondaryName="PM10"
          secondaryColor={isDark ? '#94A3B8' : '#64748B'}
          unit="µg/m³"
          color={isDark ? '#38BDF8' : '#0369A1'}
          gradientId="ecoAirGrad"
          isDark={isDark}
        />
        <ChartCard
          title="Noise Level"
          subtitle="Acoustic Intensity (dB)"
          data={chartData}
          dataKey="noise_db"
          unit="dB"
          color={isDark ? '#FBBF24' : '#B45309'}
          gradientId="ecoNoiseGrad"
          isDark={isDark}
        />
        <ChartCard
          title="Energy Consumption"
          subtitle="Real-time Power Load (kWh)"
          data={chartData}
          dataKey="energy_kwh"
          unit="kWh"
          color={isDark ? '#818CF8' : '#4338CA'}
          gradientId="ecoEnergyGrad"
          isDark={isDark}
        />
        <ChartCard
          title="Waste Bin Fill Level"
          subtitle="Container Capacity (%)"
          data={chartData}
          dataKey="waste_fill_pct"
          unit="%"
          color={isDark ? '#34D399' : '#15803D'}
          gradientId="ecoWasteGrad"
          isDark={isDark}
        />
      </div>
    </section>
  );
}
