import React, { useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';

export default function LoginModal({ isOpen, onClose, onLogin }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await onLogin(username, password);
    setLoading(false);
    if (res?.error) {
      setError(res.error);
    } else {
      setPassword('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#1B4332]" />
            <h2 className="text-base font-semibold text-slate-900">Admin Sign In</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="rounded p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs text-slate-600">
          Sign in as <strong>Admin</strong> to acknowledge/resolve alerts, update configuration,
          manage goals, or run fault-injection demos.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-slate-700">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="h-9 w-full rounded-md border border-slate-300 bg-slate-50 px-3"
            />
          </div>

          <div className="rounded border border-slate-200 bg-slate-50 p-2 text-[11px] text-slate-600">
            Prototype default credentials: <span className="font-mono font-semibold">admin</span> /{' '}
            <span className="font-mono font-semibold">admin123</span>
          </div>

          {error && (
            <div className="rounded border border-red-200 bg-red-50 p-2 text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{loading ? 'Signing in...' : 'Sign In as Admin'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
