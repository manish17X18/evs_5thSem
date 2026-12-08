import React, { useEffect, useState } from 'react';
import { Database, Download } from 'lucide-react';
import { calculateWeightedIndex, getStatusInfo } from '../utils/scoring';

export default function TelemetryTable({
  historyMap,
  selectedNode,
  weights,
  onExportCSV,
}) {
  const [tableNode, setTableNode] = useState(selectedNode);

  useEffect(() => {
    setTableNode(selectedNode);
  }, [selectedNode]);

  const packets = React.useMemo(() => {
    if (tableNode !== 'all') {
      return [...(historyMap[tableNode] || [])].reverse().slice(0, 18);
    }
    const combined = Object.values(historyMap).flat();
    combined.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return combined.slice(0, 18);
  }, [historyMap, tableNode]);

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-[#1B4332]" />
          <h3 className="text-sm font-semibold text-slate-900">Live Telemetry Log</h3>
          <span className="hidden text-xs text-slate-500 sm:inline">
            (Ring buffer: 100/node)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter telemetry table by location"
            value={tableNode}
            onChange={(e) => setTableNode(e.target.value)}
            className="h-7 rounded border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-700 focus:border-[#1B4332] focus:outline-none"
          >
            <option value="all">All Locations</option>
            <option value="node-1">Main Gate</option>
            <option value="node-2">Academic Block</option>
            <option value="node-3">Cafeteria &amp; Hostel</option>
          </select>

          <button
            type="button"
            onClick={() => onExportCSV(tableNode)}
            className="inline-flex h-7 items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <Download className="h-3 w-3" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-auto" style={{ maxHeight: '340px' }}>
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-2.5 py-2 font-semibold">Location</th>
              <th className="px-2 py-2 font-semibold">Timestamp</th>
              <th className="px-2 py-2 font-semibold">PM2.5</th>
              <th className="px-2 py-2 font-semibold">PM10</th>
              <th className="px-2 py-2 font-semibold">Gas</th>
              <th className="px-2 py-2 font-semibold">Noise</th>
              <th className="px-2 py-2 font-semibold">Energy</th>
              <th className="px-2 py-2 font-semibold">Waste</th>
              <th className="px-2.5 py-2 text-right font-semibold">Index</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-mono text-[12px] tabular-nums">
            {packets.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center font-sans text-slate-500">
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
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-2.5 py-2 font-sans font-medium text-slate-900">
                      {row.nodeName}
                    </td>
                    <td className="px-2 py-2 text-slate-500">{timeStr}</td>
                    <td
                      className={`px-2 py-2 ${
                        row.pm25 > 75 ? 'font-bold text-red-700' : 'text-slate-700'
                      }`}
                    >
                      {row.pm25.toFixed(1)}
                    </td>
                    <td className="px-2 py-2 text-slate-700">{row.pm10.toFixed(1)}</td>
                    <td
                      className={`px-2 py-2 ${
                        row.gas_ppm > 800 ? 'font-bold text-red-700' : 'text-slate-700'
                      }`}
                    >
                      {row.gas_ppm.toFixed(0)}
                    </td>
                    <td
                      className={`px-2 py-2 ${
                        row.noise_db > 70 ? 'font-bold text-amber-700' : 'text-slate-700'
                      }`}
                    >
                      {row.noise_db.toFixed(1)} dB
                    </td>
                    <td
                      className={`px-2 py-2 ${
                        row.energy_kwh > 28 ? 'font-bold text-amber-700' : 'text-slate-700'
                      }`}
                    >
                      {row.energy_kwh.toFixed(1)}
                    </td>
                    <td
                      className={`px-2 py-2 ${
                        row.waste_fill_pct > 85 ? 'font-bold text-red-700' : 'text-slate-700'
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
