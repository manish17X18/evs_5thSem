import React, { useState } from 'react';
import { CheckSquare, FileDown, FileText, Info } from 'lucide-react';
import { generateEnvironmentalPDF } from '../utils/pdfReport';

const PARAMETER_OPTIONS = [
  { key: 'pm25', label: 'PM2.5 (µg/m³)' },
  { key: 'pm10', label: 'PM10 (µg/m³)' },
  { key: 'gas_ppm', label: 'Gas / VOC (ppm)' },
  { key: 'noise_db', label: 'Noise Level (dB)' },
  { key: 'energy_kwh', label: 'Energy Usage (kWh)' },
  { key: 'waste_fill_pct', label: 'Waste Bin Fill (%)' },
];

export default function ReportsPage({
  latestNodes,
  historyMap,
  activeAlerts,
  alertHistory,
  activeRecommendations,
  recommendationHistory,
  weights,
}) {
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [periodLimit, setPeriodLimit] = useState('all');
  const [selectedParams, setSelectedParams] = useState(
    PARAMETER_OPTIONS.map((p) => p.key)
  );
  const [lastGeneratedAt, setLastGeneratedAt] = useState(null);

  const toggleParam = (key) => {
    setSelectedParams((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleGenerate = () => {
    generateEnvironmentalPDF({
      selectedLocation,
      periodLimit,
      selectedParams,
      latestNodes,
      historyMap,
      activeAlerts,
      alertHistory,
      activeRecommendations,
      recommendationHistory,
      weights,
    });
    setLastGeneratedAt(new Date().toLocaleTimeString());
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-[#1B4332]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                PDF Environmental Report Generator
              </h2>
              <p className="text-xs text-slate-500">
                Export structured campus sustainability reports with tables, trend charts, alerts &amp; recommendations
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={selectedParams.length === 0}
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <FileDown className="h-4 w-4" />
            <span>Generate PDF Report</span>
          </button>
        </div>

        {/* Configuration Options */}
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
          {/* Location Selection */}
          <div className="space-y-2">
            <label
              htmlFor="report-location"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              1. Campus Location
            </label>
            <select
              id="report-location"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-800 focus:border-[#1B4332] focus:outline-none"
            >
              <option value="all">All Campus Locations (3 Nodes)</option>
              <option value="node-1">Node-01: Main Gate</option>
              <option value="node-2">Node-02: Academic Block</option>
              <option value="node-3">Node-03: Cafeteria &amp; Hostel</option>
            </select>
          </div>

          {/* Reporting Period */}
          <div className="space-y-2">
            <label
              htmlFor="report-period"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              2. Reporting Period
            </label>
            <select
              id="report-period"
              value={periodLimit}
              onChange={(e) => setPeriodLimit(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3 text-xs font-medium text-slate-800 focus:border-[#1B4332] focus:outline-none"
            >
              <option value="all">Full Session Buffer (up to 100 readings/node)</option>
              <option value="50">Last 50 Readings per Node</option>
              <option value="25">Last 25 Readings per Node</option>
            </select>
          </div>

          {/* Parameters */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              3. Environmental Parameters
            </span>
            <div className="grid grid-cols-2 gap-2">
              {PARAMETER_OPTIONS.map((p) => {
                const checked = selectedParams.includes(p.key);
                return (
                  <label
                    key={p.key}
                    className={`flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs transition ${
                      checked
                        ? 'border-[#1B4332]/40 bg-emerald-50 text-slate-900'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleParam(p.key)}
                      className="accent-[#1B4332]"
                    />
                    <span>{p.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Report Contents Preview */}
        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-800">
            <CheckSquare className="h-4 w-4 text-[#1B4332]" />
            <span>Included Report Sections</span>
          </div>
          <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-3">
            <span>1. Project Title, Timestamp &amp; Simulation Notice</span>
            <span>2. Executive Summary</span>
            <span>3. Campus Environmental Health Overview</span>
            <span>4. Location-Wise Readings (with Units)</span>
            <span>5. Parameter Comparisons (Min / Avg / Max)</span>
            <span>6. Historical Sustainability Trend Chart</span>
            <span>7. Alert Summary (Active &amp; Resolved)</span>
            <span>8. Environmental Recommendations</span>
            <span>9. Conclusion &amp; Suggested Improvements</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5" />
            All generated reports clearly label readings as virtual IoT simulation telemetry.
          </span>
          {lastGeneratedAt && (
            <span className="font-medium text-emerald-700">
              Last PDF downloaded at {lastGeneratedAt}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
