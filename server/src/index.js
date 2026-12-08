import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import { NodeRingBuffer } from './ringBuffer.js';
import { IoTSimulator } from './simulator.js';
import { AlertService } from './services/alertService.js';
import { buildAnalyticsReport } from './services/analyticsService.js';
import { RecommendationService } from './services/recommendationService.js';
import { ConfigService } from './services/configService.js';
import { AnomalyService } from './services/anomalyService.js';
import { IncidentService } from './services/incidentService.js';
import { ActivityService } from './services/activityService.js';
import { AirQualityService } from './services/airQualityService.js';
import { AuthService, createRequireAdmin } from './services/authService.js';

const PORT = process.env.PORT || 4000;

const VALID_ANOMALY_TYPES = new Set(['air', 'noise', 'energy', 'waste']);
const VALID_NODE_IDS = new Set(['all', 'node-1', 'node-2', 'node-3']);
const VALID_TIMEFRAMES = new Set(['hourly', 'daily', 'weekly']);
const VALID_REC_STATUSES = new Set(['Pending', 'In Progress', 'Completed']);

const ALLOWED_ORIGINS = [
  'https://evs-5th-sem.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
];

const app = express();
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || ALLOWED_ORIGINS.includes(origin) || origin.endsWith('.vercel.app')) {
        return callback(null, true);
      }
      return callback(null, true);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  },
});

const ringBuffer = new NodeRingBuffer(100);
const simulator = new IoTSimulator(ringBuffer);
const alertService = new AlertService(200);
const recommendationService = new RecommendationService(200);
const configService = new ConfigService();
const anomalyService = new AnomalyService(150);
const incidentService = new IncidentService(200);
const activityService = new ActivityService(300, 100);
const airQualityService = new AirQualityService();
const authService = new AuthService();
const requireAdmin = createRequireAdmin(authService);

// Start fetching live regional Air Quality from Open-Meteo (free, no API key)
airQualityService.startPolling();

// Seed 15 historical ticks so charts & analytics have immediate context on first load
simulator.seedHistory(15);

let latestSnapshot = simulator.tick(null, configService.getThresholds(), airQualityService.getLatest());
alertService.reconcileTickAlerts(latestSnapshot.alerts, latestSnapshot.timestamp);
recommendationService.evaluatePackets(latestSnapshot.packets, latestSnapshot.timestamp);

function processTickSideEffects(snapshot, forceNewAlerts = false) {
  const prevActiveIds = new Set(alertService.getActiveAlerts().map((a) => a.id));
  const prevRecIds = new Set(
    recommendationService.getActiveRecommendations().map((r) => r.id)
  );

  const alertState = alertService.reconcileTickAlerts(
    snapshot.alerts,
    snapshot.timestamp,
    forceNewAlerts
  );
  const recState = recommendationService.evaluatePackets(
    snapshot.packets,
    snapshot.timestamp
  );

  // Record newly created alerts in timeline & notification centre
  for (const a of alertState.activeAlerts) {
    if (!prevActiveIds.has(a.id)) {
      activityService.recordEvent({
        type: 'alert',
        title: `${a.domain} ${a.severity} alert`,
        message: `${a.parameter}: ${a.value} (${a.threshold})`,
        nodeId: a.nodeId,
        nodeName: a.nodeName,
        priority: a.severity === 'critical' ? 'Critical' : 'High',
        timestamp: a.createdAt,
      });
      activityService.pushNotification({
        title: `${a.nodeName}: ${a.domain} ${a.severity.toUpperCase()}`,
        message: `${a.parameter} at ${a.value} (${a.threshold})`,
        priority: a.severity === 'critical' ? 'Critical' : 'High',
        nodeId: a.nodeId,
        nodeName: a.nodeName,
        category: 'alert',
        timestamp: a.createdAt,
      });
    }
  }

  // Record newly generated recommendations
  for (const r of recState.activeRecommendations) {
    if (!prevRecIds.has(r.id)) {
      activityService.recordEvent({
        type: 'recommendation',
        title: `Recommendation: ${r.title}`,
        message: r.reason,
        nodeId: r.nodeId,
        nodeName: r.nodeName,
        priority: r.priority,
        timestamp: r.createdAt,
      });
    }
  }

  // Detect statistical anomalies
  const simCfg = configService.getSimulatorConfig();
  const newAnomalies = anomalyService.detect(
    ringBuffer,
    snapshot.packets,
    simCfg.anomalyZThreshold,
    snapshot.timestamp
  );
  for (const anom of newAnomalies) {
    activityService.recordEvent({
      type: 'anomaly',
      title: `${anom.parameter} ${anom.type}`,
      message: anom.explanation,
      nodeId: anom.nodeId,
      nodeName: anom.nodeName,
      priority: Math.abs(anom.zScore) >= 3 ? 'High' : 'Medium',
      timestamp: anom.timestamp,
    });
    activityService.pushNotification({
      title: `Statistical ${anom.type}: ${anom.nodeName}`,
      message: anom.explanation,
      priority: Math.abs(anom.zScore) >= 3 ? 'High' : 'Medium',
      nodeId: anom.nodeId,
      nodeName: anom.nodeName,
      category: 'anomaly',
      timestamp: anom.timestamp,
    });
  }

  return {
    alertState,
    recState,
    anomalies: anomalyService.getAnomalies(),
    notifications: activityService.getNotifications(),
    timeline: activityService.getEvents(),
  };
}

