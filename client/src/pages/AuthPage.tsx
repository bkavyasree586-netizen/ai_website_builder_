import { useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { loginUser, registerUser } from '../lib/authclient';
import { clearAuthSession, getApiErrorMessage, isAuthError } from '../lib/axios';

interface AuthNavigationState {
  from?: string;
  prompt?: string;
  checkoutPlan?: string;
  mode?: 'sign-in' | 'sign-up';
  sessionExpired?: boolean;
}

export default function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const navigationState = (location.state as AuthNavigationState | null) ?? null;
  const [isSignUp, setIsSignUp] = useState(
    navigationState?.mode === 'sign-up' && !navigationState.sessionExpired
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    navigationState?.sessionExpired ? 'Your session has expired. Please sign in again.' : null
  );

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (isSignUp && !name.trim()) {
      setErrorMessage('Please enter your name.');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    clearAuthSession();
    try {
      const session = isSignUp
        ? await registerUser({ name: name.trim(), email: email.trim(), password })
        : await loginUser({ email: email.trim(), password });

      window.dispatchEvent(new Event('auth-changed'));
      toast.success(isSignUp ? 'Your account is ready.' : `Welcome back, ${session.user.name}.`);

      const destination =
        navigationState?.from?.startsWith('/') && !navigationState.from.startsWith('//')
          ? navigationState.from
          : '/projects';
      const destinationState = {
        ...(navigationState?.prompt ? { prompt: navigationState.prompt } : {}),
        ...(navigationState?.checkoutPlan
          ? { checkoutPlan: navigationState.checkoutPlan }
          : {}),
      };
      navigate(destination, {
        replace: true,
        state: Object.keys(destinationState).length ? destinationState : undefined,
      });
    } catch (error) {
      const message = !isSignUp && isAuthError(error)
        ? 'Incorrect email or password.'
        : getApiErrorMessage(
            error,
            isSignUp ? 'Unable to create your account.' : 'Unable to sign in.'
          );
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(37,99,235,0.19)_0%,rgba(14,35,75,0.10)_50%,transparent_72%)]" />
      <section className="relative w-full max-w-md rounded-3xl border border-white/[0.12] bg-[#111a29]/85 p-7 shadow-[0_15px_60px_rgba(0,0,0,0.35)] backdrop-blur-2xl sm:p-9">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
        >
          <ArrowLeft size={16} />
          Back to home
        </Link>

        <div className="mb-7 flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300">
            <Sparkles size={21} />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {isSignUp ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              {isSignUp ? 'Start building with AI.' : 'Sign in to continue building.'}
            </p>
          </div>
        </div>

        <form className="space-y-4" onSubmit={(event) => void submit(event)}>
          {isSignUp && (
            <label className="block space-y-2 text-sm text-gray-300">
              Name
              <input
                autoComplete="name"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#080b12]/70 px-4 py-3 text-white outline-none transition placeholder:text-gray-600 focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/15"
                placeholder="Your name"
              />
            </label>
          )}

          <label className="block space-y-2 text-sm text-gray-300">
            Email address
            <input
              autoComplete="email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080b12]/70 px-4 py-3 text-white outline-none transition placeholder:text-gray-600 focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/15"
              placeholder="you@example.com"
            />
          </label>

          <label className="block space-y-2 text-sm text-gray-300">
            Password
            <input
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#080b12]/70 px-4 py-3 text-white outline-none transition placeholder:text-gray-600 focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/15"
              placeholder="At least 8 characters"
            />
          </label>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              <p>{errorMessage}</p>
              {errorMessage === 'Incorrect email or password.' && (
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(true);
                    setPassword('');
                    setErrorMessage(null);
                  }}
                  className="mt-2 font-semibold text-blue-200 underline underline-offset-2 hover:text-white"
                >
                  Create an account
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            {loading ? 'Please wait...' : isSignUp ? 'Create account' : 'Sign in'}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-gray-400">
          {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={() => {
              setIsSignUp((current) => !current);
              setErrorMessage(null);
            }}
            className="font-medium text-blue-300 transition hover:text-blue-200"
          >
            {isSignUp ? 'Sign in' : 'Sign up'}
          </button>
        </p>
      </section>
    </main>
  );
}
