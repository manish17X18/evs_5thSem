import React from 'react';
import {
  Activity,
  AlertOctagon,
  Award,
  BarChart3,
  Bell,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  HeartPulse,
  Leaf,
  Lightbulb,
  Lock,
  LogOut,
  Map,
  MapPin,
  Moon,
  Settings,
  ShieldAlert,
  Sun,
  Target,
  Wifi,
  WifiOff,
} from 'lucide-react';

const NODE_OPTIONS = [
  { value: 'all', label: 'All Nodes (Campus Average)' },
  { value: 'node-1', label: 'Node-01: Main Gate' },
  { value: 'node-2', label: 'Node-02: Academic Block' },
  { value: 'node-3', label: 'Node-03: Cafeteria & Hostel' },
];

export default function HeaderBar({
  activeTab,
  onSelectTab,
  selectedNode,
  onSelectNode,
  isConnected,
  lastUpdated,
  onExportCSV,
  activeAlertCount = 0,
  pendingRecCount = 0,
  unreadNotifCount = 0,
  onOpenNotifications,
  theme = 'dark',
  onToggleTheme,
  authUser = { username: 'viewer', role: 'viewer' },
  onOpenLogin,
  onLogout,
}) {
  const formattedTime = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    : '--:--:--';

  const navItems = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'map', label: 'Campus Map', icon: Map },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'alerts', label: 'Alerts', icon: Bell, badge: activeAlertCount },
    { id: 'recommendations', label: 'Recommendations', icon: Lightbulb, badge: pendingRecCount },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'leaderboard', label: 'Leaderboard', icon: Award },
    { id: 'timeline', label: 'Timeline', icon: Clock },
    { id: 'anomalies', label: 'Anomalies', icon: AlertOctagon },
    { id: 'incidents', label: 'Incidents', icon: ShieldAlert },
    { id: 'goals', label: 'Goals', icon: Target },
    { id: 'whatif', label: 'What-If', icon: FlaskConical },
    { id: 'export', label: 'Export', icon: FileSpreadsheet },
    { id: 'admin', label: 'Admin', icon: Settings },
    { id: 'health', label: 'System Health', icon: HeartPulse },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      {/* Top Bar */}
      <div className="bg-[#1B4332] text-white">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-700/60 bg-emerald-900/50 text-emerald-200">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-base font-semibold tracking-tight text-white sm:text-lg">
                  Smart Environmental Monitoring Platform
                </h1>
                <span className="hidden rounded border border-emerald-700/60 bg-emerald-900/40 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-100 sm:inline-block">
                  BCS506 Digital Twin
                </span>
              </div>
              <p className="text-xs text-emerald-100/80">
                Virtual IoT Telemetry &amp; Sustainable Campus Intelligence
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex items-center">
              <MapPin className="pointer-events-none absolute left-2.5 h-4 w-4 text-emerald-200" />
              <select
                aria-label="Filter Monitoring Location"
                value={selectedNode}
                onChange={(e) => onSelectNode(e.target.value)}
                className="h-9 cursor-pointer rounded-md border border-emerald-700/70 bg-emerald-950/50 pl-8 pr-7 text-xs font-medium text-white transition hover:border-emerald-500 focus:border-emerald-400 focus:outline-none sm:text-sm"
              >
                {NODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#1B4332] text-white">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div
              className={`flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium tabular-nums ${isConnected
                ? 'border-emerald-600/60 bg-emerald-950/40 text-emerald-100'
                : 'border-red-400/60 bg-red-950/60 text-red-100'
                }`}
              title={`Last packet received at ${formattedTime}`}
            >
              {isConnected ? (
                <>
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <Wifi className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Live</span>
                  <span className="hidden font-mono text-[11px] text-emerald-200 xl:inline">
                    ({formattedTime})
                  </span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-red-300" />
                  <span>Reconnecting...</span>
                </>
              )}
            </div>

            {/* Notification Centre Trigger */}
            <button
              type="button"
              onClick={onOpenNotifications}
              aria-label="Open Notification Centre"
              className="relative inline-flex h-9 items-center gap-1.5 rounded-md border border-emerald-700/70 bg-emerald-950/50 px-3 text-xs font-medium text-white transition hover:bg-emerald-900"
            >
              <Bell className="h-4 w-4 text-emerald-200" />
              <span className="hidden sm:inline">Notifications</span>
              {unreadNotifCount > 0 && (
                <span className="rounded-full bg-red-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onExportCSV}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-emerald-700/70 bg-emerald-950/50 px-3 text-xs font-medium text-white transition hover:bg-emerald-900 focus:outline-none sm:text-sm"
            >
              <Download className="h-4 w-4 text-emerald-200" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle Dark or Light Theme"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-emerald-700/70 bg-emerald-950/50 text-emerald-100 transition hover:bg-emerald-900"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {authUser?.role === 'admin' ? (
              <button
                type="button"
                onClick={onLogout}
                title="Sign out of Admin role"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-emerald-500/60 bg-emerald-900/70 px-3 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Admin: {authUser.username}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                title="Sign in as Admin"
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-emerald-700/70 bg-emerald-950/50 px-3 text-xs font-medium text-white transition hover:bg-emerald-900"
              >
                <Lock className="h-3.5 w-3.5 text-emerald-200" />
                <span>Viewer &bull; Admin Login</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav
        aria-label="Primary Navigation"
        className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-4 sm:px-6"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium transition ${isActive
                ? 'border-[#1B4332] text-[#1B4332] dark:border-emerald-400 dark:text-emerald-300'
                : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200'
                }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${item.id === 'alerts'
                    ? 'bg-red-700 text-white'
                    : 'bg-amber-600 text-white'
                    }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
