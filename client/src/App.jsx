import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import HeaderBar from './components/HeaderBar';
import GlobalAlertBanner from './components/GlobalAlertBanner';
import CampusOverview from './components/CampusOverview';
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

/**
 * Merge incoming alerts into active alerts list, deduplicating by dedupKey (nodeId:domain)
 * so repeated 3s ticks update the existing alert's value/timestamp instead of spamming.
 */
function mergeAlerts(prevAlerts, incomingAlerts) {
  if (!incomingAlerts || incomingAlerts.length === 0) return prevAlerts;
  const map = new Map();
  for (const a of prevAlerts) {
    map.set(a.dedupKey || `${a.nodeId}:${a.domain}`, a);
  }
  for (const a of incomingAlerts) {
    map.set(a.dedupKey || `${a.nodeId}:${a.domain}`, a);
  }
  return Array.from(map.values())
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 30);
}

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

    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);

    const handleInitialState = (payload) => {
      if (payload?.nodes) setLatestNodes(payload.nodes);
      if (payload?.history) setHistoryMap(payload.history);
      if (payload?.alerts?.length) {
        setAlerts((prev) => mergeAlerts(prev, payload.alerts));
      }
      if (payload?.timestamp) setLastUpdated(payload.timestamp);
    };

    const handleSensorUpdate = (payload) => {
      if (!payload?.nodes) return;

      setLatestNodes(payload.nodes);
      setLastUpdated(payload.timestamp || new Date().toISOString());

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
        setAlerts((prev) => mergeAlerts(prev, payload.alerts));
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('initial_state', handleInitialState);
    socket.on('sensor_update', handleSensorUpdate);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('initial_state', handleInitialState);
      socket.off('sensor_update', handleSensorUpdate);
      socket.disconnect();
    };
  }, []);

  const campusAverageData = useMemo(() => {
    if (latestNodes.length === 0) return null;
    return aggregateCampusAverage(latestNodes);
  }, [latestNodes]);

  const currentData = useMemo(() => {
    if (latestNodes.length === 0) return null;
    if (selectedNode === 'all') return campusAverageData;
    return latestNodes.find((n) => n.nodeId === selectedNode) || campusAverageData;
  }, [latestNodes, selectedNode, campusAverageData]);

  const campusAverageIndex = useMemo(() => {
    if (!campusAverageData) return 0;
    return calculateWeightedIndex(campusAverageData.scores, weights);
  }, [campusAverageData, weights]);

  const dynamicIndex = useMemo(() => {
    if (!currentData) return 0;
    return calculateWeightedIndex(currentData.scores, weights);
  }, [currentData, weights]);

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
          acc.pm10 += item.pm10;
          acc.noise_db += item.noise_db;
          acc.energy_kwh += item.energy_kwh;
          acc.waste_fill_pct += item.waste_fill_pct;
          return acc;
        },
        { pm25: 0, pm10: 0, noise_db: 0, energy_kwh: 0, waste_fill_pct: 0 }
      );
      result.push({
        timeLabel: formatTime(idxOffset[0].timestamp),
        pm25: round2(avg.pm25 / n),
        pm10: round2(avg.pm10 / n),
        noise_db: round2(avg.noise_db / n),
        energy_kwh: round2(avg.energy_kwh / n),
        waste_fill_pct: round2(avg.waste_fill_pct / n),
      });
    }

    return result;
  }, [historyMap, selectedNode]);

  const handleTriggerAnomaly = useCallback((type, nodeId) => {
    socketRef.current?.emit('trigger_anomaly', { type, nodeId });
  }, []);

  const handleResetNodes = useCallback(() => {
    socketRef.current?.emit('reset_nodes');
  }, []);

  const handleDismissAlert = useCallback((alertId) => {
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  }, []);

  const handleClearAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

  const handleExportCSV = useCallback(
    (nodeOverride) => {
      const target = typeof nodeOverride === 'string' ? nodeOverride : selectedNode;
      exportReadingsToCSV(historyMap, target);
    },
    [historyMap, selectedNode]
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <HeaderBar
        selectedNode={selectedNode}
        onSelectNode={setSelectedNode}
        isConnected={isConnected}
        lastUpdated={lastUpdated}
        onExportCSV={() => handleExportCSV(selectedNode)}
      />

      <GlobalAlertBanner
        alerts={alerts}
        selectedNode={selectedNode}
        onViewNode={setSelectedNode}
        onDismiss={handleDismissAlert}
      />

      <main className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6">
        {/* Campus Overview: All 3 Locations */}
        <CampusOverview
          nodes={latestNodes}
          selectedNode={selectedNode}
          onSelectNode={setSelectedNode}
          weights={weights}
          alerts={alerts}
        />

        {/* Selected Location / Campus Analytics & Scorecards */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SustainabilityHero
              indexScore={dynamicIndex}
              campusAverageIndex={campusAverageIndex}
              selectedNode={selectedNode}
              nodeLabel={currentData?.nodeName || 'Connecting to Digital Twin...'}
              scores={currentData?.scores}
              weights={weights}
              onWeightsChange={setWeights}
              onResetWeights={() => setWeights(DEFAULT_WEIGHTS)}
            />
          </div>
          <div className="lg:col-span-8">
            <DomainScorecards currentData={currentData} />
          </div>
        </section>

        {/* Historical Trends (PM2.5, PM10, Noise, Energy, Waste) */}
        <LiveTrendCharts
          chartData={chartData}
          selectedLocationLabel={currentData?.nodeName || 'All Nodes (Campus Average)'}
        />

        {/* Alert Management & Live Telemetry Log */}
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
            <TelemetryTable
              historyMap={historyMap}
              selectedNode={selectedNode}
              weights={weights}
              onExportCSV={handleExportCSV}
            />
          </div>
        </section>

        {/* Separated Demo & Fault Injection Console */}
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
