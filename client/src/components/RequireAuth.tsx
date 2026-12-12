import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { getUserProfile } from '../lib/api';
import { getStoredToken, isAuthError } from '../lib/axios';

type AuthStatus = 'checking' | 'authenticated' | 'anonymous' | 'error';

export default function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [hadTokenOnEntry] = useState(() => Boolean(getStoredToken()));
  const [status, setStatus] = useState<AuthStatus>(() =>
    hadTokenOnEntry ? 'checking' : 'anonymous'
  );

  useEffect(() => {
    if (status !== 'checking') return;
    let active = true;
    void getUserProfile()
      .then(() => {
        if (active) setStatus('authenticated');
      })
      .catch((error: unknown) => {
        if (active) setStatus(isAuthError(error) ? 'anonymous' : 'error');
      });

    return () => {
      active = false;
    };
  }, [status]);

  if (status === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080b12] text-gray-300">
        <Loader2 className="mr-3 size-5 animate-spin text-blue-400" />
        Checking your session...
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080b12] px-5 text-white">
        <div className="max-w-md rounded-2xl border border-white/10 bg-[#111a29] p-6 text-center">
          <p className="text-gray-300">We could not verify your session. Check your connection and try again.</p>
          <button
            type="button"
            onClick={() => setStatus('checking')}
            className="mt-5 rounded-xl bg-blue-500 px-5 py-2.5 text-sm font-medium hover:bg-blue-400"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (status === 'anonymous') {
    return (
      <Navigate
        to="/auth"
        replace
        state={{
          from: `${location.pathname}${location.search}`,
          mode: 'sign-in',
          ...(hadTokenOnEntry ? { sessionExpired: true } : {}),
        }}
      />
    );
  }

  return children;
}
