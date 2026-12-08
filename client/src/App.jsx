import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import HeaderBar from './components/HeaderBar';
import Sidebar from './components/Sidebar';
import NotificationDrawer from './components/NotificationDrawer';
import GlobalAlertBanner from './components/GlobalAlertBanner';
import CampusOverview from './components/CampusOverview';
import SustainabilityHero from './components/SustainabilityHero';
import DomainScorecards from './components/DomainScorecards';
import LiveTrendCharts from './components/LiveTrendCharts';
import AlertsFeed from './components/AlertsFeed';
import TelemetryTable from './components/TelemetryTable';
import SimulationControls from './components/SimulationControls';
import CampusMapPage from './components/CampusMapPage';
import AlertsPage from './components/AlertsPage';
import AnalyticsPage from './components/AnalyticsPage';
import RecommendationsPage from './components/RecommendationsPage';
import ReportsPage from './components/ReportsPage';
import LeaderboardPage from './components/LeaderboardPage';
import TimelinePage from './components/TimelinePage';
import AnomaliesPage from './components/AnomaliesPage';
import IncidentsPage from './components/IncidentsPage';
import GoalsPage from './components/GoalsPage';
import WhatIfPage from './components/WhatIfPage';
import ExportPage from './components/ExportPage';
import AdminConfigPage from './components/AdminConfigPage';
import SystemHealthPage from './components/SystemHealthPage';
import LoginModal from './components/LoginModal';
import {
  DEFAULT_WEIGHTS,
  aggregateCampusAverage,
  calculateWeightedIndex,
  round2,
} from './utils/scoring';
import { exportReadingsToCSV } from './utils/csvExport';
import { API_BASE } from './utils/apiConfig';

const MAX_HISTORY_PER_NODE = 100;
const CHART_POINTS = 25;

