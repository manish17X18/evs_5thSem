import React, { useEffect, useState } from 'react';
import { Activity, AlertCircle, CheckCircle2, Cpu, HeartPulse, Info, Wifi } from 'lucide-react';

const API_BASE = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

export default function SystemHealthPage({ isConnected, lastUpdated }) {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(null);
  const [latencyMs, setLatencyMs] = useState(null);

  useEffect(() => {
    let active = true;
    async function poll() {
      const start = performance.now();
      try {
        const res = await fetch(`${API_BASE}/api/health`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (active) {
          setHealth(data);
          setLatencyMs(Math.round(performance.now() - start));
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Backend API unreachable');
        }
      }
    }
    poll();
    const timer = setInterval(poll, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2.5">
          <HeartPulse className="h-5 w-5 text-[#1B4332]" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              System Health &amp; Diagnostics
            </h2>
            <p className="text-xs text-slate-500">
              Live status of the Express API, Socket.IO transport, and Virtual IoT Simulator
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Hybrid Telemetry Notice:</strong> Air Quality (PM2.5 &amp; PM10) and Ambient
            Temperature (used for the Energy HVAC model) are fetched live from{' '}
            <strong>Open-Meteo API</strong> (
            {health?.airQualityApi?.status === 'live'
              ? `Live: PM2.5 ${health.airQualityApi.pm25} µg/m³, PM10 ${health.airQualityApi.pm10} µg/m³, Temp ${health.airQualityApi.temperatureC}°C`
              : 'Fallback simulated mode'}
            ), while Noise (or Live Browser Mic) and Waste are simulated by the Node.js Digital Twin.
          </span>
        </div>

        {error && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
            <AlertCircle className="h-4 w-4" />
            <span>API Error: {error}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Backend API */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">Backend API</span>
            <Activity className="h-4 w-4 text-slate-600" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            {health?.status === 'ok' && !error ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-700" />
            )}
            <span className="text-lg font-bold text-slate-900">
              {error ? 'Degraded' : health?.status === 'ok' ? 'Healthy (200 OK)' : 'Checking...'}
            </span>
          </div>
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
            Latency: {latencyMs !== null ? `${latencyMs} ms` : '—'} &bull; Uptime:{' '}
            {health?.uptimeSeconds ?? '—'}s
          </p>
        </div>

        {/* Socket.IO */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">Socket.IO</span>
            <Wifi className="h-4 w-4 text-slate-600" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            {isConnected ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-700" />
            )}
            <span className="text-lg font-bold text-slate-900">
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
            Active Clients: {health?.connectedClients ?? '—'}
          </p>
        </div>

        {/* Virtual Simulator */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Virtual Simulator
            </span>
            <Cpu className="h-4 w-4 text-slate-600" />
          </div>
          <div className="mt-2 text-lg font-bold capitalize text-slate-900">
            {health?.simulatorStatus || '—'}
          </div>
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
            Tick Interval: {health?.tickIntervalMs ?? '—'} ms &bull; Nodes:{' '}
            {health?.nodesCount ?? 3}
          </p>
        </div>

        {/* Last Telemetry */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-slate-500">
              Last Telemetry Tick
            </span>
            <HeartPulse className="h-4 w-4 text-slate-600" />
          </div>
          <div className="mt-2 font-mono text-base font-bold tabular-nums text-slate-900">
            {lastUpdated ? new Date(lastUpdated).toLocaleTimeString() : '—'}
          </div>
          <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
            Ring Buffer: {health?.bufferCapacityPerNode ?? 100} readings/node
          </p>
        </div>
      </div>
    </div>
  );
}
