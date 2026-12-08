import { round2 } from '../scoring.js';

const MONITORED_PARAMS = [
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³', minStep: 18 },
  { key: 'noise_db', label: 'Noise Level', unit: 'dB', minStep: 10 },
  { key: 'energy_kwh', label: 'Energy Load', unit: 'kWh', minStep: 6 },
  { key: 'waste_fill_pct', label: 'Waste Fill', unit: '%', minStep: 12 },
];

/**
 * Lightweight statistical anomaly detection using rolling mean, standard deviation (Z-score),
 * and sudden step-change rules over the bounded ring buffer.
 * Uses transparent statistical rules (no ML/AI claims).
 */
export class AnomalyService {
  constructor(maxAnomalies = 150) {
    this.maxAnomalies = maxAnomalies;
    this.anomalies = [];
    this.cooldowns = new Map();
  }

  detect(ringBuffer, packets, zThreshold = 2.2, timestamp = new Date().toISOString()) {
    const newlyDetected = [];
    const now = Date.now();

    for (const pkt of packets || []) {
      const history = ringBuffer.getHistory(pkt.nodeId, 40);
      // Exclude the latest packet just pushed so baseline reflects prior window
      const baseline = history.slice(0, -1);
      if (baseline.length < 6) continue;

      for (const param of MONITORED_PARAMS) {
        const vals = baseline.map((r) => Number(r[param.key])).filter(Number.isFinite);
        if (vals.length < 6) continue;

        const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
        const variance =
          vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
        const stdDev = Math.sqrt(variance);

        const current = Number(pkt[param.key]);
        const prev = vals[vals.length - 1];
        const delta = current - prev;
        const zScore = stdDev > 0.5 ? (current - mean) / stdDev : 0;

        const isSpike = zScore >= zThreshold && Math.abs(delta) >= param.minStep * 0.4;
        const isDrop = zScore <= -zThreshold && Math.abs(delta) >= param.minStep;

        if (isSpike || isDrop) {
          const dedupKey = `${pkt.nodeId}:${param.key}`;
          const lastTs = this.cooldowns.get(dedupKey) || 0;
          if (now - lastTs < 15000) continue;

          this.cooldowns.set(dedupKey, now);
          const type = isSpike ? 'Spike' : 'Sudden Drop';
          const anomaly = {
            id: `anom-${pkt.nodeId}-${param.key}-${now}-${Math.random()
              .toString(36)
              .slice(2, 6)}`,
            nodeId: pkt.nodeId,
            nodeName: pkt.nodeName,
            parameter: param.label,
            paramKey: param.key,
            unit: param.unit,
            type,
            value: round2(current),
            rollingMean: round2(mean),
            stdDev: round2(stdDev),
            zScore: round2(zScore),
            delta: round2(delta),
            explanation: `${param.label} recorded a ${type.toLowerCase()} to ${round2(
              current
            )} ${param.unit} (Z=${round2(zScore)}, rolling mean ${round2(mean)} ${
              param.unit
            }, Δ=${delta >= 0 ? '+' : ''}${round2(delta)} ${param.unit}).`,
            timestamp,
          };

          this.anomalies.unshift(anomaly);
          if (this.anomalies.length > this.maxAnomalies) {
            this.anomalies.length = this.maxAnomalies;
          }
          newlyDetected.push(anomaly);
        }
      }
    }

    return newlyDetected;
  }

  getAnomalies() {
    return [...this.anomalies];
  }
}
