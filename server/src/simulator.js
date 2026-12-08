import { clamp, computeScores, evaluateAlerts, round2 } from './scoring.js';

/**
 * Node profiles defining distinct baselines and characteristics for the 3 campus IoT nodes.
 */
const NODE_PROFILES = [
  {
    nodeId: 'node-1',
    nodeName: 'Main Gate',
    zone: 'Perimeter & Traffic',
    baseline: {
      pm25: 46,
      pm10: 76,
      gas_ppm: 520,
      noise_db: 63,
      energy_kwh: 11,
      waste_fill_pct: 36,
    },
    ranges: {
      pm25: [25, 55],
      pm10: [40, 90],
      gas_ppm: [350, 600],
      noise_db: [45, 68],
      energy_kwh: [8, 22],
    },
    wasteStepInterval: 3, // ticks between increments
    wasteStepRange: [0.5, 1.0],
  },
  {
    nodeId: 'node-2',
    nodeName: 'Academic Block',
    zone: 'Classrooms & Labs',
    baseline: {
      pm25: 31,
      pm10: 52,
      gas_ppm: 430,
      noise_db: 51,
      energy_kwh: 19.5,
      waste_fill_pct: 32,
    },
    ranges: {
      pm25: [25, 55],
      pm10: [40, 90],
      gas_ppm: [350, 600],
      noise_db: [45, 68],
      energy_kwh: [8, 22],
    },
    wasteStepInterval: 3,
    wasteStepRange: [0.5, 1.0],
  },
  {
    nodeId: 'node-3',
    nodeName: 'Cafeteria & Hostel',
    zone: 'Dining & Residential',
    baseline: {
      pm25: 37,
      pm10: 61,
      gas_ppm: 480,
      noise_db: 57,
      energy_kwh: 15,
      waste_fill_pct: 42,
    },
    ranges: {
      pm25: [25, 55],
      pm10: [40, 90],
      gas_ppm: [350, 600],
      noise_db: [45, 68],
      energy_kwh: [8, 22],
    },
    wasteStepInterval: 2, // faster waste bin fill rate
    wasteStepRange: [0.8, 1.5],
  },
];

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

/**
 * Random walk with gentle mean-reversion toward baseline.
 */
function stepRandomWalk(current, baseline, min, max, maxDelta, hasAnomaly = false) {
  if (hasAnomaly) {
    // Minor realistic sensor jitter during an active anomaly
    return round2(clamp(current + randomBetween(-maxDelta * 0.4, maxDelta * 0.4), min, max * 3));
  }
  const pull = (baseline - current) * 0.18;
  const noise = randomBetween(-maxDelta, maxDelta);
  return round2(clamp(current + pull + noise, min, max));
}

export class IoTSimulator {
  constructor(ringBuffer) {
    this.ringBuffer = ringBuffer;
    this.tickCount = 0;
    this.nodes = new Map();
    this.initNodes();
  }

  initNodes() {
    this.nodes.clear();
    for (const profile of NODE_PROFILES) {
      this.nodes.set(profile.nodeId, {
        profile,
        readings: { ...profile.baseline },
        anomalies: {
          air: false,
          noise: false,
          energy: false,
          waste: false,
        },
      });
    }
  }

