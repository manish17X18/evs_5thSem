import React from 'react';
import { Download, Leaf, MapPin, Wifi, WifiOff } from 'lucide-react';

const NODE_OPTIONS = [
  { value: 'all', label: 'All Nodes (Campus Average)' },
  { value: 'node-1', label: 'Node-01: Main Gate' },
  { value: 'node-2', label: 'Node-02: Academic Block' },
  { value: 'node-3', label: 'Node-03: Cafeteria & Hostel' },
];

export default function HeaderBar({
  selectedNode,
  onSelectNode,
  isConnected,
  lastUpdated,
  onExportCSV,
}) {
  const formattedTime = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '--:--:--';

  return (
    <header className="sticky top-0 z-30 border-b border-[#163829] bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] text-[#FAF9F6] shadow-sm">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Brand & Title */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#74C69D]/40 bg-[#1B4332]/70 text-[#B7E4C7]">
            <Leaf className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base font-semibold tracking-tight text-[#FAF9F6] sm:text-lg">
                Smart Environmental Monitoring Dashboard
              </h1>
              <span className="hidden rounded-md border border-[#74C69D]/40 bg-[#1B4332]/60 px-2 py-0.5 font-mono text-[11px] font-medium text-[#D8F3DC] sm:inline-block">
                BCS506 Digital Twin
              </span>
            </div>
            <p className="text-xs text-[#D8F3DC]/85">
              Real-Time Virtual IoT Telemetry &amp; Sustainable Campus Analytics
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Node Filter Dropdown */}
          <div className="relative flex items-center">
            <MapPin className="pointer-events-none absolute left-2.5 h-4 w-4 text-[#B7E4C7]" />
            <select
              aria-label="Filter IoT Node"
              value={selectedNode}
              onChange={(e) => onSelectNode(e.target.value)}
              className="h-9 cursor-pointer rounded-lg border border-[#74C69D]/45 bg-[#1B4332]/80 pl-8 pr-7 text-xs font-medium text-[#FAF9F6] transition hover:border-[#95D5B2] focus:border-[#B7E4C7] focus:outline-none sm:text-sm"
            >
              {NODE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#1B4332] text-[#FAF9F6]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Live Latency Indicator */}
          <div
            className={`flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium tabular-nums ${
              isConnected
                ? 'border-[#74C69D]/50 bg-[#1B4332]/75 text-[#D8F3DC]'
                : 'border-[#FEB2B2]/60 bg-[#742A2A]/80 text-[#FED7D7]'
            }`}
            title={`Last packet received at ${formattedTime}`}
          >
            {isConnected ? (
              <>
                <span className="h-2 w-2 rounded-full bg-[#74C69D]" />
                <Wifi className="h-3.5 w-3.5 text-[#B7E4C7]" />
                <span>Live &bull; &lt; 5s sync</span>
                <span className="hidden font-mono text-[11px] text-[#B7E4C7] xl:inline">
                  ({formattedTime})
                </span>
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-[#FEB2B2]" />
                <span>Disconnected</span>
              </>
            )}
          </div>

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#74C69D]/45 bg-[#1B4332]/80 px-3.5 text-xs font-medium text-[#FAF9F6] transition hover:bg-[#1B4332] focus:outline-none sm:text-sm"
          >
            <Download className="h-4 w-4 text-[#B7E4C7]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>
    </header>
  );
}
