import React from 'react';
import {
  Bell,
  Download,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Moon,
  PanelLeft,
  Sun,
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
  selectedNode,
  onSelectNode,
  isConnected,
  lastUpdated,
  onExportCSV,
  unreadNotifCount = 0,
  onOpenNotifications,
  theme = 'dark',
  onToggleTheme,
  authUser = { username: 'viewer', role: 'viewer' },
  onOpenLogin,
  onLogout,
  onToggleMobileMenu,
  onToggleDesktopSidebar,
}) {
  const formattedTime = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '--:--:--';

  return (
    <header className="sticky top-0 z-30 border-b border-emerald-950/30 bg-[#1B4332] text-white">
      <div className="flex flex-col gap-3 px-4 py-3 sm:px-6 xl:flex-row xl:items-center xl:justify-between">
        {/* Left: Sidebar Toggle + Title */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Open menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-emerald-700/70 bg-emerald-950/50 text-emerald-100 hover:bg-emerald-900 lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            aria-label="Toggle sidebar"
            title="Toggle Sidebar"
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-md border border-emerald-700/70 bg-emerald-950/50 text-emerald-100 hover:bg-emerald-900 lg:inline-flex"
          >
            <PanelLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold tracking-tight text-white sm:text-base">
              Smart Environmental Monitoring Dashboard
            </h1>
            <p className="truncate text-[11px] text-emerald-100/80">
              Virtual IoT Telemetry &amp; Sustainable Campus Intelligence
            </p>
          </div>
        </div>

        {/* Right: Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <MapPin className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-emerald-200" />
            <select
              aria-label="Filter Monitoring Location"
              value={selectedNode}
              onChange={(e) => onSelectNode(e.target.value)}
              className="h-8 cursor-pointer rounded-md border border-emerald-700/70 bg-emerald-950/50 pl-8 pr-6 text-xs font-medium text-white transition hover:border-emerald-500 focus:border-emerald-400 focus:outline-none"
            >
              {NODE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#1B4332] text-white">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div
            className={`flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium tabular-nums ${
              isConnected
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
                <span className="hidden font-mono text-[11px] text-emerald-200 2xl:inline">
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

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Open Notification Centre"
            className="relative inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-700/70 bg-emerald-950/50 px-2.5 text-xs font-medium text-white transition hover:bg-emerald-900"
          >
            <Bell className="h-3.5 w-3.5 text-emerald-200" />
            <span className="hidden sm:inline">Alerts</span>
            {unreadNotifCount > 0 && (
              <span className="rounded-full bg-red-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                {unreadNotifCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-700/70 bg-emerald-950/50 px-2.5 text-xs font-medium text-white transition hover:bg-emerald-900"
          >
            <Download className="h-3.5 w-3.5 text-emerald-200" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle Dark or Light Theme"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-emerald-700/70 bg-emerald-950/50 text-emerald-100 transition hover:bg-emerald-900"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          {authUser?.role === 'admin' ? (
            <button
              type="button"
              onClick={onLogout}
              title="Sign out of Admin role"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-500/60 bg-emerald-900/70 px-2.5 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Admin</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              title="Sign in as Admin"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-700/70 bg-emerald-950/50 px-2.5 text-xs font-medium text-white transition hover:bg-emerald-900"
            >
              <Lock className="h-3.5 w-3.5 text-emerald-200" />
              <span>Admin Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
