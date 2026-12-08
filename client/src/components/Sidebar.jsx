import React from 'react';
import {
  Activity,
  AlertOctagon,
  Award,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  HeartPulse,
  Leaf,
  Lightbulb,
  Map,
  Settings,
  ShieldAlert,
  Target,
  X,
} from 'lucide-react';

export default function Sidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  activeAlertCount = 0,
  pendingRecCount = 0,
}) {
  const groups = [
    {
      title: 'Core Monitoring',
      items: [
        { id: 'overview', label: 'Overview', icon: Activity },
        { id: 'map', label: 'Campus Map', icon: Map },
        { id: 'analytics', label: 'Analytics', icon: BarChart3 },
        { id: 'leaderboard', label: 'Leaderboard', icon: Award },
      ],
    },
    {
      title: 'Alerts & Intelligence',
      items: [
        { id: 'alerts', label: 'Alerts', icon: Bell, badge: activeAlertCount, badgeType: 'alert' },
        {
          id: 'recommendations',
          label: 'Recommendations',
          icon: Lightbulb,
          badge: pendingRecCount,
          badgeType: 'rec',
        },
        { id: 'anomalies', label: 'Anomalies', icon: AlertOctagon },
        { id: 'timeline', label: 'Activity Timeline', icon: Clock },
      ],
    },
    {
      title: 'Operations & Planning',
      items: [
        { id: 'incidents', label: 'Incidents', icon: ShieldAlert },
        { id: 'goals', label: 'Sustainability Goals', icon: Target },
        { id: 'whatif', label: 'What-If Simulator', icon: FlaskConical },
        { id: 'reports', label: 'PDF Reports', icon: FileText },
        { id: 'export', label: 'Data Export', icon: FileSpreadsheet },
      ],
    },
    {
      title: 'Administration',
      items: [
        { id: 'admin', label: 'Admin Config', icon: Settings },
        { id: 'health', label: 'System Health', icon: HeartPulse },
      ],
    },
  ];

  const handleSelect = (id) => {
    onSelectTab(id);
    onCloseMobile();
  };

  const renderNavContent = (isCollapsed) => (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-4 overflow-y-auto px-2.5 py-4">
        {groups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!isCollapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  title={isCollapsed ? item.label : undefined}
                  className={`group relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                    isActive
                      ? 'bg-[#1B4332] text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  } ${isCollapsed ? 'justify-center' : 'justify-between'}`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-emerald-200' : 'text-slate-500 group-hover:text-slate-800'
                      }`}
                    />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>

                  {!isCollapsed && item.badge > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                        item.badgeType === 'alert'
                          ? 'bg-red-600 text-white'
                          : 'bg-amber-600 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}

                  {isCollapsed && item.badge > 0 && (
                    <span
                      className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ${
                        item.badgeType === 'alert' ? 'bg-red-500' : 'bg-amber-500'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Desktop Collapse Footer */}
      <div className="hidden border-t border-slate-200 p-2.5 lg:block">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              <span>Collapse Menu</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-200 bg-white transition-all duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col ${
          collapsed ? 'w-16' : 'w-60'
        }`}
      >
        <div
          className={`flex h-[62px] items-center border-b border-emerald-900/40 bg-[#1B4332] px-3 text-white ${
            collapsed ? 'justify-center' : 'gap-2.5'
          }`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-700/60 bg-emerald-900/50 text-emerald-200">
            <Leaf className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-xs font-bold tracking-wide text-white">
                ECO DIGITAL TWIN
              </div>
              <div className="truncate font-mono text-[10px] text-emerald-200">
                BCS506 Platform
              </div>
            </div>
          )}
        </div>

        <div className="min-h-0 flex-1">{renderNavContent(collapsed)}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-64 flex-col border-r border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-emerald-900/40 bg-[#1B4332] px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <Leaf className="h-5 w-5 text-emerald-200" />
                <span className="text-sm font-bold">Navigation</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="rounded p-1 text-emerald-100 hover:bg-emerald-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1">{renderNavContent(false)}</div>
          </aside>
        </div>
      )}
    </>
  );
}
