import { THRESHOLDS } from '../scoring.js';

/**
 * Transparent rule-based Environmental Recommendation Engine.
 * Converts actual telemetry readings & threshold breaches into deduplicated,
 * prioritized actionable recommendations with lifecycle tracking.
 */
export class RecommendationService {
  constructor(maxHistory = 200) {
    this.maxHistory = maxHistory;
    this.activeRecommendations = new Map(); // dedupKey -> rec
    this.history = []; // Completed recommendations (most recent first)
  }

  evaluatePackets(packets, timestamp = new Date().toISOString()) {
    let changed = false;

    for (const pkt of packets || []) {
      const candidates = this._buildRulesForPacket(pkt, timestamp);
      for (const rec of candidates) {
        const existing = this.activeRecommendations.get(rec.dedupKey);
        if (existing) {
          if (
            existing.readingValue !== rec.readingValue ||
            existing.priority !== rec.priority
          ) {
            existing.readingValue = rec.readingValue;
            existing.priority = rec.priority;
            existing.reason = rec.reason;
            existing.updatedAt = timestamp;
            changed = true;
          }
        } else {
          this.activeRecommendations.set(rec.dedupKey, rec);
          changed = true;
        }
      }
    }

    return {
      changed,
      activeRecommendations: this.getActiveRecommendations(),
      recommendationHistory: this.getHistory(),
    };
  }

