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
  return Math.round(valueOrZero(val) * 100) / 100;
}

function valueOrZero(v) {
  return Number.isFinite(v) ? v : 0;
}

/**
 * Format node ID + name consistently for alert badges and labels.
 * Example: node-3 + "Cafeteria & Hostel" -> "Node-03: Cafeteria & Hostel"
 */
export function formatNodeLabel(nodeId, nodeName) {
  if (!nodeId) return nodeName || 'Unknown Node';
  const match = String(nodeId).match(/node-(\d+)/i);
  if (match) {
    const padded = match[1].padStart(2, '0');
    return `Node-${padded}: ${nodeName}`;
  }
  return `${nodeId}: ${nodeName}`;
}

/**
 * Recompute Sustainability Index dynamically using user-adjusted UI weights.
 * Automatically normalizes weights if their sum differs from 1.0 so the index remains 0-100.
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
 * Rich matte status classification for Sustainability Index:
 * Optimal >= 80 (#1B4332 / #2D6A4F), Moderate 60-79 (#C05621 / #DD6B20), Critical < 60 (#C53030)
 */
export function getStatusInfo(indexValue) {
  if (indexValue >= 80) {
    return {
      label: 'Optimal',
      badgeClass: 'bg-[#2D6A4F] text-[#FAF9F6] border-[#1B4332]',
      strokeColor: '#2D6A4F',
      textColor: 'text-[#1B4332]',
    };
  }
  if (indexValue >= 60) {
    return {
      label: 'Moderate',
      badgeClass: 'bg-[#DD6B20] text-[#FAF9F6] border-[#C05621]',
      strokeColor: '#DD6B20',
      textColor: 'text-[#9C4221]',
    };
  }
  return {
    label: 'Critical',
    badgeClass: 'bg-[#C53030] text-[#FAF9F6] border-[#9B2C2C]',
    strokeColor: '#C53030',
    textColor: 'text-[#C53030]',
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
