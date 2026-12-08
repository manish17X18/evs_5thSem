/**
 * Stateful in-memory Alert Lifecycle Manager.
 * Supports Active -> Acknowledged -> Resolved transitions, deduplication,
 * auto-resolution when conditions normalize, and bounded resolution history.
 */
export class AlertService {
  constructor(maxHistory = 200) {
    this.maxHistory = maxHistory;
    this.activeAlerts = new Map(); // dedupKey -> alert object
    this.alertHistory = []; // resolved alerts (most recent first)
    this.resolvedCooldowns = new Map(); // dedupKey -> timestamp of manual resolve
  }

  /**
   * Reconcile current tick alerts against activeAlerts:
   * - Updates existing Active/Acknowledged alerts in-place (deduplication)
   * - Creates new Active alerts for new breaches (unless recently manually resolved)
   * - Auto-resolves active alerts whose conditions returned to normal
   */
  reconcileTickAlerts(rawAlerts, timestamp = new Date().toISOString(), forceNew = false) {
    const currentKeys = new Set();
    let changed = false;
    const nowMs = Date.now();

    for (const raw of rawAlerts || []) {
      const key = raw.dedupKey || `${raw.nodeId}:${raw.domain}`;
      currentKeys.add(key);

      if (forceNew) {
        this.resolvedCooldowns.delete(key);
      } else {
        const resolvedAtMs = this.resolvedCooldowns.get(key);
        if (resolvedAtMs && nowMs - resolvedAtMs < 30000) {
          continue;
        }
      }

      const existing = this.activeAlerts.get(key);
      if (existing) {
        if (
          existing.value !== raw.value ||
          existing.severity !== raw.severity ||
          existing.message !== raw.message
        ) {
          existing.value = raw.value;
          existing.severity = raw.severity;
          existing.message = raw.message;
          existing.parameter = raw.parameter || existing.parameter;
          existing.threshold = raw.threshold || existing.threshold;
          existing.updatedAt = timestamp;
          changed = true;
        }
      } else {
        this.activeAlerts.set(key, {
          ...raw,
          dedupKey: key,
          status: 'Active',
          createdAt: raw.timestamp || timestamp,
          updatedAt: timestamp,
          acknowledgedAt: null,
          resolvedAt: null,
          autoResolved: false,
        });
        changed = true;
      }
    }

    // Auto-resolve any active alert whose condition is no longer breached
    for (const [key, alert] of this.activeAlerts.entries()) {
      if (!currentKeys.has(key)) {
        this._moveToHistory(key, alert, timestamp, true);
        changed = true;
      }
    }

    return {
      changed,
      activeAlerts: this.getActiveAlerts(),
      alertHistory: this.getAlertHistory(),
    };
  }

  /**
   * Acknowledge an Active alert by ID.
   */
  acknowledgeAlert(id) {
    for (const alert of this.activeAlerts.values()) {
      if (alert.id === id) {
        if (alert.status === 'Active') {
          alert.status = 'Acknowledged';
          alert.acknowledgedAt = new Date().toISOString();
          alert.updatedAt = alert.acknowledgedAt;
        }
        return alert;
      }
    }
    return null;
  }

  /**
   * Manually resolve an Active or Acknowledged alert by ID.
   */
  resolveAlert(id) {
    for (const [key, alert] of this.activeAlerts.entries()) {
      if (alert.id === id) {
        const now = new Date().toISOString();
        this.resolvedCooldowns.set(key, Date.now());
        return this._moveToHistory(key, alert, now, false);
      }
    }
    return null;
  }

  /**
   * Resolve all active alerts (e.g. on simulator reset).
   */
  resolveAll(timestamp = new Date().toISOString()) {
    for (const [key, alert] of this.activeAlerts.entries()) {
      this._moveToHistory(key, alert, timestamp, true);
    }
  }

  _moveToHistory(key, alert, resolvedAt, autoResolved) {
    this.activeAlerts.delete(key);
    const resolved = {
      ...alert,
      status: 'Resolved',
      resolvedAt,
      updatedAt: resolvedAt,
      autoResolved,
    };
    this.alertHistory.unshift(resolved);
    if (this.alertHistory.length > this.maxHistory) {
      this.alertHistory.length = this.maxHistory;
    }
    return resolved;
  }

  getActiveAlerts() {
    return Array.from(this.activeAlerts.values()).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  }

  getAlertHistory() {
    return [...this.alertHistory];
  }

  getState() {
    return {
      activeAlerts: this.getActiveAlerts(),
      alertHistory: this.getAlertHistory(),
    };
  }
}