  /**
   * Advance all 3 nodes by one simulation tick (3 seconds).
   * Returns { packets, alerts, timestamp }.
   */
  tick(customTimestamp = null, thresholds = undefined, liveAir = null) {
    this.tickCount += 1;
    const timestamp = customTimestamp || new Date().toISOString();
    const packets = [];
    const alerts = [];

    const zoneAirOffsets = {
      'node-1': { pm25: 5, pm10: 8 },
      'node-2': { pm25: -3, pm10: -5 },
      'node-3': { pm25: 1, pm10: 2 },
    };

    for (const state of this.nodes.values()) {
      const { profile, readings, anomalies } = state;
      const { baseline, ranges } = profile;

      const useLiveAir = !anomalies.air && liveAir?.status === 'live' && Number.isFinite(liveAir.pm25);

      if (useLiveAir) {
        const offset = zoneAirOffsets[profile.nodeId] || { pm25: 0, pm10: 0 };
        const targetPm25 = Math.max(2, liveAir.pm25 + offset.pm25);
        const targetPm10 = Math.max(4, (liveAir.pm10 ?? liveAir.pm25 * 1.6) + offset.pm10);
        readings.pm25 = round2(clamp(targetPm25 + randomBetween(-0.8, 0.8), 1, 300));
        readings.pm10 = round2(clamp(targetPm10 + randomBetween(-1.2, 1.2), 2, 400));
      } else {
        // Random walk for Air when in fallback or manual anomaly
        readings.pm25 = stepRandomWalk(
          readings.pm25,
          baseline.pm25,
          ranges.pm25[0],
          ranges.pm25[1],
          2.2,
          anomalies.air
        );
        readings.pm10 = stepRandomWalk(
          readings.pm10,
          baseline.pm10,
          ranges.pm10[0],
          ranges.pm10[1],
          3.5,
          anomalies.air
        );
      }

      readings.gas_ppm = stepRandomWalk(
        readings.gas_ppm,
        baseline.gas_ppm,
        ranges.gas_ppm[0],
        ranges.gas_ppm[1],
        14,
        anomalies.air
      );
      const hour = new Date(timestamp).getHours();

      // Weather + Campus Schedule-driven Energy Load
      const useWeatherEnergy =
        !anomalies.energy &&
        liveAir?.status === 'live' &&
        Number.isFinite(liveAir.temperatureC);

      if (useWeatherEnergy) {
        const isCollegeHours = hour >= 9 && hour <= 17;
        const hvacFactor = Math.max(0, liveAir.temperatureC - 22) * 0.45;
        const scheduleBonus =
          profile.nodeId === 'node-2'
            ? isCollegeHours
              ? 6.5
              : 1.0
            : profile.nodeId === 'node-3'
            ? isCollegeHours
              ? 4.0
              : 2.5
            : isCollegeHours
            ? 2.0
            : 1.2;
        const targetEnergy = clamp(
          baseline.energy_kwh * 0.65 + hvacFactor + scheduleBonus,
          6,
          26
        );
        readings.energy_kwh = round2(
          clamp(targetEnergy + randomBetween(-0.6, 0.6), 5, 27)
        );
      } else {
        readings.energy_kwh = stepRandomWalk(
          readings.energy_kwh,
          baseline.energy_kwh,
          ranges.energy_kwh[0],
          ranges.energy_kwh[1],
          0.9,
          anomalies.energy
        );
      }

      // Noise: Live Mic override > Manual Anomaly > Time-of-Day Acoustic Profile
      if (!state.liveMicActive) {
        const rushHour = (hour >= 8 && hour <= 10) || (hour >= 16 && hour <= 18);
        const lunchHour = hour >= 12 && hour <= 14;
        let noiseBaseline = baseline.noise_db;
        if (profile.nodeId === 'node-1' && rushHour) noiseBaseline += 3.5;
        if (profile.nodeId === 'node-3' && lunchHour) noiseBaseline += 4.0;
        readings.noise_db = stepRandomWalk(
          readings.noise_db,
          noiseBaseline,
          ranges.noise_db[0],
          ranges.noise_db[1],
          2.0,
          anomalies.noise
        );
      }

      // Waste bin gradual increment every few ticks; resets to 15% when emptied (>95%)
      if (!anomalies.waste) {
        if (this.tickCount % profile.wasteStepInterval === 0) {
          const increment = randomBetween(
            profile.wasteStepRange[0],
            profile.wasteStepRange[1]
          );
          readings.waste_fill_pct = round2(readings.waste_fill_pct + increment);
        }
        if (readings.waste_fill_pct >= 95) {
          readings.waste_fill_pct = 15;
        }
      } else {
        // Keep overflow high until reset or emptied
        readings.waste_fill_pct = round2(clamp(readings.waste_fill_pct, 92, 99));
      }

      const readingSnapshot = { ...readings };
      const scores = computeScores(readingSnapshot);
      const nodeAlerts = evaluateAlerts(
        profile.nodeId,
        profile.nodeName,
        readingSnapshot,
        timestamp,
        thresholds
      );

      const packet = {
        nodeId: profile.nodeId,
        nodeName: profile.nodeName,
        zone: profile.zone,
        timestamp,
        ...readingSnapshot,
        airSource: useLiveAir ? 'Open-Meteo Live API' : 'Simulated',
        energySource: useWeatherEnergy ? 'Weather + Schedule Model' : 'Simulated',
        noiseSource: state.liveMicActive ? 'Live Microphone' : 'Schedule Profile',
        scores,
        sustainabilityIndex: scores.sustainabilityIndex,
      };

      this.ringBuffer.push(profile.nodeId, packet);
      packets.push(packet);
      alerts.push(...nodeAlerts);
    }

    return { packets, alerts, timestamp };
  }

