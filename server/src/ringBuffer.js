/**
 * Lightweight in-memory ring buffer storing the last N readings per IoT node.
 * Runs with zero external database setup.
 */
export class NodeRingBuffer {
  constructor(capacity = 100) {
    this.capacity = capacity;
    this.buffers = new Map();
  }

  /**
   * Push a new reading packet for a given nodeId.
   * Evicts the oldest reading if capacity is exceeded.
   */
  push(nodeId, reading) {
    if (!this.buffers.has(nodeId)) {
      this.buffers.set(nodeId, []);
    }
    const list = this.buffers.get(nodeId);
    list.push(reading);
    if (list.length > this.capacity) {
      list.shift();
    }
  }

  /**
   * Get historical readings for a specific node (up to limit, most recent last).
   */
  getHistory(nodeId, limit = this.capacity) {
    const list = this.buffers.get(nodeId) || [];
    if (limit >= list.length) {
      return [...list];
    }
    return list.slice(list.length - limit);
  }

  /**
   * Get historical readings across all nodes.
   */
  getAllHistory(limit = this.capacity) {
    const result = {};
    for (const [nodeId] of this.buffers.entries()) {
      result[nodeId] = this.getHistory(nodeId, limit);
    }
    return result;
  }

  /**
   * Clear all stored readings (used on full reset if desired).
   */
  clear() {
    this.buffers.clear();
  }
}
