import React from 'react';
import { Bell, Check, CheckCheck, Trash2, X } from 'lucide-react';

const PRIORITY_BADGE = {
  Critical: 'bg-red-700 text-white',
  High: 'bg-orange-600 text-white',
  Medium: 'bg-amber-600 text-white',
  Low: 'bg-slate-600 text-white',
};

export default function NotificationDrawer({
  isOpen,
  onClose,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
}) {
  if (!isOpen) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30">
      <div className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#1B4332]" />
            <h2 className="text-sm font-semibold text-slate-900">
              Notification Centre
            </h2>
            {unreadCount > 0 && (
              <span className="rounded-full bg-red-700 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                {unreadCount} unread
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notification centre"
            className="rounded p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-2.5 text-xs">
          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 font-medium text-[#1B4332] hover:underline disabled:opacity-40"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all as read
          </button>
          <button
            type="button"
            disabled={notifications.length === 0}
            onClick={onClearAll}
            className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-red-700 disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear all
          </button>
        </div>

        {/* List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {notifications.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-500">
              No notifications yet. Real-time alerts, anomalies, and incidents will appear here.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-lg border p-3 transition ${
                  n.read
                    ? 'border-slate-200 bg-slate-50 opacity-75'
                    : 'border-emerald-200 bg-emerald-50/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          PRIORITY_BADGE[n.priority] || 'bg-slate-600 text-white'
                        }`}
                      >
                        {n.priority}
                      </span>
                      {!n.read && (
                        <span className="h-2 w-2 rounded-full bg-[#1B4332]" title="Unread" />
                      )}
                    </div>
                    <h4 className="text-xs font-semibold text-slate-900">{n.title}</h4>
                    <p className="text-[11px] text-slate-600">{n.message}</p>
                    <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                      {new Date(n.timestamp).toLocaleTimeString()}
                    </div>
                  </div>

                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      title="Mark as read"
                      className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
