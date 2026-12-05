import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../../context/StoreContext';
import type { AdminAuthStatus } from '../../types/store';

export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const { adminToken, setAdminToken, showToast, activeTheme } = useStore();
  const [status, setStatus] = useState<AdminAuthStatus | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/admin/auth/status', {
          headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined,
        });
        if (res.ok && active) {
          const data = (await res.json()) as AdminAuthStatus;
          setStatus(data);
          if (adminToken && !data.authenticated) {
            setAdminToken(null);
          }
        }
      } catch {
        if (active) setError('Unable to reach authentication server.');
      }
    };
    checkStatus();
    return () => {
      active = false;
    };
  }, [adminToken, setAdminToken]);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (passcode.length < 6) {
      setError('Admin password must be at least 6 characters.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error || 'Setup failed.');
        return;
      }
      setAdminToken(data.token);
      setPasscode('');
      setConfirmPasscode('');
      showToast('Admin password configured & signed in!', 'success');
    } catch {
      setError('Network error while setting up admin account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error || 'Invalid credentials.');
        return;
      }
      setAdminToken(data.token);
      setPasscode('');
      showToast('Signed in to Admin Dashboard', 'success');
    } catch {
      setError('Network error while signing in.');
    } finally {
      setSubmitting(false);
    }
  };

  if (adminToken && status?.authenticated) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16">
      <div
        className="w-full max-w-md bg-white border border-slate-200 p-8 shadow-sm space-y-6"
        style={{ borderRadius: `${activeTheme.borderRadius}px` }}
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
            {status?.requiresSetup ? <KeyRound className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              {status?.requiresSetup ? 'Create Store Admin Password' : 'Store Admin Sign In'}
            </h1>
            <p className="text-xs text-slate-500">
              {status?.requiresSetup
                ? 'First-time setup: claim administrator access for this store.'
                : status?.envManaged
                  ? 'Protected by environment ADMIN_PASSCODE.'
                  : 'Enter your administrator password to manage toys & orders.'}
            </p>
          </div>
        </div>

        {!status ? (
          <div className="py-6 text-center text-sm text-slate-500">Checking security status...</div>
        ) : status.requiresSetup ? (
          <form onSubmit={handleSetup} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                New Admin Password (min 6 chars)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Choose a strong password"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirm Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="Re-enter password"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{submitting ? 'Securing Store...' : 'Set Password & Open Dashboard'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Administrator Password
              </label>
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              <span>{submitting ? 'Verifying...' : 'Sign In to Dashboard'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
