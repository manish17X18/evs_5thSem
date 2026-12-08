/**
 * Unified Environmental Activity Timeline & Real-Time Notification Centre Service.
 * Stores bounded chronological events and unread/read notifications.
 */
export class ActivityService {
  constructor(maxEvents = 300, maxNotifications = 100) {
    this.maxEvents = maxEvents;
    this.maxNotifications = maxNotifications;
    this.events = [];
    this.notifications = [];
  }

  recordEvent({ type, title, message, nodeId = 'all', nodeName = 'Campus', priority = 'Medium', timestamp }) {
    const ts = timestamp || new Date().toISOString();
    const event = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type, // 'alert' | 'acknowledgement' | 'resolution' | 'recommendation' | 'incident' | 'anomaly' | 'config'
      title,
      message,
      nodeId,
      nodeName,
      priority,
      timestamp: ts,
    };

    this.events.unshift(event);
    if (this.events.length > this.maxEvents) {
      this.events.length = this.maxEvents;
    }
    return event;
  }

  pushNotification({ title, message, priority = 'Medium', nodeId = 'all', nodeName = 'Campus', category = 'system', timestamp }) {
    const ts = timestamp || new Date().toISOString();
    const notif = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      message,
      priority,
      nodeId,
      nodeName,
      category,
      read: false,
      timestamp: ts,
    };

    this.notifications.unshift(notif);
    if (this.notifications.length > this.maxNotifications) {
      this.notifications.length = this.maxNotifications;
    }
    return notif;
  }

  markRead(id) {
    const item = this.notifications.find((n) => n.id === id);
    if (!item) return null;
    item.read = true;
    return item;
  }

  markAllRead() {
    for (const n of this.notifications) {
      n.read = true;
    }
    return this.getNotifications();
  }

  clearNotifications() {
    this.notifications = [];
    return [];
  }

  getEvents({ type, nodeId, date } = {}) {
    return this.events.filter((e) => {
      if (type && type !== 'all' && e.type !== type) return false;
      if (nodeId && nodeId !== 'all' && e.nodeId !== nodeId) return false;
      if (date && !e.timestamp.startsWith(date)) return false;
      return true;
    });
  }

  getNotifications() {
    return [...this.notifications];
  }
}
