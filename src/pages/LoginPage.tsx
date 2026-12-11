import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useToast } from '../context/ToastContext.tsx';
import { adminApi, authApi } from '../services/api.ts';

export function LoginPage() {
  const navigate = useNavigate();
  const { setSession, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'login' | 'claim-admin'>('login');
  const [canClaimAdmin, setCanClaimAdmin] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirm, setAdminConfirm] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
      return;
    }
    adminApi
      .getStatus()
      .then((res) => setCanClaimAdmin(res.canClaim))
      .catch(() => {});
  }, [isAuthenticated, navigate]);

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authApi.login({ email: email.trim(), password });
      setSession(res.token, res.user);
      showToast(`Welcome back, ${res.user.name}.`);
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleClaimAdminSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (adminName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (adminPassword.length < 8) {
      setError('Admin password must be at least 8 characters.');
      return;
    }
    if (adminPassword !== adminConfirm) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminApi.claimAdmin({
        name: adminName.trim(),
        email: adminEmail.trim(),
        password: adminPassword,
        confirmPassword: adminConfirm,
      });
      setSession(res.token, res.user);
      showToast('Admin account claimed and signed in.');
      navigate('/admin');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        {mode === 'login' ? (
          <>
            <h1 className="font-serif text-3xl font-semibold text-[#0F172A]">Sign In</h1>
            <p className="mt-2 text-sm text-slate-500">
              Welcome back to YK Blogs. Enter your credentials to continue.
            </p>

            <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-slate-700">
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-medium text-slate-700">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/15"
                />
              </div>

              {error && (
                <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#0F172A] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500">
              New to YK Blogs?{' '}
              <Link to="/register" className="font-semibold text-[#4F46E5] hover:underline">
                Create an account
              </Link>
            </p>

            {canClaimAdmin && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setMode('claim-admin');
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50/50 px-3.5 py-2.5 text-xs font-medium text-[#4F46E5] transition-colors hover:bg-indigo-50"
                >
                  <ShieldCheck className="h-4 w-4" />
                  First-Run Setup: Claim Admin Account
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#4F46E5]">
              <ShieldCheck className="h-4 w-4" />
              First-Run Admin Setup
            </div>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-[#0F172A]">
              Claim Administrator Access
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              No administrator account exists yet. Create the initial Admin account below—this one-time setup locks automatically once claimed.
            </p>

            <form onSubmit={handleClaimAdminSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-name" className="block text-xs font-medium text-slate-700">
                  Admin Full Name
                </label>
                <input
                  id="admin-name"
                  type="text"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-email" className="block text-xs font-medium text-slate-700">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@ykblogs.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-pass" className="block text-xs font-medium text-slate-700">
                  Password (min 8 characters)
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  required
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Choose a strong password"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-confirm" className="block text-xs font-medium text-slate-700">
                  Confirm Password
                </label>
                <input
                  id="admin-confirm"
                  type="password"
                  required
                  value={adminConfirm}
                  onChange={(e) => setAdminConfirm(e.target.value)}
                  placeholder="Repeat password"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#4F46E5] focus:bg-white focus:outline-none"
                />
              </div>

              {error && (
                <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#4F46E5] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#4338CA] disabled:opacity-60"
              >
                {submitting ? 'Setting up Admin...' : 'Claim Admin Account'}
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setError('');
                setMode('login');
              }}
              className="mt-4 w-full text-center text-xs font-medium text-slate-500 hover:text-[#0F172A]"
            >
              Back to standard Sign In
            </button>
          </>
        )}
      </div>
    </div>
  );
}