// Role-Based Authentication Endpoints (Viewer vs Admin)
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const result = authService.login(username, password);
  if (!result) {
    return res.status(401).json({
      status: 'error',
      message: 'Invalid admin username or password.',
    });
  }
  activityService.recordEvent({
    type: 'config',
    title: `Admin signed in (${result.user.username})`,
    message: `Role-based admin session started by ${result.user.username}.`,
    priority: 'Low',
  });
  io.emit('timeline_updated', activityService.getEvents());
  return res.status(200).json({ status: 'ok', ...result });
});

app.get('/api/auth/me', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const user = authService.verifyToken(token);
  if (!user) {
    return res.status(200).json({
      authenticated: false,
      user: { username: 'viewer', role: 'viewer' },
    });
  }
  return res.status(200).json({ authenticated: true, user });
});

// Feature 10: System Health Monitoring
app.get('/api/health', (_req, res) => {
  const simCfg = configService.getSimulatorConfig();
  res.status(200).json({
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    nodesCount: 3,
    tickIntervalMs: simCfg.tickIntervalMs,
    simulatorStatus: simCfg.running ? 'running' : 'paused',
    isSimulatedTelemetry: true,
    connectedClients: io.engine.clientsCount,
    bufferCapacityPerNode: 100,
    airQualityApi: airQualityService.getLatest(),
    lastTelemetryTimestamp: latestSnapshot.timestamp,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/snapshot', (_req, res) => {
  res.status(200).json({
    nodes: latestSnapshot.packets,
    history: ringBuffer.getAllHistory(100),
    ...alertService.getState(),
    ...recommendationService.getState(),
    anomalies: anomalyService.getAnomalies(),
    incidents: incidentService.getIncidents(),
    notifications: activityService.getNotifications(),
    timeline: activityService.getEvents(),
    goals: configService.getGoals(),
    config: {
      thresholds: configService.getThresholds(),
      simulator: configService.getSimulatorConfig(),
      locations: simulator.getLocations(),
    },
    timestamp: latestSnapshot.timestamp,
  });
});

// Feature 2: Alert Lifecycle REST endpoints
app.get('/api/alerts', (_req, res) => {
  res.status(200).json(alertService.getState());
});

app.post('/api/alerts/:id/acknowledge', requireAdmin, (req, res) => {
  const { id } = req.params;
  const updated = alertService.acknowledgeAlert(id);
  if (!updated) {
    return res.status(404).json({ status: 'error', message: 'Active alert not found.' });
  }
  updated.acknowledgedBy = req.user.username;
  activityService.recordEvent({
    type: 'acknowledgement',
    title: `Alert acknowledged (${updated.parameter})`,
    message: `${updated.nodeName} alert marked Acknowledged by ${req.user.username}.`,
    nodeId: updated.nodeId,
    nodeName: updated.nodeName,
    priority: 'Low',
  });
  const state = alertService.getState();
  io.emit('alerts_updated', state);
  io.emit('timeline_updated', activityService.getEvents());
  return res.status(200).json({ status: 'ok', alert: updated, ...state });
});

app.post('/api/alerts/:id/resolve', requireAdmin, (req, res) => {
  const { id } = req.params;
  const resolved = alertService.resolveAlert(id);
  if (!resolved) {
    return res.status(404).json({ status: 'error', message: 'Active alert not found.' });
  }
  resolved.resolvedBy = req.user.username;
  // Clear the underlying simulator anomaly so the resolved condition stays resolved
  simulator.clearDomainAnomaly(resolved.nodeId, resolved.domain);
  latestSnapshot = simulator.tick(null, configService.getThresholds(), airQualityService.getLatest());

  activityService.recordEvent({
    type: 'resolution',
    title: `Alert resolved (${resolved.parameter})`,
    message: `${resolved.nodeName} alert manually resolved by ${req.user.username}.`,
    nodeId: resolved.nodeId,
    nodeName: resolved.nodeName,
    priority: 'Low',
  });
  const state = alertService.getState();
  io.emit('alerts_updated', state);
  io.emit('sensor_update', {
    nodes: latestSnapshot.packets,
    ...state,
    ...recommendationService.getState(),
    anomalies: anomalyService.getAnomalies(),
    notifications: activityService.getNotifications(),
    timeline: activityService.getEvents(),
    timestamp: latestSnapshot.timestamp,
  });
  return res.status(200).json({ status: 'ok', alert: resolved, ...state });
});

// Feature 3: Historical Analytics REST endpoint
app.get('/api/analytics', (req, res) => {
  const tf = req.query.timeframe || 'hourly';
  if (!VALID_TIMEFRAMES.has(tf)) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid timeframe. Expected one of: hourly, daily, weekly.',
    });
  }
  return res.status(200).json(buildAnalyticsReport(ringBuffer, tf));
});

