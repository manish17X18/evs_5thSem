/**
 * Exact Normalization, Sustainability Index Formulas, and Threshold Alert Rules.
 */

export const DEFAULT_WEIGHTS = {
  air: 0.3,
  noise: 0.2,
  energy: 0.25,
  waste: 0.25,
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
 * Returns an array of alert objects for every breached threshold.
 */
export function evaluateAlerts(nodeId, nodeName, readings, timestamp) {
  const alerts = [];
  const makeId = (domain) =>
    `${nodeId}-${domain}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  // Air: pm25 > 75 ug/m3 or gas_ppm > 800 ppm
  if (readings.pm25 > 75 || readings.gas_ppm > 800) {
    const pmBreach = readings.pm25 > 75;
    const severity =
      readings.pm25 > 115 || readings.gas_ppm > 1000 ? 'critical' : 'warning';
    const parts = [];
    if (pmBreach) parts.push(`PM2.5 at ${readings.pm25.toFixed(1)} µg/m³`);
    if (readings.gas_ppm > 800) parts.push(`Gas/VOC at ${readings.gas_ppm.toFixed(0)} ppm`);

    alerts.push({
      id: makeId('air'),
      nodeId,
      nodeName,
      domain: 'Air Quality',
      severity,
      message: `Air pollutant threshold exceeded: ${parts.join(' & ')}`,
      value: pmBreach
        ? `${readings.pm25.toFixed(1)} µg/m³`
        : `${readings.gas_ppm.toFixed(0)} ppm`,
      timestamp,
    });
  }

  // Noise: noise_db > 70 dB
  if (readings.noise_db > 70) {
    const severity = readings.noise_db > 82 ? 'critical' : 'warning';
    alerts.push({
      id: makeId('noise'),
      nodeId,
      nodeName,
      domain: 'Noise Level',
      severity,
      message: `Ambient noise exceeded 70 dB threshold (${readings.noise_db.toFixed(1)} dB)`,
      value: `${readings.noise_db.toFixed(1)} dB`,
      timestamp,
    });
  }

  // Energy: energy_kwh > 28 kWh
  if (readings.energy_kwh > 28) {
    const severity = readings.energy_kwh > 33 ? 'critical' : 'warning';
    alerts.push({
      id: makeId('energy'),
      nodeId,
      nodeName,
      domain: 'Energy Load',
      severity,
      message: `High power draw detected above 28 kWh (${readings.energy_kwh.toFixed(1)} kWh)`,
      value: `${readings.energy_kwh.toFixed(1)} kWh`,
      timestamp,
    });
  }

  // Waste: waste_fill_pct > 85 %
  if (readings.waste_fill_pct > 85) {
    const severity = readings.waste_fill_pct >= 92 ? 'critical' : 'warning';
    alerts.push({
      id: makeId('waste'),
      nodeId,
      nodeName,
      domain: 'Waste Bin',
      severity,
      message: `Smart bin nearing capacity (>85%): ${readings.waste_fill_pct.toFixed(1)}% full`,
      value: `${readings.waste_fill_pct.toFixed(1)}%`,
      timestamp,
    });
  }

  return alerts;
}
