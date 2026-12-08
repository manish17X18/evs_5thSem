/**
 * Exact Normalization, Sustainability Index Formulas, and Threshold Alert Rules.
 */

export const DEFAULT_WEIGHTS = {
  air: 0.3,
  noise: 0.2,
  energy: 0.25,
  waste: 0.25,
};

export const THRESHOLDS = {
  pm25: { warning: 75, critical: 115, unit: 'µg/m³', label: '> 75 µg/m³' },
  gas_ppm: { warning: 800, critical: 1000, unit: 'ppm', label: '> 800 ppm' },
  noise_db: { warning: 70, critical: 82, unit: 'dB', label: '> 70 dB' },
  energy_kwh: { warning: 28, critical: 33, unit: 'kWh', label: '> 28 kWh' },
  waste_fill_pct: { warning: 85, critical: 92, unit: '%', label: '> 85%' },
};

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function round2(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Compute domain scores (0-100) and overall Sustainability Index from raw readings.
 */
export function computeScores(readings, weights = DEFAULT_WEIGHTS) {
  const airScore = clamp(100 - (readings.pm25 / 150) * 100, 0, 100);
  const noiseScore = clamp(100 - ((readings.noise_db - 40) / 60) * 100, 0, 100);
  const energyScore = clamp(100 - ((readings.energy_kwh - 5) / 35) * 100, 0, 100);
  const wasteScore = clamp(100 - readings.waste_fill_pct, 0, 100);

  const sustainabilityIndex =
    weights.air * airScore +
    weights.noise * noiseScore +
    weights.energy * energyScore +
    weights.waste * wasteScore;

  return {
    airScore: round2(airScore),
    noiseScore: round2(noiseScore),
    energyScore: round2(energyScore),
    wasteScore: round2(wasteScore),
    sustainabilityIndex: round2(clamp(sustainabilityIndex, 0, 100)),
  };
}

/**
 * Evaluate threshold alert rules for a node's current readings.
 * Includes explicit parameter and threshold metadata for UI display & deduplication.
 */
export function evaluateAlerts(nodeId, nodeName, readings, timestamp, thresholds = THRESHOLDS) {
  const alerts = [];
  const makeId = (param) =>
    `${nodeId}-${param}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const pmT = thresholds.pm25 || THRESHOLDS.pm25;
  const gasT = thresholds.gas_ppm || THRESHOLDS.gas_ppm;
  const noiseT = thresholds.noise_db || THRESHOLDS.noise_db;
  const energyT = thresholds.energy_kwh || THRESHOLDS.energy_kwh;
  const wasteT = thresholds.waste_fill_pct || THRESHOLDS.waste_fill_pct;

  // Air: pm25 or gas_ppm
  if (readings.pm25 > pmT.warning || readings.gas_ppm > gasT.warning) {
    const pmBreach = readings.pm25 > pmT.warning;
    const severity =
      readings.pm25 > pmT.critical || readings.gas_ppm > gasT.critical
        ? 'critical'
        : 'warning';
    const parts = [];
    if (pmBreach) parts.push(`PM2.5 at ${readings.pm25.toFixed(1)} µg/m³`);
    if (readings.gas_ppm > gasT.warning) {
      parts.push(`Gas/VOC at ${readings.gas_ppm.toFixed(0)} ppm`);
    }

    alerts.push({
      id: makeId('air'),
      dedupKey: `${nodeId}:air`,
      nodeId,
      nodeName,
      domain: 'Air Quality',
      parameter: pmBreach ? 'PM2.5' : 'Gas / VOC',
      severity,
      message: `Air pollutant threshold exceeded: ${parts.join(' & ')}`,
      value: pmBreach
        ? `${readings.pm25.toFixed(1)} µg/m³`
        : `${readings.gas_ppm.toFixed(0)} ppm`,
      threshold: pmBreach ? `> ${pmT.warning} µg/m³` : `> ${gasT.warning} ppm`,
      timestamp,
    });
  }

  // Noise
  if (readings.noise_db > noiseT.warning) {
    const severity = readings.noise_db > noiseT.critical ? 'critical' : 'warning';
    alerts.push({
      id: makeId('noise'),
      dedupKey: `${nodeId}:noise`,
      nodeId,
      nodeName,
      domain: 'Noise Level',
      parameter: 'Ambient Noise',
      severity,
      message: `Ambient noise exceeded ${noiseT.warning} dB threshold (${readings.noise_db.toFixed(1)} dB)`,
      value: `${readings.noise_db.toFixed(1)} dB`,
      threshold: `> ${noiseT.warning} dB`,
      timestamp,
    });
  }

  // Energy
  if (readings.energy_kwh > energyT.warning) {
    const severity =
      readings.energy_kwh > energyT.critical ? 'critical' : 'warning';
    alerts.push({
      id: makeId('energy'),
      dedupKey: `${nodeId}:energy`,
      nodeId,
      nodeName,
      domain: 'Energy Load',
      parameter: 'Power Load',
      severity,
      message: `High power draw detected above ${energyT.warning} kWh (${readings.energy_kwh.toFixed(1)} kWh)`,
      value: `${readings.energy_kwh.toFixed(1)} kWh`,
      threshold: `> ${energyT.warning} kWh`,
      timestamp,
    });
  }

  // Waste
  if (readings.waste_fill_pct > wasteT.warning) {
    const severity =
      readings.waste_fill_pct >= wasteT.critical ? 'critical' : 'warning';
    alerts.push({
      id: makeId('waste'),
      dedupKey: `${nodeId}:waste`,
      nodeId,
      nodeName,
      domain: 'Waste Bin',
      parameter: 'Bin Fill Level',
      severity,
      message: `Smart bin nearing capacity (>${wasteT.warning}%): ${readings.waste_fill_pct.toFixed(1)}% full`,
      value: `${readings.waste_fill_pct.toFixed(1)}%`,
      threshold: `> ${wasteT.warning}%`,
      timestamp,
    });
  }

  return alerts;
}