// Feature 4: Recommendation Engine REST endpoints
app.get('/api/recommendations', (_req, res) => {
  res.status(200).json(recommendationService.getState());
});

app.patch('/api/recommendations/:id/status', requireAdmin, (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!VALID_REC_STATUSES.has(status)) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid status. Expected: Pending, In Progress, or Completed.',
    });
  }
  const updated = recommendationService.updateStatus(id, status);
  if (!updated) {
    return res.status(404).json({ status: 'error', message: 'Recommendation not found.' });
  }
  if (status === 'Completed') {
    activityService.recordEvent({
      type: 'recommendation',
      title: `Recommendation completed`,
      message: `${updated.nodeName}: ${updated.title}`,
      nodeId: updated.nodeId,
      nodeName: updated.nodeName,
      priority: 'Low',
    });
  }
  const state = recommendationService.getState();
  io.emit('recommendations_updated', state);
  io.emit('timeline_updated', activityService.getEvents());
  return res.status(200).json({ status: 'ok', recommendation: updated, ...state });
});

// Feature 6: Notification Centre REST endpoints
app.get('/api/notifications', (_req, res) => {
  res.status(200).json({ notifications: activityService.getNotifications() });
});

app.post('/api/notifications/:id/read', (req, res) => {
  const item = activityService.markRead(req.params.id);
  if (!item) {
    return res.status(404).json({ status: 'error', message: 'Notification not found.' });
  }
  const notifications = activityService.getNotifications();
  io.emit('notifications_updated', notifications);
  return res.status(200).json({ status: 'ok', notifications });
});

app.post('/api/notifications/read-all', (_req, res) => {
  const notifications = activityService.markAllRead();
  io.emit('notifications_updated', notifications);
  return res.status(200).json({ status: 'ok', notifications });
});

app.delete('/api/notifications', (_req, res) => {
  const notifications = activityService.clearNotifications();
  io.emit('notifications_updated', notifications);
  return res.status(200).json({ status: 'ok', notifications });
});

// Feature 8: Environmental Activity Timeline
app.get('/api/timeline', (req, res) => {
  const { type, nodeId, date } = req.query;
  res.status(200).json({
    events: activityService.getEvents({ type, nodeId, date }),
  });
});

// Feature 9: Admin Configuration Panel (no auth claimed)
app.get('/api/config', (_req, res) => {
  res.status(200).json({
    thresholds: configService.getThresholds(),
    simulator: configService.getSimulatorConfig(),
    locations: simulator.getLocations(),
  });
});

app.put('/api/config/thresholds', requireAdmin, (req, res) => {
  const result = configService.updateThresholds(req.body);
  if (result.error) {
    return res.status(400).json({ status: 'error', message: result.error });
  }
  activityService.recordEvent({
    type: 'config',
    title: `Alert thresholds updated by ${req.user.username}`,
    message: `${req.user.username} updated environmental alert threshold rules.`,
    priority: 'Low',
  });
  io.emit('config_updated', {
    thresholds: result.thresholds,
    simulator: configService.getSimulatorConfig(),
    locations: simulator.getLocations(),
  });
  io.emit('timeline_updated', activityService.getEvents());
  return res.status(200).json({ status: 'ok', thresholds: result.thresholds });
});

