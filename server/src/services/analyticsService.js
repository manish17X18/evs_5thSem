import { round2 } from '../scoring.js';

export const ANALYTICS_PARAMETERS = [
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', higherIsWorse: true },
  { key: 'pm10', label: 'PM10', unit: 'µg/m³', higherIsWorse: true },
  { key: 'gas_ppm', label: 'Gas / VOC', unit: 'ppm', higherIsWorse: true },
  { key: 'noise_db', label: 'Noise Level', unit: 'dB', higherIsWorse: true },
  { key: 'energy_kwh', label: 'Energy Usage', unit: 'kWh', higherIsWorse: true },
  { key: 'waste_fill_pct', label: 'Waste Fill', unit: '%', higherIsWorse: true },
];

function computeParamStats(readings, key) {
  if (!readings || readings.length === 0) {
    return { min: 0, max: 0, avg: 0, latest: 0, pctChange: 0, count: 0 };
  }

  let min = Infinity;
  let max = -Infinity;
  let sum = 0;

  for (const r of readings) {
    const val = Number(r[key]);
    if (Number.isFinite(val)) {
      if (val < min) min = val;
      if (val > max) max = val;
      sum += val;
    }
  }

  const count = readings.length;
  const avg = sum / count;
  const latest = Number(readings[count - 1][key]) || 0;

  // Compare second half vs first half of buffered readings
  let pctChange = 0;
  if (count >= 4) {
    const mid = Math.floor(count / 2);
    const firstHalf = readings.slice(0, mid);
    const secondHalf = readings.slice(mid);
    const firstAvg =
      firstHalf.reduce((acc, r) => acc + (Number(r[key]) || 0), 0) / firstHalf.length;
    const secondAvg =
      secondHalf.reduce((acc, r) => acc + (Number(r[key]) || 0), 0) / secondHalf.length;
    if (firstAvg > 0) {
      pctChange = ((secondAvg - firstAvg) / firstAvg) * 100;
    }
  }

  return {
    min: round2(min === Infinity ? 0 : min),
    max: round2(max === -Infinity ? 0 : max),
    avg: round2(avg),
    latest: round2(latest),
    pctChange: round2(pctChange),
    count,
  };
}

/**
 * Compute historical analytics & multi-location comparisons strictly from ringBuffer.
 */
export function buildAnalyticsReport(ringBuffer, timeframe = 'hourly') {
  const allHistory = ringBuffer.getAllHistory(100);
  const nodeIds = Object.keys(allHistory);

  // Determine actual time span in buffer
  let minTs = Infinity;
  let maxTs = -Infinity;
  let totalSamples = 0;

  for (const list of Object.values(allHistory)) {
    totalSamples += list.length;
    for (const item of list) {
      const t = new Date(item.timestamp).getTime();
      if (t < minTs) minTs = t;
      if (t > maxTs) maxTs = t;
    }
  }

  const spanMinutes =
    minTs !== Infinity && maxTs !== -Infinity
      ? round2((maxTs - minTs) / 60000)
      : 0;

  const viewAvailability = {
    hourly: {
      available: totalSamples > 0,
      reason:
        totalSamples > 0
          ? `Showing ${totalSamples} simulated readings across ${spanMinutes} min in the bounded ring buffer.`
          : 'No telemetry samples recorded yet.',
    },
    daily: {
      available: spanMinutes >= 1440,
      reason:
        spanMinutes >= 1440
          ? 'Full 24-hour dataset available.'
          : `Insufficient historical data for Daily view: in-memory ring buffer currently spans ${spanMinutes} minutes (max 100 readings/node). Persistent multi-day storage is required for 24h aggregation.`,
    },
    weekly: {
      available: spanMinutes >= 10080,
      reason:
        spanMinutes >= 10080
          ? 'Full 7-day dataset available.'
          : `Insufficient historical data for Weekly view: in-memory ring buffer currently spans ${spanMinutes} minutes (max 100 readings/node). Persistent multi-week storage is required for 7-day aggregation.`,
    },
  };

  const locations = {};
  for (const nodeId of nodeIds) {
    const list = allHistory[nodeId] || [];
    const nodeName = list[list.length - 1]?.nodeName || nodeId;
    const params = {};
    for (const p of ANALYTICS_PARAMETERS) {
      params[p.key] = computeParamStats(list, p.key);
    }
    const indexStats = computeParamStats(list, 'sustainabilityIndex');
    locations[nodeId] = {
      nodeId,
      nodeName,
      sampleCount: list.length,
      sustainabilityIndex: indexStats,
      parameters: params,
    };
  }

  // Identify worst-performing location per parameter (highest average)
  const worstByParameter = {};
  for (const p of ANALYTICS_PARAMETERS) {
    let worst = null;
    for (const loc of Object.values(locations)) {
      const stat = loc.parameters[p.key];
      if (!worst || stat.avg > worst.avg) {
        worst = {
          nodeId: loc.nodeId,
          nodeName: loc.nodeName,
          parameter: p.label,
          unit: p.unit,
          avg: stat.avg,
          max: stat.max,
        };
      }
    }
    if (worst) worstByParameter[p.key] = worst;
  }

  // Improvements & Deteriorations summary across locations
  const improvements = [];
  const deteriorations = [];
  for (const loc of Object.values(locations)) {
    const idxChange = loc.sustainabilityIndex.pctChange;
    if (idxChange >= 1.5) {
      improvements.push({
        nodeId: loc.nodeId,
        nodeName: loc.nodeName,
        metric: 'Sustainability Index',
        pctChange: idxChange,
        detail: `${loc.nodeName} sustainability index improved by +${idxChange}% over the recent buffer window.`,
      });
    } else if (idxChange <= -1.5) {
      deteriorations.push({
        nodeId: loc.nodeId,
        nodeName: loc.nodeName,
        metric: 'Sustainability Index',
        pctChange: idxChange,
        detail: `${loc.nodeName} sustainability index declined by ${idxChange}% over the recent buffer window.`,
      });
    }
  }

  return {
    timeframe,
    isSimulated: true,
    dataNotice:
      'All metrics are computed from virtual IoT sensor telemetry stored in the bounded in-memory ring buffer (100 readings/node).',
    spanMinutes,
    viewAvailability,
    locations,
    worstByParameter,
    summary: {
      improvements,
      deteriorations,
    },
    generatedAt: new Date().toISOString(),
  };
}
