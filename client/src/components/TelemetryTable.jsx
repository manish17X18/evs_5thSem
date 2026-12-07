import React from 'react';
import { Database } from 'lucide-react';
import { calculateWeightedIndex, getStatusInfo } from '../utils/scoring';

export default function TelemetryTable({ packets, weights }) {
  return (
    <div className="flex h-full flex-col rounded-xl border border-[#E2DDD2] bg-[#FBF9F5] p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[#2D6A4F]" />
          <h3 className="text-sm font-semibold text-[#1C1917]">Live Telemetry Log</h3>
        </div>
        <span className="text-xs text-[#57534E]">Ring buffer: 100 readings/node</span>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-auto" style={{ maxHeight: '340px' }}>
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead className="sticky top-0 border-b border-[#E2DDD2] bg-[#F0ECE1] text-[11px] uppercase tracking-wider text-[#57534E]">
            <tr>
              <th className="px-2.5 py-2.5 font-semibold">Node</th>
              <th className="px-2 py-2.5 font-semibold">Time</th>
              <th className="px-2 py-2.5 font-semibold">PM2.5</th>
              <th className="px-2 py-2.5 font-semibold">PM10</th>
              <th className="px-2 py-2.5 font-semibold">Gas</th>
              <th className="px-2 py-2.5 font-semibold">Noise</th>
              <th className="px-2 py-2.5 font-semibold">Energy</th>
              <th className="px-2 py-2.5 font-semibold">Waste</th>
              <th className="px-2.5 py-2.5 text-right font-semibold">Index</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EAE6DC] font-mono text-[12px] tabular-nums">
            {packets.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center font-sans text-[#57534E]">
                  Waiting for telemetry packets...
                </td>
              </tr>
            ) : (
              packets.map((row, idx) => {
                const dynamicIndex = calculateWeightedIndex(row.scores, weights);
                const status = getStatusInfo(dynamicIndex);
                const timeStr = new Date(row.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                });

                return (
                  <tr
                    key={`${row.nodeId}-${row.timestamp}-${idx}`}
                    className="transition hover:bg-[#F3F0E8]"
                  >
                    <td className="px-2.5 py-2 font-sans font-medium text-[#1C1917]">
                      {row.nodeName}
                    </td>
                    <td className="px-2 py-2 text-[#57534E]">{timeStr}</td>
                    <td
                      className={`px-2 py-2 ${
                        row.pm25 > 75 ? 'font-bold text-[#C53030]' : 'text-[#1E4E8C]'
                      }`}
                    >
                      {row.pm25.toFixed(1)}
                    </td>
                    <td className="px-2 py-2 text-[#1C1917]">{row.pm10.toFixed(1)}</td>
                    <td
                      className={`px-2 py-2 ${
                        row.gas_ppm > 800 ? 'font-bold text-[#C53030]' : 'text-[#1C1917]'
                      }`}
                    >
                      {row.gas_ppm.toFixed(0)}
                    </td>
                    <td
                      className={`px-2 py-2 ${
                        row.noise_db > 70 ? 'font-bold text-[#C05621]' : 'text-[#9C4221]'
                      }`}
                    >
                      {row.noise_db.toFixed(1)} dB
                    </td>
                    <td
                      className={`px-2 py-2 ${
                        row.energy_kwh > 28 ? 'font-bold text-[#6B46C1]' : 'text-[#553C9A]'
                      }`}
                    >
                      {row.energy_kwh.toFixed(1)}
                    </td>
                    <td
                      className={`px-2 py-2 ${
                        row.waste_fill_pct > 85 ? 'font-bold text-[#C53030]' : 'text-[#234E52]'
                      }`}
                    >
                      {row.waste_fill_pct.toFixed(1)}%
                    </td>
                    <td className="px-2.5 py-2 text-right">
                      <span
                        className={`inline-block rounded border px-1.5 py-0.5 text-[11px] font-semibold ${status.badgeClass}`}
                      >
                        {Math.round(dynamicIndex)}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