  /**
   * Seed initial history (e.g., 15 ticks spaced 3 seconds apart) so charts render immediately.
   */
  seedHistory(count = 15) {
    const now = Date.now();
    for (let i = count; i >= 1; i--) {
      const ts = new Date(now - i * 3000).toISOString();
      this.tick(ts);
    }
  }

  /**
   * Trigger a specific anomaly for live demonstration.
   */
  triggerAnomaly(type, targetNodeId = null) {
    const defaultTargetByType = {
      noise: 'node-1',
      air: 'node-1',
      energy: 'node-2',
      waste: 'node-3',
    };

    const resolvedNodeId =
      targetNodeId && targetNodeId !== 'all'
        ? targetNodeId
        : defaultTargetByType[type] || 'node-1';

    const state = this.nodes.get(resolvedNodeId);
    if (!state) return null;

    switch (type) {
      case 'noise':
        state.anomalies.noise = true;
        state.readings.noise_db = 88;
        break;
      case 'air':
        state.anomalies.air = true;
        state.readings.pm25 = 135;
        state.readings.pm10 = 185;
        state.readings.gas_ppm = 940;
        break;
      case 'waste':
        state.anomalies.waste = true;
        state.readings.waste_fill_pct = 96;
        break;
      case 'energy':
        state.anomalies.energy = true;
        state.readings.energy_kwh = 36;
        break;
      default:
        return null;
    }

    return { nodeId: resolvedNodeId, nodeName: state.profile.nodeName, type };
  }

  /**
   * Reset all nodes back to normal baseline readings and clear active anomaly flags.
   */
  resetNodes() {
    for (const state of this.nodes.values()) {
      state.readings = { ...state.profile.baseline };
      state.anomalies = {
        air: false,
        noise: false,
        energy: false,
        waste: false,
      };
    }
  }

  /**
   * Clear a specific domain anomaly on a node when an operator resolves its alert.
   */
  clearDomainAnomaly(nodeId, domain) {
    const state = this.nodes.get(nodeId);
    if (!state) return false;

    switch (domain) {
      case 'Air Quality':
        state.anomalies.air = false;
        state.readings.pm25 = state.profile.baseline.pm25;
        state.readings.pm10 = state.profile.baseline.pm10;
        state.readings.gas_ppm = state.profile.baseline.gas_ppm;
        return true;
      case 'Noise Level':
        state.anomalies.noise = false;
        state.readings.noise_db = state.profile.baseline.noise_db;
        return true;
      case 'Energy Load':
        state.anomalies.energy = false;
        state.readings.energy_kwh = state.profile.baseline.energy_kwh;
        return true;
      case 'Waste Bin':
        state.anomalies.waste = false;
        state.readings.waste_fill_pct = 15;
        return true;
      default:
        return false;
    }
  }

  setLiveMicNoise(nodeId, noiseDb, active = true) {
    const targetId = nodeId && nodeId !== 'all' ? nodeId : 'node-1';
    const state = this.nodes.get(targetId);
    if (!state) return null;
    state.liveMicActive = Boolean(active);
    if (active && Number.isFinite(noiseDb)) {
      state.readings.noise_db = round2(clamp(noiseDb, 35, 110));
    }
    return { nodeId: targetId, active: state.liveMicActive };
  }

  getLocations() {
    return Array.from(this.nodes.values()).map((s) => ({
      nodeId: s.profile.nodeId,
      nodeName: s.profile.nodeName,
      zone: s.profile.zone,
    }));
  }

  updateLocation(nodeId, { nodeName, zone }) {
    const state = this.nodes.get(nodeId);
    if (!state) return null;
    if (typeof nodeName === 'string' && nodeName.trim().length >= 2) {
      state.profile.nodeName = nodeName.trim();
    }
    if (typeof zone === 'string' && zone.trim().length >= 2) {
      state.profile.zone = zone.trim();
    }
    return {
      nodeId: state.profile.nodeId,
      nodeName: state.profile.nodeName,
      zone: state.profile.zone,
    };
  }
}
