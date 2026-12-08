/**
 * Runtime Configuration & Sustainability Goals Service.
 * Validates and stores thresholds, simulator settings, location metadata, and targets.
 * Note: No authentication is claimed or enforced in this prototype.
 */
export class ConfigService {
  constructor() {
    this.thresholds = {
      pm25: { warning: 75, critical: 115, unit: 'µg/m³' },
      gas_ppm: { warning: 800, critical: 1000, unit: 'ppm' },
      noise_db: { warning: 70, critical: 82, unit: 'dB' },
      energy_kwh: { warning: 28, critical: 33, unit: 'kWh' },
      waste_fill_pct: { warning: 85, critical: 92, unit: '%' },
    };

    this.simulator = {
      tickIntervalMs: 3000,
      anomalyZThreshold: 2.2,
      running: true,
    };

    this.goals = {
      targetSustainabilityIndex: 75,
      maxPm25: 40,
      maxEnergyKwh: 18,
      maxWasteFillPct: 60,
    };
  }

  getThresholds() {
    return structuredClone(this.thresholds);
  }

  updateThresholds(next) {
    if (!next || typeof next !== 'object') {
      return { error: 'Invalid thresholds payload.' };
    }
    const updated = structuredClone(this.thresholds);
    for (const [key, limits] of Object.entries(next)) {
      if (!updated[key]) {
        return { error: `Unknown threshold parameter: ${key}` };
      }
      const w = Number(limits.warning);
      const c = Number(limits.critical);
      if (!Number.isFinite(w) || !Number.isFinite(c) || w <= 0 || c <= w) {
        return {
          error: `Invalid limits for ${key}: warning must be > 0 and critical must be > warning.`,
        };
      }
      updated[key] = { ...updated[key], warning: w, critical: c };
    }
    this.thresholds = updated;
    return { thresholds: this.getThresholds() };
  }

  getSimulatorConfig() {
    return { ...this.simulator };
  }

  updateSimulatorConfig(next) {
    if (!next || typeof next !== 'object') {
      return { error: 'Invalid simulator config payload.' };
    }
    const updated = { ...this.simulator };
    if (next.tickIntervalMs !== undefined) {
      const ms = Number(next.tickIntervalMs);
      if (!Number.isFinite(ms) || ms < 1000 || ms > 30000) {
        return { error: 'tickIntervalMs must be between 1000 and 30000 ms.' };
      }
      updated.tickIntervalMs = Math.round(ms);
    }
    if (next.anomalyZThreshold !== undefined) {
      const z = Number(next.anomalyZThreshold);
      if (!Number.isFinite(z) || z < 1.2 || z > 5.0) {
        return { error: 'anomalyZThreshold must be between 1.2 and 5.0.' };
      }
      updated.anomalyZThreshold = Math.round(z * 10) / 10;
    }
    if (next.running !== undefined) {
      updated.running = Boolean(next.running);
    }
    this.simulator = updated;
    return { simulator: this.getSimulatorConfig() };
  }

  getGoals() {
    return { ...this.goals };
  }

  updateGoals(next) {
    if (!next || typeof next !== 'object') {
      return { error: 'Invalid goals payload.' };
    }
    const idx = Number(next.targetSustainabilityIndex ?? this.goals.targetSustainabilityIndex);
    const pm25 = Number(next.maxPm25 ?? this.goals.maxPm25);
    const energy = Number(next.maxEnergyKwh ?? this.goals.maxEnergyKwh);
    const waste = Number(next.maxWasteFillPct ?? this.goals.maxWasteFillPct);

    if (
      !Number.isFinite(idx) ||
      idx < 10 ||
      idx > 100 ||
      !Number.isFinite(pm25) ||
      pm25 <= 0 ||
      !Number.isFinite(energy) ||
      energy <= 0 ||
      !Number.isFinite(waste) ||
      waste <= 0 ||
      waste > 100
    ) {
      return { error: 'Goal values must be positive numbers within valid physical bounds.' };
    }

    this.goals = {
      targetSustainabilityIndex: idx,
      maxPm25: pm25,
      maxEnergyKwh: energy,
      maxWasteFillPct: waste,
    };
    return { goals: this.getGoals() };
  }
}