  _buildRulesForPacket(pkt, timestamp) {
    const list = [];
    const makeId = (rule) =>
      `rec-${pkt.nodeId}-${rule}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    // 1. Air Quality — PM2.5 / Dust
    if (pkt.pm25 > THRESHOLDS.pm25.warning) {
      const priority = pkt.pm25 > THRESHOLDS.pm25.critical ? 'Critical' : 'High';
      list.push({
        id: makeId('pm25'),
        dedupKey: `${pkt.nodeId}:pm25`,
        nodeId: pkt.nodeId,
        nodeName: pkt.nodeName,
        domain: 'Air Quality',
        parameter: 'PM2.5',
        readingValue: `${pkt.pm25.toFixed(1)} µg/m³`,
        threshold: THRESHOLDS.pm25.label,
        priority,
        title: 'Check dust, construction, or vehicle exhaust sources',
        reason: `PM2.5 reading (${pkt.pm25.toFixed(1)} µg/m³) exceeded the ${THRESHOLDS.pm25.warning} µg/m³ threshold at ${pkt.nodeName}.`,
        status: 'Pending',
        createdAt: timestamp,
        updatedAt: timestamp,
        completedAt: null,
      });
    }

    // 2. Air Quality — Gas / VOC
    if (pkt.gas_ppm > THRESHOLDS.gas_ppm.warning) {
      const priority = pkt.gas_ppm > THRESHOLDS.gas_ppm.critical ? 'Critical' : 'High';
      list.push({
        id: makeId('gas'),
        dedupKey: `${pkt.nodeId}:gas`,
        nodeId: pkt.nodeId,
        nodeName: pkt.nodeName,
        domain: 'Air Quality',
        parameter: 'Gas / VOC',
        readingValue: `${pkt.gas_ppm.toFixed(0)} ppm`,
        threshold: THRESHOLDS.gas_ppm.label,
        priority,
        title: 'Inspect ventilation and emission sources in affected zone',
        reason: `Gas/VOC concentration (${pkt.gas_ppm.toFixed(0)} ppm) exceeded ${THRESHOLDS.gas_ppm.warning} ppm at ${pkt.nodeName}.`,
        status: 'Pending',
        createdAt: timestamp,
        updatedAt: timestamp,
        completedAt: null,
      });
    }

    // 3. Noise Level
    if (pkt.noise_db > THRESHOLDS.noise_db.warning) {
      const priority =
        pkt.noise_db > THRESHOLDS.noise_db.critical
          ? 'Critical'
          : pkt.noise_db > 76
          ? 'High'
          : 'Medium';
      list.push({
        id: makeId('noise'),
        dedupKey: `${pkt.nodeId}:noise`,
        nodeId: pkt.nodeId,
        nodeName: pkt.nodeName,
        domain: 'Noise Level',
        parameter: 'Ambient Noise',
        readingValue: `${pkt.noise_db.toFixed(1)} dB`,
        threshold: THRESHOLDS.noise_db.label,
        priority,
        title: 'Investigate noisy activities or traffic congestion',
        reason: `Noise level (${pkt.noise_db.toFixed(1)} dB) exceeded ${THRESHOLDS.noise_db.warning} dB at ${pkt.nodeName}.`,
        status: 'Pending',
        createdAt: timestamp,
        updatedAt: timestamp,
        completedAt: null,
      });
    }

    // 4. Energy Consumption
    if (pkt.energy_kwh > THRESHOLDS.energy_kwh.warning) {
      const priority = pkt.energy_kwh > THRESHOLDS.energy_kwh.critical ? 'High' : 'Medium';
      list.push({
        id: makeId('energy'),
        dedupKey: `${pkt.nodeId}:energy`,
        nodeId: pkt.nodeId,
        nodeName: pkt.nodeName,
        domain: 'Energy Load',
        parameter: 'Power Load',
        readingValue: `${pkt.energy_kwh.toFixed(1)} kWh`,
        threshold: THRESHOLDS.energy_kwh.label,
        priority,
        title: 'Inspect unnecessary HVAC, lighting, or equipment electricity usage',
        reason: `Power consumption (${pkt.energy_kwh.toFixed(1)} kWh) exceeded ${THRESHOLDS.energy_kwh.warning} kWh at ${pkt.nodeName}.`,
        status: 'Pending',
        createdAt: timestamp,
        updatedAt: timestamp,
        completedAt: null,
      });
    }

    // 5. Waste Management
    if (pkt.waste_fill_pct > THRESHOLDS.waste_fill_pct.warning) {
      const priority =
        pkt.waste_fill_pct >= THRESHOLDS.waste_fill_pct.critical ? 'Critical' : 'High';
      list.push({
        id: makeId('waste'),
        dedupKey: `${pkt.nodeId}:waste`,
        nodeId: pkt.nodeId,
        nodeName: pkt.nodeName,
        domain: 'Waste Bin',
        parameter: 'Bin Fill Level',
        readingValue: `${pkt.waste_fill_pct.toFixed(1)}%`,
        threshold: THRESHOLDS.waste_fill_pct.label,
        priority,
        title: 'Schedule waste collection and bin emptying',
        reason: `Waste bin fill level (${pkt.waste_fill_pct.toFixed(1)}%) exceeded ${THRESHOLDS.waste_fill_pct.warning}% at ${pkt.nodeName}.`,
        status: 'Pending',
        createdAt: timestamp,
        updatedAt: timestamp,
        completedAt: null,
      });
    }

    // 6. Preventive Low-priority check if overall index is below 65 and no breach occurred
    if (list.length === 0 && pkt.sustainabilityIndex < 65) {
      list.push({
        id: makeId('preventive'),
        dedupKey: `${pkt.nodeId}:preventive`,
        nodeId: pkt.nodeId,
        nodeName: pkt.nodeName,
        domain: 'Sustainability',
        parameter: 'Sustainability Index',
        readingValue: `${pkt.sustainabilityIndex.toFixed(1)} / 100`,
        threshold: '< 65 / 100',
        priority: 'Low',
        title: 'Perform routine environmental audit of campus zone',
        reason: `Overall Sustainability Index (${pkt.sustainabilityIndex.toFixed(1)}) dipped below 65 at ${pkt.nodeName}.`,
        status: 'Pending',
        createdAt: timestamp,
        updatedAt: timestamp,
        completedAt: null,
      });
    }

    return list;
  }

  updateStatus(id, newStatus) {
    const valid = new Set(['Pending', 'In Progress', 'Completed']);
    if (!valid.has(newStatus)) return null;

    for (const [key, rec] of this.activeRecommendations.entries()) {
      if (rec.id === id) {
        const now = new Date().toISOString();
        rec.status = newStatus;
        rec.updatedAt = now;
        if (newStatus === 'Completed') {
          rec.completedAt = now;
          this.activeRecommendations.delete(key);
          this.history.unshift(rec);
          if (this.history.length > this.maxHistory) {
            this.history.length = this.maxHistory;
          }
        }
        return rec;
      }
    }
    return null;
  }

  getActiveRecommendations() {
    const order = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    return Array.from(this.activeRecommendations.values()).sort(
      (a, b) => (order[a.priority] ?? 4) - (order[b.priority] ?? 4)
    );
  }

  getHistory() {
    return [...this.history];
  }

  getState() {
    return {
      activeRecommendations: this.getActiveRecommendations(),
      recommendationHistory: this.getHistory(),
    };
  }
}
