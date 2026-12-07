import React, { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import HeaderBar from './components/HeaderBar';
import GlobalAlertBanner from './components/GlobalAlertBanner';
import SustainabilityHero from './components/SustainabilityHero';
import DomainScorecards from './components/DomainScorecards';
import LiveTrendCharts from './components/LiveTrendCharts';
import AlertsFeed from './components/AlertsFeed';
import TelemetryTable from './components/TelemetryTable';
import SimulationControls from './components/SimulationControls';
import {
  DEFAULT_WEIGHTS,
  aggregateCampusAverage,
  calculateWeightedIndex,
  round2,
} from './utils/scoring';
import { exportReadingsToCSV } from './utils/csvExport';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';
const MAX_HISTORY_PER_NODE = 100;
const CHART_POINTS = 25;

export default function App() {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [selectedNode, setSelectedNode] = useState('all');
  const [latestNodes, setLatestNodes] = useState([]);
  const [historyMap, setHistoryMap] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('initial_state', (payload) => {
      if (payload?.nodes) {
        setLatestNodes(payload.nodes);
      }
      if (payload?.history) {
        setHistoryMap(payload.history);
      }
      if (payload?.alerts?.length) {
        setAlerts(payload.alerts.slice(0, 30));
      }
      if (payload?.timestamp) {
        setLastUpdated(payload.timestamp);
      }
    });

    socket.on('sensor_update', (payload) => {
      if (!payload?.nodes) return;

      setLatestNodes(payload.nodes);
      setLastUpdated(payload.timestamp || new Date().toISOString());

      // Append incoming node packets into client ring buffer (max 100/node)
      setHistoryMap((prev) => {
        const next = { ...prev };
        for (const packet of payload.nodes) {
          const existing = next[packet.nodeId] ? [...next[packet.nodeId]] : [];
          existing.push(packet);
          if (existing.length > MAX_HISTORY_PER_NODE) {
            existing.shift();
          }
          next[packet.nodeId] = existing;
        }
        return next;
      });

      if (payload.reset) {
        setAlerts([]);
      } else if (payload.alerts?.length) {
        setAlerts((prev) => [...payload.alerts, ...prev].slice(0, 30));
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  // Derive active view data (Campus Average or specific node)
  const currentData = useMemo(() => {
    if (latestNodes.length === 0) return null;
    if (selectedNode === 'all') {
      return aggregateCampusAverage(latestNodes);
    }
    return latestNodes.find((n) => n.nodeId === selectedNode) || latestNodes[0];
  }, [latestNodes, selectedNode]);

  // Dynamic Sustainability Index using live UI weights
  const dynamicIndex = useMemo(() => {
    if (!currentData) return 0;
    return calculateWeightedIndex(currentData.scores, weights);
  }, [currentData, weights]);

  // Build last 25 readings for Live Trend Charts
  const chartData = useMemo(() => {
    const formatTime = (ts) =>
      new Date(ts).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

    if (selectedNode !== 'all') {
      const list = (historyMap[selectedNode] || []).slice(-CHART_POINTS);
      return list.map((item) => ({
        ...item,
        timeLabel: formatTime(item.timestamp),
      }));
    }

    // Average across all nodes per tick index for Campus Average charts
    const nodeLists = Object.values(historyMap);
    if (nodeLists.length === 0) return [];
    const minLen = Math.min(...nodeLists.map((l) => l.length));
    const count = Math.min(minLen, CHART_POINTS);
    const result = [];

    for (let i = 0; i < count; i++) {
      const idxOffset = nodeLists.map((l) => l[l.length - count + i]);
      const n = idxOffset.length;
      const avg = idxOffset.reduce(
        (acc, item) => {
          acc.pm25 += item.pm25;
          acc.noise_db += item.noise_db;
          acc.energy_kwh += item.energy_kwh;
          acc.waste_fill_pct += item.waste_fill_pct;
          return acc;
        },
        { pm25: 0, noise_db: 0, energy_kwh: 0, waste_fill_pct: 0 }
      );
      result.push({
        timeLabel: formatTime(idxOffset[0].timestamp),
        pm25: round2(avg.pm25 / n),
        noise_db: round2(avg.noise_db / n),
        energy_kwh: round2(avg.energy_kwh / n),
        waste_fill_pct: round2(avg.waste_fill_pct / n),
      });
    }

    return result;
  }, [historyMap, selectedNode]);

  // Recent packets for Telemetry Table (most recent first)
  const recentTelemetryPackets = useMemo(() => {
    if (selectedNode !== 'all') {
      return [...(historyMap[selectedNode] || [])].reverse().slice(0, 18);
    }
    const combined = Object.values(historyMap).flat();
    combined.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    return combined.slice(0, 18);
  }, [historyMap, selectedNode]);

  const handleTriggerAnomaly = (type, nodeId) => {
    socketRef.current?.emit('trigger_anomaly', { type, nodeId });
  };

  const handleResetNodes = () => {
    socketRef.current?.emit('reset_nodes');
  };

  const handleDismissAlert = (alertId) => {
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  };

  const handleClearAlerts = () => {
    setAlerts([]);
  };

  const handleExportCSV = () => {
    exportReadingsToCSV(historyMap, selectedNode);
  };

  return (
    <div className="min-h-screen bg-[#DCD8CE] text-[#1C1917]">
      <HeaderBar
        selectedNode={selectedNode}
        onSelectNode={setSelectedNode}
        isConnected={isConnected}
        lastUpdated={lastUpdated}
        onExportCSV={handleExportCSV}
      />

      {/* Global Top Notification Banner (decoupled from node filter) */}
      <GlobalAlertBanner
        alerts={alerts}
        selectedNode={selectedNode}
        onViewNode={setSelectedNode}
        onDismiss={handleDismissAlert}
      />

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6">
        {/* Row 1: Sustainability Index Hero + 4 Domain Scorecards */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SustainabilityHero
              indexScore={dynamicIndex}
              nodeLabel={currentData?.nodeName || 'Connecting to Digital Twin...'}
              weights={weights}
              onWeightsChange={setWeights}
              onResetWeights={() => setWeights(DEFAULT_WEIGHTS)}
            />
          </div>
          <div className="lg:col-span-8">
            <DomainScorecards currentData={currentData} />
          </div>
        </section>

        {/* Row 2: Live Trend Charts */}
        <LiveTrendCharts chartData={chartData} />

        {/* Row 3: Global Smart Alerts Feed & Recent Data Log */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <AlertsFeed
              alerts={alerts}
              selectedNode={selectedNode}
              onViewNode={setSelectedNode}
              onDismiss={handleDismissAlert}
              onClearAll={handleClearAlerts}
            />
          </div>
          <div className="lg:col-span-7">
            <TelemetryTable packets={recentTelemetryPackets} weights={weights} />
          </div>
        </section>

        {/* Bottom Panel: Simulation Controls */}
        <SimulationControls
          onTriggerAnomaly={handleTriggerAnomaly}
          onResetNodes={handleResetNodes}
          selectedNode={selectedNode}
          isConnected={isConnected}
        />
      </main>
    </div>
  );
}
