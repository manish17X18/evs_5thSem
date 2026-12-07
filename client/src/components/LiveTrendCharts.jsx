import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';

function ChartCard({ title, subtitle, data, dataKey, unit, color, gradientId }) {
  return (
    <div className="rounded-xl border border-[#E2DDD2] bg-[#FBF9F5] p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#1C1917]">{title}</h3>
          <p className="text-xs text-[#57534E]">{subtitle}</p>
        </div>
        <span className="rounded-md border border-[#E2DDD2] bg-[#F6F4EE] px-2.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#57534E]">
          {data.length} pts
        </span>
      </div>

      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.28} />
                <stop offset="95%" stopColor={color} stopOpacity={0.03} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 4" stroke="#E2DDD2" />
            <XAxis
              dataKey="timeLabel"
              tick={{ fill: '#57534E', fontSize: 10 }}
              tickLine={false}
              axisLine={{ stroke: '#E2DDD2' }}
              minTickGap={22}
            />
            <YAxis
              tick={{ fill: '#57534E', fontSize: 10 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#FAF9F6',
                borderColor: '#E2DDD2',
                borderRadius: '0.5rem',
                fontSize: '12px',
                color: '#1C1917',
                boxShadow: '0 2px 8px rgba(28, 25, 23, 0.08)',
              }}
              formatter={(value) => [`${Number(value).toFixed(1)} ${unit}`, title]}
              labelStyle={{ color: '#57534E', marginBottom: '2px', fontWeight: 600 }}
            />
            <Area
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              strokeWidth={2.25}
              fillOpacity={1}
              fill={`url(#${gradientId})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function LiveTrendCharts({ chartData }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-[#2D6A4F]" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#57534E]">
            Live Trend Charts (Last 25 Readings)
          </h2>
        </div>
        <span className="text-xs text-[#57534E]">3s real-time sampling interval</span>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <ChartCard
          title="Air Quality (PM2.5)"
          subtitle="Particulate Matter (µg/m³)"
          data={chartData}
          dataKey="pm25"
          unit="µg/m³"
          color="#3182CE"
          gradientId="vibrantAirGrad"
        />
        <ChartCard
          title="Noise Level"
          subtitle="Acoustic Intensity (dB)"
          data={chartData}
          dataKey="noise_db"
          unit="dB"
          color="#DD6B20"
          gradientId="vibrantNoiseGrad"
        />
        <ChartCard
          title="Energy Consumption"
          subtitle="Real-time Power Load (kWh)"
          data={chartData}
          dataKey="energy_kwh"
          unit="kWh"
          color="#805AD5"
          gradientId="vibrantEnergyGrad"
        />
        <ChartCard
          title="Waste Bin Fill Level"
          subtitle="Container Capacity (%)"
          data={chartData}
          dataKey="waste_fill_pct"
          unit="%"
          color="#319795"
          gradientId="vibrantWasteGrad"
        />
      </div>
    </section>
  );
}