app.put('/api/config/simulator', requireAdmin, (req, res) => {
  const result = configService.updateSimulatorConfig(req.body);
  if (result.error) {
    return res.status(400).json({ status: 'error', message: result.error });
  }
  scheduleTickLoop();
  activityService.recordEvent({
    type: 'config',
    title: 'Simulator configuration updated',
    message: `Interval: ${result.simulator.tickIntervalMs}ms, Z-threshold: ${result.simulator.anomalyZThreshold}, Status: ${
      result.simulator.running ? 'Running' : 'Paused'
    }.`,
    priority: 'Low',
  });
  io.emit('config_updated', {
    thresholds: configService.getThresholds(),
    simulator: result.simulator,
    locations: simulator.getLocations(),
  });
  io.emit('timeline_updated', activityService.getEvents());
  return res.status(200).json({ status: 'ok', simulator: result.simulator });
});

app.put('/api/config/locations/:nodeId', requireAdmin, (req, res) => {
  const updated = simulator.updateLocation(req.params.nodeId, req.body || {});
  if (!updated) {
    return res.status(404).json({ status: 'error', message: 'Location not found.' });
  }
  activityService.recordEvent({
    type: 'config',
    title: `Location updated (${updated.nodeId})`,
    message: `Renamed/updated to ${updated.nodeName} (${updated.zone}).`,
    nodeId: updated.nodeId,
    nodeName: updated.nodeName,
    priority: 'Low',
  });
  io.emit('config_updated', {
    thresholds: configService.getThresholds(),
    simulator: configService.getSimulatorConfig(),
    locations: simulator.getLocations(),
  });
  io.emit('timeline_updated', activityService.getEvents());
  return res.status(200).json({ status: 'ok', location: updated });
});

// Feature 11: Statistical Anomaly Detection
app.get('/api/anomalies', (_req, res) => {
  res.status(200).json({ anomalies: anomalyService.getAnomalies() });
});

// Feature 12: Environmental Incident Reporting
app.get('/api/incidents', (_req, res) => {
  res.status(200).json({ incidents: incidentService.getIncidents() });
});

app.post('/api/incidents', (req, res) => {
  const result = incidentService.createIncident(req.body || {});
  if (result.error) {
    return res.status(400).json({ status: 'error', message: result.error });
  }
  const inc = result.incident;
  activityService.recordEvent({
    type: 'incident',
    title: `Incident reported (${inc.category})`,
    message: inc.description,
    nodeId: inc.nodeId,
    nodeName: inc.nodeName,
    priority: inc.priority,
    timestamp: inc.createdAt,
  });
  activityService.pushNotification({
    title: `New Incident: ${inc.nodeName}`,
    message: `${inc.category} (${inc.priority}) — ${inc.description}`,
    priority: inc.priority,
    nodeId: inc.nodeId,
    nodeName: inc.nodeName,
    category: 'incident',
    timestamp: inc.createdAt,
  });
  const incidents = incidentService.getIncidents();
  io.emit('incidents_updated', incidents);
  io.emit('notifications_updated', activityService.getNotifications());
  io.emit('timeline_updated', activityService.getEvents());
  return res.status(201).json({ status: 'ok', incident: inc, incidents });
});

app.patch('/api/incidents/:id/status', requireAdmin, (req, res) => {
  const result = incidentService.updateStatus(req.params.id, req.body?.status);
  if (result.error) {
    return res.status(400).json({ status: 'error', message: result.error });
  }
  const inc = result.incident;
  activityService.recordEvent({
    type: 'incident',
    title: `Incident ${inc.status}`,
    message: `${inc.nodeName} (${inc.category}) marked ${inc.status}.`,
    nodeId: inc.nodeId,
    nodeName: inc.nodeName,
    priority: 'Low',
  });
  const incidents = incidentService.getIncidents();
  io.emit('incidents_updated', incidents);
  io.emit('timeline_updated', activityService.getEvents());
  return res.status(200).json({ status: 'ok', incident: inc, incidents });
});

// Feature 13: Sustainability Goals
app.get('/api/goals', (_req, res) => {
  res.status(200).json({ goals: configService.getGoals() });
});

app.put('/api/goals', requireAdmin, (req, res) => {
  const result = configService.updateGoals(req.body);
  if (result.error) {
    return res.status(400).json({ status: 'error', message: result.error });
  }
  io.emit('goals_updated', result.goals);
  return res.status(200).json({ status: 'ok', goals: result.goals });
});