export default function App() {
  const socketRef = useRef(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [isConnected, setIsConnected] = useState(false);
  const [selectedNode, setSelectedNode] = useState('all');
  const [latestNodes, setLatestNodes] = useState([]);
  const [historyMap, setHistoryMap] = useState({});
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [alertHistory, setAlertHistory] = useState([]);
  const [activeRecommendations, setActiveRecommendations] = useState([]);
  const [recommendationHistory, setRecommendationHistory] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [timeline, setTimeline] = useState([]);
  const [goals, setGoals] = useState({
    targetSustainabilityIndex: 75,
    maxPm25: 40,
    maxEnergyKwh: 18,
    maxWasteFillPct: 60,
  });
  const [config, setConfig] = useState({
    thresholds: null,
    simulator: { tickIntervalMs: 3000, anomalyZThreshold: 2.2, running: true },
    locations: [],
  });
  const [lastUpdated, setLastUpdated] = useState(null);
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [theme, setTheme] = useState(() => localStorage.getItem('evs_theme') || 'dark');
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('evs_auth_token') || '');
  const [authUser, setAuthUser] = useState({ username: 'viewer', role: 'viewer' });
  const [loginOpen, setLoginOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem('evs_sidebar_collapsed') === 'true'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('evs_sidebar_collapsed', String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (!authToken) {
      setAuthUser({ username: 'viewer', role: 'viewer' });
      return;
    }
    fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setAuthUser(data.user);
        } else {
          localStorage.removeItem('evs_auth_token');
          setAuthToken('');
          setAuthUser({ username: 'viewer', role: 'viewer' });
        }
      })
      .catch(() => {});
  }, [authToken]);

  useEffect(() => {
    const isDarkMode = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDarkMode);
    localStorage.setItem('evs_theme', theme);
  }, [theme]);

  const isDark = theme === 'dark';

  useEffect(() => {
    const socket = io(API_BASE, {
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
      if (payload?.activeAlerts) setActiveAlerts(payload.activeAlerts);
      if (payload?.alertHistory) setAlertHistory(payload.alertHistory);
      if (payload?.activeRecommendations) setActiveRecommendations(payload.activeRecommendations);
      if (payload?.recommendationHistory) setRecommendationHistory(payload.recommendationHistory);
      if (payload?.anomalies) setAnomalies(payload.anomalies);
      if (payload?.incidents) setIncidents(payload.incidents);
      if (payload?.notifications) setNotifications(payload.notifications);
      if (payload?.timeline) setTimeline(payload.timeline);
      if (payload?.goals) setGoals(payload.goals);
      if (payload?.config) setConfig(payload.config);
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
          if (existing.length > MAX_HISTORY_PER_NODE) existing.shift();
          next[packet.nodeId] = existing;
        }
        return next;
      });

      if (payload.activeAlerts) setActiveAlerts(payload.activeAlerts);
      if (payload.alertHistory) setAlertHistory(payload.alertHistory);
      if (payload.activeRecommendations) setActiveRecommendations(payload.activeRecommendations);
      if (payload.recommendationHistory) setRecommendationHistory(payload.recommendationHistory);
      if (payload.anomalies) setAnomalies(payload.anomalies);
      if (payload.notifications) setNotifications(payload.notifications);
      if (payload.timeline) setTimeline(payload.timeline);
    };

    const handleAlertsUpdated = (st) => {
      if (st?.activeAlerts) setActiveAlerts(st.activeAlerts);
      if (st?.alertHistory) setAlertHistory(st.alertHistory);
    };
    const handleRecsUpdated = (st) => {
      if (st?.activeRecommendations) setActiveRecommendations(st.activeRecommendations);
      if (st?.recommendationHistory) setRecommendationHistory(st.recommendationHistory);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('initial_state', handleInitialState);
    socket.on('sensor_update', handleSensorUpdate);
    socket.on('alerts_updated', handleAlertsUpdated);
    socket.on('recommendations_updated', handleRecsUpdated);
    socket.on('notifications_updated', setNotifications);
    socket.on('incidents_updated', setIncidents);
    socket.on('timeline_updated', setTimeline);
    socket.on('goals_updated', setGoals);
    socket.on('config_updated', setConfig);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('initial_state', handleInitialState);
      socket.off('sensor_update', handleSensorUpdate);
      socket.off('alerts_updated', handleAlertsUpdated);
      socket.off('recommendations_updated', handleRecsUpdated);
      socket.off('notifications_updated', setNotifications);
      socket.off('incidents_updated', setIncidents);
      socket.off('timeline_updated', setTimeline);
      socket.off('goals_updated', setGoals);
      socket.off('config_updated', setConfig);
      socket.disconnect();
    };
  }, []);

  const campusAverageData = useMemo(
    () => (latestNodes.length > 0 ? aggregateCampusAverage(latestNodes) : null),
    [latestNodes]
  );

  const currentData = useMemo(() => {
    if (latestNodes.length === 0) return null;
    if (selectedNode === 'all') return campusAverageData;
    return latestNodes.find((n) => n.nodeId === selectedNode) || campusAverageData;
  }, [latestNodes, selectedNode, campusAverageData]);

  const campusAverageIndex = useMemo(
    () => (campusAverageData ? calculateWeightedIndex(campusAverageData.scores, weights) : 0),
    [campusAverageData, weights]
  );

  const dynamicIndex = useMemo(
    () => (currentData ? calculateWeightedIndex(currentData.scores, weights) : 0),
    [currentData, weights]
  );

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const chartData = useMemo(() => {
    const formatTime = (ts) =>
      new Date(ts).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

    if (selectedNode !== 'all') {
      return (historyMap[selectedNode] || []).slice(-CHART_POINTS).map((item) => ({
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

  const handleLogin = useCallback(async (username, password) => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.message || 'Login failed.' };
      localStorage.setItem('evs_auth_token', data.token);
      setAuthToken(data.token);
      setAuthUser(data.user);
      return { user: data.user };
    } catch {
      return { error: 'Network error while signing in.' };
    }
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('evs_auth_token');
    setAuthToken('');
    setAuthUser({ username: 'viewer', role: 'viewer' });
  }, []);

  const handleTriggerAnomaly = useCallback(
    (type, nodeId) => {
      if (authUser.role !== 'admin') {
        setLoginOpen(true);
        return;
      }
      socketRef.current?.emit('trigger_anomaly', { type, nodeId, token: authToken });
    },
    [authToken, authUser.role]
  );

  const handleResetNodes = useCallback(() => {
    if (authUser.role !== 'admin') {
      setLoginOpen(true);
      return;
    }
    socketRef.current?.emit('reset_nodes', { token: authToken });
  }, [authToken, authUser.role]);

  const handleLiveMicNoise = useCallback((payload) => {
    socketRef.current?.emit('live_mic_noise', payload);
  }, []);

  const authHeaders = useMemo(
    () => (authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    [authToken]
  );

  const handleAcknowledgeAlert = useCallback(
    async (alertId) => {
      const res = await fetch(`${API_BASE}/api/alerts/${alertId}/acknowledge`, {
        method: 'POST',
        headers: authHeaders,
      });
      if (res.status === 401) {
        setLoginOpen(true);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.activeAlerts) setActiveAlerts(data.activeAlerts);
        if (data.alertHistory) setAlertHistory(data.alertHistory);
      }
    },
    [authHeaders]
  );

  const handleResolveAlert = useCallback(
    async (alertId) => {
      const res = await fetch(`${API_BASE}/api/alerts/${alertId}/resolve`, {
        method: 'POST',
        headers: authHeaders,
      });
      if (res.status === 401) {
        setLoginOpen(true);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.activeAlerts) setActiveAlerts(data.activeAlerts);
        if (data.alertHistory) setAlertHistory(data.alertHistory);
      }
    },
    [authHeaders]
  );

  const handleUpdateRecommendationStatus = useCallback(
    async (recId, status) => {
      const res = await fetch(`${API_BASE}/api/recommendations/${recId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        setLoginOpen(true);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.activeRecommendations) setActiveRecommendations(data.activeRecommendations);
        if (data.recommendationHistory) setRecommendationHistory(data.recommendationHistory);
      }
    },
    [authHeaders]
  );

  const handleMarkNotifRead = useCallback(async (id) => {
    const res = await fetch(`${API_BASE}/api/notifications/${id}/read`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      if (data.notifications) setNotifications(data.notifications);
    }
  }, []);

  const handleMarkAllNotifsRead = useCallback(async () => {
    const res = await fetch(`${API_BASE}/api/notifications/read-all`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      if (data.notifications) setNotifications(data.notifications);
    }
  }, []);

  const handleClearNotifs = useCallback(async () => {
    const res = await fetch(`${API_BASE}/api/notifications`, { method: 'DELETE' });
    if (res.ok) setNotifications([]);
  }, []);

  const handleCreateIncident = useCallback(async (payload) => {
    const res = await fetch(`${API_BASE}/api/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) return { error: data.message || 'Failed to submit incident.' };
    if (data.incidents) setIncidents(data.incidents);
    return { incident: data.incident };
  }, []);

  const handleUpdateIncidentStatus = useCallback(
    async (id, status) => {
      const res = await fetch(`${API_BASE}/api/incidents/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        setLoginOpen(true);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.incidents) setIncidents(data.incidents);
      }
    },
    [authHeaders]
  );

  const handleSaveGoals = useCallback(
    async (nextGoals) => {
      const res = await fetch(`${API_BASE}/api/goals`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(nextGoals),
      });
      const data = await res.json();
      if (res.status === 401) {
        setLoginOpen(true);
        return { error: 'Admin login required.' };
      }
      if (!res.ok) return { error: data.message || 'Failed to save goals.' };
      if (data.goals) setGoals(data.goals);
      return { goals: data.goals };
    },
    [authHeaders]
  );

  const handleSaveThresholds = useCallback(
    async (nextThresholds) => {
      const res = await fetch(`${API_BASE}/api/config/thresholds`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(nextThresholds),
      });
      const data = await res.json();
      if (res.status === 401) {
        setLoginOpen(true);
        return { error: 'Admin login required.' };
      }
      if (!res.ok) return { error: data.message || 'Failed to save thresholds.' };
      return { thresholds: data.thresholds };
    },
    [authHeaders]
  );

  const handleSaveSimulator = useCallback(
    async (nextSim) => {
      const res = await fetch(`${API_BASE}/api/config/simulator`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(nextSim),
      });
      const data = await res.json();
      if (res.status === 401) {
        setLoginOpen(true);
        return { error: 'Admin login required.' };
      }
      if (!res.ok) return { error: data.message || 'Failed to save simulator config.' };
      return { simulator: data.simulator };
    },
    [authHeaders]
  );

  const handleSaveLocation = useCallback(
    async (nodeId, payload) => {
      const res = await fetch(`${API_BASE}/api/config/locations/${nodeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.status === 401) {
        setLoginOpen(true);
        return { error: 'Admin login required.' };
      }
      if (!res.ok) return { error: data.message || 'Failed to update location.' };
      return { location: data.location };
    },
    [authHeaders]
  );

  const handleExportCSV = useCallback(
    (nodeOverride) => {
      const target = typeof nodeOverride === 'string' ? nodeOverride : selectedNode;
      exportReadingsToCSV(historyMap, target);
    },
    [historyMap, selectedNode]
  );

  const handleViewNode = useCallback((nodeId) => {
    setSelectedNode(nodeId);
    setActiveTab('overview');
  }, []);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeAlertCount={activeAlerts.length}
        pendingRecCount={activeRecommendations.length}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <HeaderBar
          selectedNode={selectedNode}
          onSelectNode={setSelectedNode}
          isConnected={isConnected}
          lastUpdated={lastUpdated}
          onExportCSV={() => handleExportCSV(selectedNode)}
          unreadNotifCount={unreadNotifCount}
          onOpenNotifications={() => setNotifOpen(true)}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          authUser={authUser}
          onOpenLogin={() => setLoginOpen(true)}
          onLogout={handleLogout}
          onToggleMobileMenu={() => setMobileMenuOpen((o) => !o)}
          onToggleDesktopSidebar={() => setSidebarCollapsed((c) => !c)}
        />

        <LoginModal
          isOpen={loginOpen}
          onClose={() => setLoginOpen(false)}
          onLogin={handleLogin}
        />

        <NotificationDrawer
          isOpen={notifOpen}
          onClose={() => setNotifOpen(false)}
          notifications={notifications}
          onMarkRead={handleMarkNotifRead}
          onMarkAllRead={handleMarkAllNotifsRead}
          onClearAll={handleClearNotifs}
        />

        <GlobalAlertBanner
          alerts={activeAlerts}
          selectedNode={selectedNode}
          onViewNode={handleViewNode}
          onDismiss={handleAcknowledgeAlert}
          onResolve={handleResolveAlert}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-4 py-6 sm:px-6">
        {activeTab === 'overview' && (
          <>
            <CampusOverview
              nodes={latestNodes}
              selectedNode={selectedNode}
              onSelectNode={setSelectedNode}
              weights={weights}
              alerts={activeAlerts}
            />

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
                  isDark={isDark}
                />
              </div>
              <div className="lg:col-span-8">
                <DomainScorecards currentData={currentData} />
              </div>
            </section>

            <LiveTrendCharts
              chartData={chartData}
              selectedLocationLabel={currentData?.nodeName || 'All Nodes (Campus Average)'}
              isDark={isDark}
            />

            <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <AlertsFeed
                  alerts={activeAlerts}
                  selectedNode={selectedNode}
                  onViewNode={setSelectedNode}
                  onAcknowledge={handleAcknowledgeAlert}
                  onResolve={handleResolveAlert}
                  onOpenAlertsTab={() => setActiveTab('alerts')}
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

            <SimulationControls
              onTriggerAnomaly={handleTriggerAnomaly}
              onResetNodes={handleResetNodes}
              onLiveMicNoise={handleLiveMicNoise}
              selectedNode={selectedNode}
              isConnected={isConnected}
            />
          </>
        )}

        {activeTab === 'map' && (
          <CampusMapPage
            nodes={latestNodes}
            alerts={activeAlerts}
            weights={weights}
            selectedNode={selectedNode}
            onSelectNode={setSelectedNode}
            onReturnToOverview={() => setActiveTab('overview')}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsPage historyMap={historyMap} latestNodes={latestNodes} isDark={isDark} />
        )}

        {activeTab === 'alerts' && (
          <AlertsPage
            activeAlerts={activeAlerts}
            alertHistory={alertHistory}
            onAcknowledge={handleAcknowledgeAlert}
            onResolve={handleResolveAlert}
            onViewNode={handleViewNode}
          />
        )}

        {activeTab === 'recommendations' && (
          <RecommendationsPage
            activeRecommendations={activeRecommendations}
            recommendationHistory={recommendationHistory}
            onUpdateStatus={handleUpdateRecommendationStatus}
          />
        )}

        {activeTab === 'reports' && (
          <ReportsPage
            latestNodes={latestNodes}
            historyMap={historyMap}
            activeAlerts={activeAlerts}
            alertHistory={alertHistory}
            activeRecommendations={activeRecommendations}
            recommendationHistory={recommendationHistory}
            weights={weights}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardPage
            nodes={latestNodes}
            historyMap={historyMap}
            weights={weights}
            onSelectNode={handleViewNode}
          />
        )}

        {activeTab === 'timeline' && <TimelinePage events={timeline} />}

        {activeTab === 'anomalies' && (
          <AnomaliesPage
            anomalies={anomalies}
            zThreshold={config?.simulator?.anomalyZThreshold ?? 2.2}
          />
        )}

        {activeTab === 'incidents' && (
          <IncidentsPage
            incidents={incidents}
            onCreateIncident={handleCreateIncident}
            onUpdateStatus={handleUpdateIncidentStatus}
          />
        )}

        {activeTab === 'goals' && (
          <GoalsPage
            goals={goals}
            latestNodes={latestNodes}
            historyMap={historyMap}
            weights={weights}
            onSaveGoals={handleSaveGoals}
          />
        )}

        {activeTab === 'whatif' && (
          <WhatIfPage latestNodes={latestNodes} weights={weights} />
        )}

        {activeTab === 'export' && <ExportPage />}

        {activeTab === 'admin' && (
          <AdminConfigPage
            config={config}
            onSaveThresholds={handleSaveThresholds}
            onSaveSimulator={handleSaveSimulator}
            onSaveLocation={handleSaveLocation}
          />
        )}

        {activeTab === 'health' && (
          <SystemHealthPage isConnected={isConnected} lastUpdated={lastUpdated} />
        )}
        </main>
      </div>
    </div>
  );
}
