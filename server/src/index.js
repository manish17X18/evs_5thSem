import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';
import { NodeRingBuffer } from './ringBuffer.js';
import { IoTSimulator } from './simulator.js';

const PORT = process.env.PORT || 4000;
const TICK_INTERVAL_MS = 3000;

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

const ringBuffer = new NodeRingBuffer(100);
const simulator = new IoTSimulator(ringBuffer);

// Seed 15 historical ticks so charts have immediate context on first load
simulator.seedHistory(15);

let latestSnapshot = simulator.tick();

// Health & REST endpoints for initial hydration or debugging
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    uptimeSeconds: Math.round(process.uptime()),
    nodesCount: 3,
    tickIntervalMs: TICK_INTERVAL_MS,
  });
});

app.get('/api/snapshot', (_req, res) => {
  res.json({
    nodes: latestSnapshot.packets,
    history: ringBuffer.getAllHistory(100),
    timestamp: latestSnapshot.timestamp,
  });
});

// Socket.io connection lifecycle
io.on('connection', (socket) => {
  console.log(`[Socket.io] Client connected: ${socket.id}`);

  // Send immediate initial state + ring buffer history
  socket.emit('initial_state', {
    nodes: latestSnapshot.packets,
    history: ringBuffer.getAllHistory(100),
    alerts: latestSnapshot.alerts,
    timestamp: latestSnapshot.timestamp,
  });

  // Handle interactive anomaly trigger from frontend Simulation Controls
  socket.on('trigger_anomaly', ({ type, nodeId } = {}) => {
    const result = simulator.triggerAnomaly(type, nodeId);
    if (result) {
      console.log(
        `[Simulator] Anomaly triggered: ${result.type} on ${result.nodeName} (${result.nodeId})`
      );
      latestSnapshot = simulator.tick();
      io.emit('sensor_update', {
        nodes: latestSnapshot.packets,
        alerts: latestSnapshot.alerts,
        timestamp: latestSnapshot.timestamp,
      });
    }
  });

  // Handle reset command from frontend Simulation Controls
  socket.on('reset_nodes', () => {
    console.log('[Simulator] Resetting all nodes to normal baseline');
    simulator.resetNodes();
    latestSnapshot = simulator.tick();
    io.emit('sensor_update', {
      nodes: latestSnapshot.packets,
      alerts: latestSnapshot.alerts,
      timestamp: latestSnapshot.timestamp,
      reset: true,
    });
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.io] Client disconnected: ${socket.id}`);
  });
});

// Broadcast virtual IoT telemetry every 3 seconds
setInterval(() => {
  latestSnapshot = simulator.tick();
  io.emit('sensor_update', {
    nodes: latestSnapshot.packets,
    alerts: latestSnapshot.alerts,
    timestamp: latestSnapshot.timestamp,
  });
}, TICK_INTERVAL_MS);

server.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(` Smart Environmental Monitoring Digital Twin Server`);
  console.log(` Listening on http://localhost:${PORT}`);
  console.log(` Broadcasting sensor_update every ${TICK_INTERVAL_MS / 1000}s`);
  console.log(`==================================================`);
});
