import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Map as MapIcon,
  MapPin,
  Trash2,
  Volume2,
  Wind,
  Zap,
} from 'lucide-react';
import { calculateWeightedIndex, getStatusInfo } from '../utils/scoring';

const SCHEMATIC_POSITIONS = {
  'node-1': { x: 170, y: 315, label: 'Main Gate', sub: 'Perimeter & Traffic' },
  'node-2': { x: 430, y: 155, label: 'Academic Block', sub: 'Classrooms & Labs' },
  'node-3': { x: 675, y: 270, label: 'Cafeteria & Hostel', sub: 'Dining & Residential' },
};

function getMarkerHex(score) {
  if (score >= 80) return { fill: '#15803D', ring: '#BBF7D0', text: 'Good' };
  if (score >= 60) return { fill: '#CA8A04', ring: '#FEF08A', text: 'Moderate' };
  if (score >= 40) return { fill: '#EA580C', ring: '#FED7AA', text: 'Poor' };
  return { fill: '#DC2626', ring: '#FECACA', text: 'Critical' };
}

export default function CampusMapPage({
  nodes,
  alerts,
  weights,
  selectedNode,
  onSelectNode,
  onReturnToOverview,
}) {
  const [inspectedNodeId, setInspectedNodeId] = useState(
    selectedNode !== 'all' ? selectedNode : 'node-1'
  );

  const inspectedNode = useMemo(
    () => nodes.find((n) => n.nodeId === inspectedNodeId) || nodes[0] || null,
    [nodes, inspectedNodeId]
  );

  const inspectedAlerts = useMemo(
    () =>
      alerts.filter(
        (a) => a.nodeId === inspectedNodeId && a.status !== 'Resolved'
      ),
    [alerts, inspectedNodeId]
  );

  const inspectedScore = inspectedNode
    ? calculateWeightedIndex(inspectedNode.scores, weights)
    : 0;
  const inspectedStatus = getStatusInfo(inspectedScore);

  const handleMarkerClick = (nodeId) => {
    setInspectedNodeId(nodeId);
    onSelectNode(nodeId);
  };

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-[#1B4332]">
            <MapIcon className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Interactive Schematic Campus Map
            </h2>
            <p className="text-xs text-slate-500">
              Virtual IoT node topology &mdash; schematic representation (not GPS coordinates)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onReturnToOverview}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Campus Overview</span>
        </button>
      </div>

      {/* Main Grid: Schematic Map + Location Detail Panel */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Schematic Map Canvas */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Campus Zones &amp; Live Node Status
            </span>
            {/* Legend */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" /> Good (&ge;80)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#CA8A04]" /> Moderate (60–79)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C]" /> Poor (40–59)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" /> Critical (&lt;40)
              </span>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
            <svg
              viewBox="0 0 820 420"
              className="h-auto w-full select-none"
              role="img"
              aria-label="Schematic Campus Environmental Monitoring Map"
            >
              {/* Campus Ground & Green Belts */}
              <rect x="0" y="0" width="820" height="420" fill="#F8FAFC" />
              <rect x="24" y="24" width="772" height="372" rx="16" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1.5" />

              {/* Green Lawn Zones */}
              <rect x="52" y="54" width="210" height="145" rx="12" fill="#ECFDF5" stroke="#A7F3D0" />
              <text x="157" y="130" textAnchor="middle" fill="#065F46" fontSize="12" fontWeight="600">
                Botanical &amp; Green Belt
              </text>

              {/* Academic Complex Footprint */}
              <rect x="305" y="58" width="250" height="150" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
              <text x="430" y="96" textAnchor="middle" fill="#334155" fontSize="13" fontWeight="700">
                ACADEMIC COMPLEX
              </text>

              {/* Cafeteria & Hostel Footprint */}
              <rect x="585" y="165" width="180" height="175" rx="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
              <text x="675" y="205" textAnchor="middle" fill="#334155" fontSize="12" fontWeight="700">
                CAFETERIA &amp; HOSTEL
              </text>

              {/* Main Road & Campus Walkways */}
              <path
                d="M 40 355 L 780 355"
                stroke="#CBD5E1"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d="M 40 355 L 780 355"
                stroke="#94A3B8"
                strokeWidth="1.5"
                strokeDasharray="8 6"
              />
              <text x="410" y="382" textAnchor="middle" fill="#475569" fontSize="11" fontWeight="600">
                MAIN ACCESS ROAD
              </text>

              {/* Connecting Internal Pathways */}
              <path
                d="M 170 315 L 170 250 L 430 250 L 430 155"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="6"
                strokeLinejoin="round"
              />
              <path
                d="M 430 250 L 675 250 L 675 270"
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="6"
                strokeLinejoin="round"
              />

              {/* Interactive Node Markers */}
              {nodes.map((node) => {
                const pos = SCHEMATIC_POSITIONS[node.nodeId];
                if (!pos) return null;
                const score = calculateWeightedIndex(node.scores, weights);
                const marker = getMarkerHex(score);
                const isInspected = inspectedNodeId === node.nodeId;
                const nodeAlertCount = alerts.filter(
                  (a) => a.nodeId === node.nodeId && a.status !== 'Resolved'
                ).length;

                return (
                  <g
                    key={node.nodeId}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onClick={() => handleMarkerClick(node.nodeId)}
                    className="cursor-pointer"
                  >
                    {/* Selection Halo */}
                    {isInspected && (
                      <circle
                        r="32"
                        fill="none"
                        stroke="#1B4332"
                        strokeWidth="2.5"
                        strokeDasharray="4 3"
                      />
                    )}

                    {/* Status Ring */}
                    <circle r="24" fill={marker.ring} />
                    <circle r="18" fill={marker.fill} stroke="#FFFFFF" strokeWidth="2.5" />

                    {/* Score inside marker */}
                    <text
                      y="4"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="12"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {Math.round(score)}
                    </text>

                    {/* Alert Badge */}
                    {nodeAlertCount > 0 && (
                      <g transform="translate(16, -16)">
                        <circle r="9" fill="#B91C1C" stroke="#FFFFFF" strokeWidth="1.5" />
                        <text
                          y="3.5"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="10"
                          fontWeight="700"
                        >
                          {nodeAlertCount}
                        </text>
                      </g>
                    )}

                    {/* Label pill */}
                    <rect
                      x="-64"
                      y="28"
                      width="128"
                      height="24"
                      rx="6"
                      fill={isInspected ? '#1B4332' : '#FFFFFF'}
                      stroke={isInspected ? '#1B4332' : '#CBD5E1'}
                    />
                    <text
                      y="44"
                      textAnchor="middle"
                      fill={isInspected ? '#FFFFFF' : '#0F172A'}
                      fontSize="11"
                      fontWeight="600"
                    >
                      {pos.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Selected Location Detail Panel */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          {inspectedNode ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#1B4332]" />
                    <span className="font-mono text-xs font-semibold uppercase text-slate-500">
                      {inspectedNode.nodeId}
                    </span>
                  </div>
                  <h3 className="mt-0.5 text-lg font-semibold text-slate-900">
                    {inspectedNode.nodeName}
                  </h3>
                  <p className="text-xs text-slate-500">{inspectedNode.zone}</p>
                </div>

                <div className="text-right">
                  <span
                    className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${inspectedStatus.badgeClass}`}
                  >
                    {inspectedStatus.label}
                  </span>
                  <div
                    className={`mt-1 font-mono text-2xl font-bold tabular-nums ${inspectedStatus.textColor}`}
                  >
                    {Math.round(inspectedScore)}
                    <span className="text-xs font-normal text-slate-400">/100</span>
                  </div>
                </div>
              </div>

              {/* Current Readings Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <Wind className="h-3.5 w-3.5 text-sky-700" />
                    Air Quality
                  </div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {inspectedNode.pm25.toFixed(1)} µg/m³
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                    PM10: {inspectedNode.pm10.toFixed(1)} &bull; Gas: {inspectedNode.gas_ppm.toFixed(0)} ppm
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <Volume2 className="h-3.5 w-3.5 text-amber-700" />
                    Noise Level
                  </div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {inspectedNode.noise_db.toFixed(1)} dB
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Score: {Math.round(inspectedNode.scores.noiseScore)}/100
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <Zap className="h-3.5 w-3.5 text-indigo-700" />
                    Energy Usage
                  </div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {inspectedNode.energy_kwh.toFixed(1)} kWh
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Score: {Math.round(inspectedNode.scores.energyScore)}/100
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <Trash2 className="h-3.5 w-3.5 text-emerald-700" />
                    Waste Fill
                  </div>
                  <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-900">
                    {inspectedNode.waste_fill_pct.toFixed(1)}%
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    Score: {Math.round(inspectedNode.scores.wasteScore)}/100
                  </div>
                </div>
              </div>

              {/* Active Alerts for this Location */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active Alerts at {inspectedNode.nodeName}
                </h4>
                {inspectedAlerts.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    No active threshold breaches at this location.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {inspectedAlerts.map((alert) => (
                      <div
                        key={alert.id}
                        className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-900"
                      >
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                        <div>
                          <div className="font-semibold">
                            {alert.domain} ({alert.severity}) &mdash; {alert.value}
                          </div>
                          <div className="text-[11px] text-red-800">{alert.message}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-slate-500">
              Waiting for location telemetry...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
