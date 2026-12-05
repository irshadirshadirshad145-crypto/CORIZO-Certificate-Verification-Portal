import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, KeyRound, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { CorizoLogo } from './CorizoLogo';
import { useAdminAuth } from '../context/AdminAuthContext';

interface AuthStatusResponse {
  configured: boolean;
  source: 'env' | 'db' | 'unclaimed';
  authenticated: boolean;
}

interface AdminAuthGateProps {
  children: React.ReactNode;
}

export function AdminAuthGate({ children }: AdminAuthGateProps) {
  const { token, setToken } = useAdminAuth();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<AuthStatusResponse | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);

    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    fetch('/api/admin/auth/status', { headers })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Unable to verify administrator authentication status.');
        }
        return (await res.json()) as AuthStatusResponse;
      })
      .then((data) => {
        if (!active) return;
        setStatus(data);
        if (!data.authenticated && token) {
          setToken(null);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to reach authentication service.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, setToken]);

  const handleSetup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (passcode.trim().length < 8) {
      setError('Choose an administrator password of at least 8 characters.');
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
        setError(data.error || 'Could not initialize administrator password.');
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
      setToken(data.token);
      setStatus({ configured: true, source: 'db', authenticated: true });
    } catch {
      setError('Network error while setting up administrator password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!passcode) {
      setError('Enter your administrator password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setError(data.error || 'Invalid administrator password.');
        return;
      }
      setPasscode('');
      setToken(data.token);
      setStatus((prev) => ({
        configured: true,
        source: prev?.source ?? 'db',
        authenticated: true,
      }));
    } catch {
      setError('Network error while signing in.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7FC] flex flex-col items-center justify-center p-6">
        <Loader2 className="w-6 h-6 text-[#5B21B6] animate-spin" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-[#5A5270]">
          Checking administrator session…
        </p>
      </div>
    );
  }

  if (token && status?.authenticated) {
    return <>{children}</>;
  }

  const isFirstRunSetup = status?.configured === false;

  return (
    <div className="min-h-screen bg-[#F8F7FC] flex flex-col">
      <header className="bg-white border-b border-[#E6E1F4]">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2 rounded-md"
          >
            <CorizoLogo />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A5270] hover:text-[#5B21B6] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Public Verification Portal</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-md bg-white border border-[#E6E1F4] rounded-xl shadow-[0_1px_3px_rgba(24,19,42,0.04)] overflow-hidden">
          <div className="px-6 sm:px-8 pt-7 pb-5 border-b border-[#EFEBF8]">
            <div className="w-10 h-10 rounded-lg bg-[#EDE9FE] flex items-center justify-center">
              {isFirstRunSetup ? (
                <KeyRound className="w-5 h-5 text-[#5B21B6]" aria-hidden="true" />
              ) : (
                <Lock className="w-5 h-5 text-[#5B21B6]" aria-hidden="true" />
              )}
            </div>
            <h1 className="mt-4 text-xl font-bold text-[#18132A]">
              {isFirstRunSetup
                ? 'Initialize Administrator Access'
                : 'CORIZO Administrator Sign-In'}
            </h1>
            <p className="mt-1.5 text-sm text-[#5A5270] leading-relaxed">
              {isFirstRunSetup
                ? 'Set a secure administrator password to claim and protect the private CORIZO certificate registration portal.'
                : 'Enter the authorized administrator password to register, edit, or revoke CORIZO certificates.'}
            </p>
          </div>

          <form
            onSubmit={isFirstRunSetup ? handleSetup : handleLogin}
            className="px-6 sm:px-8 py-6 space-y-4"
            noValidate
          >
            <div>
              <label
                htmlFor="admin-passcode"
                className="block text-sm font-semibold text-[#18132A]"
              >
                {isFirstRunSetup ? 'Create Administrator Password' : 'Administrator Password'}
              </label>
              <div className="mt-1.5 relative">
                <input
                  id="admin-passcode"
                  type={showPassword ? 'text' : 'password'}
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder={isFirstRunSetup ? 'Minimum 8 characters' : 'Enter password'}
                  autoComplete={isFirstRunSetup ? 'new-password' : 'current-password'}
                  className="w-full h-11 pl-3.5 pr-11 bg-white border border-[#D4CCE8] focus:border-[#5B21B6] rounded-lg text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#6E6587] hover:text-[#18132A] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {isFirstRunSetup && (
              <div>
                <label
                  htmlFor="admin-passcode-confirm"
                  className="block text-sm font-semibold text-[#18132A]"
                >
                  Confirm Password
                </label>
                <input
                  id="admin-passcode-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPasscode}
                  onChange={(e) => {
                    setConfirmPasscode(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  className="mt-1.5 w-full h-11 px-3.5 bg-white border border-[#D4CCE8] focus:border-[#5B21B6] rounded-lg text-sm text-[#18132A] placeholder:text-[#968DB0] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]/20 transition-colors"
                />
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 text-sm font-semibold text-white bg-[#5B21B6] hover:bg-[#4C1D95] disabled:opacity-60 rounded-lg transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5B21B6] focus-visible:ring-offset-2"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {isFirstRunSetup ? 'Set Password & Enter Portal' : 'Sign In to Registration Portal'}
              </span>
            </button>

            <p className="text-xs text-[#6E6587] leading-relaxed pt-1">
              {isFirstRunSetup
                ? 'This one-time setup locks automatically once claimed. You can also configure ADMIN_PASSCODE in environment secrets to override it.'
                : 'Private access restricted to authorized CORIZO administrators.'}
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