// Feature 15: Advanced Data Export (CSV & JSON)
app.get('/api/export', (req, res) => {
  const { dataset = 'telemetry', format = 'json', nodeId = 'all', from, to, params } =
    req.query;
  const fromTs = from ? new Date(from).getTime() : null;
  const toTs = to ? new Date(to).getTime() : null;

  const filterByDateAndNode = (items, tsField = 'timestamp') => {
    return items.filter((item) => {
      if (nodeId !== 'all' && item.nodeId !== nodeId) return false;
      const t = new Date(item[tsField] || item.createdAt || item.timestamp).getTime();
      if (fromTs && Number.isFinite(fromTs) && t < fromTs) return false;
      if (toTs && Number.isFinite(toTs) && t > toTs) return false;
      return true;
    });
  };

  let records = [];
  if (dataset === 'telemetry') {
    const all = Object.values(ringBuffer.getAllHistory(100)).flat();
    records = filterByDateAndNode(all, 'timestamp');
    if (params) {
      const keep = new Set(String(params).split(',').map((s) => s.trim()));
      records = records.map((r) => {
        const base = {
          timestamp: r.timestamp,
          nodeId: r.nodeId,
          nodeName: r.nodeName,
          sustainabilityIndex: r.sustainabilityIndex,
        };
        for (const k of keep) {
          if (r[k] !== undefined) base[k] = r[k];
        }
        return base;
      });
    }
  } else if (dataset === 'alerts') {
    const st = alertService.getState();
    records = filterByDateAndNode([...st.activeAlerts, ...st.alertHistory], 'createdAt');
  } else if (dataset === 'incidents') {
    records = filterByDateAndNode(incidentService.getIncidents(), 'createdAt');
  } else if (dataset === 'analytics') {
    const report = buildAnalyticsReport(ringBuffer, 'hourly');
    if (format === 'json') {
      res.setHeader('Content-Disposition', 'attachment; filename="campus-analytics.json"');
      return res.status(200).json(report);
    }
    records = Object.values(report.locations).map((loc) => ({
      nodeId: loc.nodeId,
      nodeName: loc.nodeName,
      sampleCount: loc.sampleCount,
      sustainabilityAvg: loc.sustainabilityIndex.avg,
      pm25Avg: loc.parameters.pm25.avg,
      pm10Avg: loc.parameters.pm10.avg,
      gasAvg: loc.parameters.gas_ppm.avg,
      noiseAvg: loc.parameters.noise_db.avg,
      energyAvg: loc.parameters.energy_kwh.avg,
      wasteAvg: loc.parameters.waste_fill_pct.avg,
    }));
  } else {
    return res.status(400).json({ status: 'error', message: 'Invalid dataset parameter.' });
  }

  if (format === 'csv') {
    if (records.length === 0) {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${dataset}-export.csv"`);
      return res.status(200).send('');
    }
    const keys = Object.keys(records[0]);
    const escape = (v) => {
      const s = String(v ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const csv = [
      keys.join(','),
      ...records.map((row) => keys.map((k) => escape(row[k])).join(',')),
    ].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${dataset}-export.csv"`);
    return res.status(200).send(csv);
  }

  res.setHeader('Content-Disposition', `attachment; filename="${dataset}-export.json"`);
  return res.status(200).json({ dataset, count: records.length, records });
});

// Express error-handling middleware
app.use((err, _req, res, _next) => {
  console.error('[Express Error]', err);
  res.status(500).json({ status: 'error', message: 'Internal server error' });
});

// Socket.io connection lifecycle
io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);

  socket.emit('initial_state', {
    nodes: latestSnapshot.packets,
    history: ringBuffer.getAllHistory(100),
    ...alertService.getState(),
    ...recommendationService.getState(),
    anomalies: anomalyService.getAnomalies(),
    incidents: incidentService.getIncidents(),
    notifications: activityService.getNotifications(),
    timeline: activityService.getEvents(),
    goals: configService.getGoals(),
    config: {
      thresholds: configService.getThresholds(),
      simulator: configService.getSimulatorConfig(),
      locations: simulator.getLocations(),
    },
    timestamp: latestSnapshot.timestamp,
  });

  socket.on('trigger_anomaly', (payload = {}) => {
    if (!payload || typeof payload !== 'object') {
      socket.emit('simulation_error', { message: 'Invalid anomaly payload.' });
      return;
    }

    const user = authService.verifyToken(payload.token);
    if (!user || user.role !== 'admin') {
      socket.emit('simulation_error', { message: 'Admin login required to trigger fault injection.' });
      return;
    }

    const { type, nodeId } = payload;
    if (!VALID_ANOMALY_TYPES.has(type)) {
      socket.emit('simulation_error', {
        message: `Invalid anomaly type "${type}". Expected one of: air, noise, energy, waste.`,
      });
      return;
    }

    if (nodeId !== undefined && nodeId !== null && !VALID_NODE_IDS.has(nodeId)) {
      socket.emit('simulation_error', { message: `Invalid nodeId "${nodeId}".` });
      return;
    }

    const result = simulator.triggerAnomaly(type, nodeId);
    if (result) {
      latestSnapshot = simulator.tick(null, configService.getThresholds(), airQualityService.getLatest());
      const sideEffects = processTickSideEffects(latestSnapshot, true);
      io.emit('sensor_update', {
        nodes: latestSnapshot.packets,
        ...sideEffects.alertState,
        ...sideEffects.recState,
        anomalies: sideEffects.anomalies,
        notifications: sideEffects.notifications,
        timeline: sideEffects.timeline,
        timestamp: latestSnapshot.timestamp,
      });
    }
  });

  socket.on('live_mic_noise', (payload = {}) => {
    const { nodeId, noise_db, active = true } = payload || {};
    if (nodeId !== undefined && nodeId !== null && !VALID_NODE_IDS.has(nodeId)) {
      return;
    }
    const db = Number(noise_db);
    if (active && (!Number.isFinite(db) || db < 20 || db > 120)) {
      return;
    }
    const res = simulator.setLiveMicNoise(nodeId, db, active);
    if (res && active) {
      latestSnapshot = simulator.tick(null, configService.getThresholds(), airQualityService.getLatest());
      const sideEffects = processTickSideEffects(latestSnapshot, false);
      io.emit('sensor_update', {
        nodes: latestSnapshot.packets,
        ...sideEffects.alertState,
        ...sideEffects.recState,
        anomalies: sideEffects.anomalies,
        notifications: sideEffects.notifications,
        timeline: sideEffects.timeline,
        timestamp: latestSnapshot.timestamp,
      });
    }
  });

  socket.on('reset_nodes', (payload = {}) => {
    const user = authService.verifyToken(payload?.token);
    if (!user || user.role !== 'admin') {
      socket.emit('simulation_error', { message: 'Admin login required to reset nodes.' });
      return;
    }
    simulator.setLiveMicNoise('node-1', 0, false);
    simulator.setLiveMicNoise('node-2', 0, false);
    simulator.setLiveMicNoise('node-3', 0, false);
    simulator.resetNodes();
    latestSnapshot = simulator.tick(null, configService.getThresholds(), airQualityService.getLatest());
    alertService.resolveAll(latestSnapshot.timestamp);
    const sideEffects = processTickSideEffects(latestSnapshot);
    io.emit('sensor_update', {
      nodes: latestSnapshot.packets,
      ...sideEffects.alertState,
      ...sideEffects.recState,
      anomalies: sideEffects.anomalies,
      notifications: sideEffects.notifications,
      timeline: sideEffects.timeline,
      timestamp: latestSnapshot.timestamp,
      reset: true,
    });
  });

  socket.on('disconnect', (reason) => {
    console.log(`[Socket.io] Client disconnected: ${socket.id} (${reason})`);
  });
});

let tickTimer = null;
function scheduleTickLoop() {
  if (tickTimer) {
    clearInterval(tickTimer);
    tickTimer = null;
  }
  const simCfg = configService.getSimulatorConfig();
  if (!simCfg.running) return;

  tickTimer = setInterval(() => {
    latestSnapshot = simulator.tick(null, configService.getThresholds(), airQualityService.getLatest());
    const sideEffects = processTickSideEffects(latestSnapshot);
    io.emit('sensor_update', {
      nodes: latestSnapshot.packets,
      ...sideEffects.alertState,
      ...sideEffects.recState,
      anomalies: sideEffects.anomalies,
      notifications: sideEffects.notifications,
      timeline: sideEffects.timeline,
      timestamp: latestSnapshot.timestamp,
    });
  }, simCfg.tickIntervalMs);
}

scheduleTickLoop();

server.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(` Smart Environmental Monitoring Digital Twin Server`);
  console.log(` Listening on http://localhost:${PORT}`);
  console.log(`==================================================`);
});
