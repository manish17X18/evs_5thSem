const VALID_CATEGORIES = new Set([
  'pollution',
  'noise',
  'waste overflow',
  'energy wastage',
  'other',
]);
const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High', 'Critical']);
const VALID_STATUSES = new Set(['Pending', 'In Progress', 'Resolved']);

const NODE_NAMES = {
  'node-1': 'Main Gate',
  'node-2': 'Academic Block',
  'node-3': 'Cafeteria & Hostel',
};

/**
 * Environmental Incident Reporting Service.
 */
export class IncidentService {
  constructor(maxIncidents = 200) {
    this.maxIncidents = maxIncidents;
    this.incidents = [];
  }

  createIncident({ category, nodeId, description, priority }) {
    if (!VALID_CATEGORIES.has(category)) {
      return {
        error:
          'Invalid category. Expected: pollution, noise, waste overflow, energy wastage, or other.',
      };
    }
    if (!NODE_NAMES[nodeId]) {
      return { error: 'Invalid location nodeId.' };
    }
    if (!description || typeof description !== 'string' || description.trim().length < 5) {
      return { error: 'Description must be at least 5 characters.' };
    }
    if (!VALID_PRIORITIES.has(priority)) {
      return { error: 'Invalid priority. Expected: Low, Medium, High, or Critical.' };
    }

    const now = new Date().toISOString();
    const incident = {
      id: `inc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category,
      nodeId,
      nodeName: NODE_NAMES[nodeId],
      description: description.trim(),
      priority,
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
      resolvedAt: null,
    };

    this.incidents.unshift(incident);
    if (this.incidents.length > this.maxIncidents) {
      this.incidents.length = this.maxIncidents;
    }

    return { incident };
  }

  updateStatus(id, status) {
    if (!VALID_STATUSES.has(status)) {
      return { error: 'Invalid status. Expected: Pending, In Progress, or Resolved.' };
    }
    const found = this.incidents.find((i) => i.id === id);
    if (!found) {
      return { error: 'Incident not found.' };
    }
    const now = new Date().toISOString();
    found.status = status;
    found.updatedAt = now;
    if (status === 'Resolved') {
      found.resolvedAt = now;
    }
    return { incident: found };
  }

  getIncidents() {
    return [...this.incidents];
  }
}
