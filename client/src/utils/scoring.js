export const DEFAULT_WEIGHTS = {
  air: 0.3,
  noise: 0.2,
  energy: 0.25,
  waste: 0.25,
};

export function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

export function round2(val) {
  return Math.round((Number.isFinite(val) ? val : 0) * 100) / 100;
}

/**
 * Format node ID + name consistently for badges and headers.
 */
export function formatNodeLabel(nodeId, nodeName) {
  if (!nodeId) return nodeName || 'Unknown Location';
  const match = String(nodeId).match(/node-(\d+)/i);
  if (match) {
    const padded = match[1].padStart(2, '0');
    return `Node-${padded}: ${nodeName}`;
  }
  return `${nodeId}: ${nodeName}`;
}

/**
 * Recompute Sustainability Index dynamically using UI weights.
 */
export function calculateWeightedIndex(scores, weights = DEFAULT_WEIGHTS) {
  if (!scores) return 0;
  const totalWeight = weights.air + weights.noise + weights.energy + weights.waste;
  if (totalWeight <= 0) return 0;

  const raw =
    (weights.air * scores.airScore +
      weights.noise * scores.noiseScore +
      weights.energy * scores.energyScore +
      weights.waste * scores.wasteScore) /
    totalWeight;

  return round2(clamp(raw, 0, 100));
}

/**
 * Compute per-domain weighted contribution (points out of 100) to the Sustainability Index.
 */
export function calculateDomainContributions(scores, weights = DEFAULT_WEIGHTS) {
  if (!scores) {
    return { air: 0, noise: 0, energy: 0, waste: 0 };
  }
  const totalWeight = weights.air + weights.noise + weights.energy + weights.waste;
  if (totalWeight <= 0) {
    return { air: 0, noise: 0, energy: 0, waste: 0 };
  }
  return {
    air: round2((weights.air / totalWeight) * scores.airScore),
    noise: round2((weights.noise / totalWeight) * scores.noiseScore),
    energy: round2((weights.energy / totalWeight) * scores.energyScore),
    waste: round2((weights.waste / totalWeight) * scores.wasteScore),
  };
}

/**
 * Institutional status classification:
 * Good >= 80, Moderate 60-79, Poor 40-59, Critical < 40
 */
export function getStatusInfo(indexValue) {
  if (indexValue >= 80) {
    return {
      label: 'Good',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      strokeColor: '#15803D',
      textColor: 'text-emerald-700',
    };
  }
  if (indexValue >= 60) {
    return {
      label: 'Moderate',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      strokeColor: '#B45309',
      textColor: 'text-amber-700',
    };
  }
  if (indexValue >= 40) {
    return {
      label: 'Poor',
      badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
      strokeColor: '#C2410C',
      textColor: 'text-orange-700',
    };
  }
  return {
    label: 'Critical',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    strokeColor: '#B91C1C',
    textColor: 'text-red-700',
  };
}

/**
 * Aggregate an array of node packets into a single Campus Average packet.
 */
export function aggregateCampusAverage(nodes) {
  if (!nodes || nodes.length === 0) return null;
  const count = nodes.length;

  const sum = nodes.reduce(
    (acc, node) => {
      acc.pm25 += node.pm25;
      acc.pm10 += node.pm10;
      acc.gas_ppm += node.gas_ppm;
      acc.noise_db += node.noise_db;
      acc.energy_kwh += node.energy_kwh;
      acc.waste_fill_pct += node.waste_fill_pct;
      acc.airScore += node.scores.airScore;
      acc.noiseScore += node.scores.noiseScore;
      acc.energyScore += node.scores.energyScore;
      acc.wasteScore += node.scores.wasteScore;
      acc.sustainabilityIndex += node.sustainabilityIndex;
      return acc;
    },
    {
      pm25: 0,
      pm10: 0,
      gas_ppm: 0,
      noise_db: 0,
      energy_kwh: 0,
      waste_fill_pct: 0,
      airScore: 0,
      noiseScore: 0,
      energyScore: 0,
      wasteScore: 0,
      sustainabilityIndex: 0,
    }
  );

  return {
    nodeId: 'all',
    nodeName: 'All Nodes (Campus Average)',
    timestamp: nodes[0].timestamp,
    airSource: nodes.some((n) => n.airSource === 'Open-Meteo Live API')
      ? 'Open-Meteo Live API'
      : 'Simulated',
    energySource: nodes.some((n) => n.energySource === 'Weather + Schedule Model')
      ? 'Weather + Schedule Model'
      : 'Simulated',
    noiseSource: nodes.some((n) => n.noiseSource === 'Live Microphone')
      ? 'Live Microphone'
      : 'Schedule Profile',
    pm25: round2(sum.pm25 / count),
    pm10: round2(sum.pm10 / count),
    gas_ppm: round2(sum.gas_ppm / count),
    noise_db: round2(sum.noise_db / count),
    energy_kwh: round2(sum.energy_kwh / count),
    waste_fill_pct: round2(sum.waste_fill_pct / count),
    scores: {
      airScore: round2(sum.airScore / count),
      noiseScore: round2(sum.noiseScore / count),
      energyScore: round2(sum.energyScore / count),
      wasteScore: round2(sum.wasteScore / count),
      sustainabilityIndex: round2(sum.sustainabilityIndex / count),
    },
    sustainabilityIndex: round2(sum.sustainabilityIndex / count),
  };
}
