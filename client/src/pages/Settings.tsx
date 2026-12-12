import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, Loader2, LockKeyhole, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import Footer from '../components/Footer';
import { changePassword, deleteUserAccount, getUserProfile, type UserProfile } from '../lib/api';
import { clearAuthSession, getApiErrorMessage, isAuthError } from '../lib/axios';

const fieldClass =
  'w-full rounded-xl border border-white/10 bg-[#080b12]/70 px-4 py-3 text-white outline-none transition focus:border-blue-400/60 focus:ring-2 focus:ring-blue-500/15';

export default function Settings() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getUserProfile()
      .then((user) => {
        if (active) setProfile(user);
      })
      .catch((error: unknown) => {
        if (!isAuthError(error)) {
          toast.error(getApiErrorMessage(error, 'Could not load your account details.'));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const submitPasswordChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError('Choose a password with at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('The new passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const message = await changePassword({ currentPassword, newPassword });
      toast.success(message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      if (!isAuthError(error)) {
        const message = getApiErrorMessage(error, 'Could not update your password.');
        setPasswordError(message);
        toast.error(message);
      }
    } finally {
      setSavingPassword(false);
    }
  };

  const submitAccountDeletion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!window.confirm('Delete your account and all projects permanently? This cannot be undone.')) {
      return;
    }

    setDeleteError(null);
    setDeletingAccount(true);
    try {
      const message = await deleteUserAccount(deletePassword);
      clearAuthSession();
      window.dispatchEvent(new Event('auth-changed'));
      toast.success(message);
      navigate('/', { replace: true });
    } catch (error) {
      if (!isAuthError(error)) {
        const message = getApiErrorMessage(error, 'Could not delete your account.');
        setDeleteError(message);
        toast.error(message);
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080b12] text-white">
      <main className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">Account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-2 text-sm text-gray-400">Manage your profile and account security.</p>

        <section className="mt-8 rounded-2xl border border-white/10 bg-[#111a29]/80 p-6">
          <div className="flex items-center gap-3">
            <UserRound className="text-blue-300" />
            <div>
              <h2 className="font-semibold">Profile</h2>
              <p className="text-sm text-gray-400">Your account details and available credits.</p>
            </div>
          </div>
          {profile ? (
            <dl className="mt-6 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-3">
              <div><dt className="text-xs text-gray-500">Name</dt><dd className="mt-1 text-sm">{profile.name}</dd></div>
              <div><dt className="text-xs text-gray-500">Email</dt><dd className="mt-1 text-sm">{profile.email}</dd></div>
              <div><dt className="text-xs text-gray-500">Credits</dt><dd className="mt-1 text-sm">{profile.credits}</dd></div>
            </dl>
          ) : (
            <p className="mt-5 text-sm text-gray-500">Loading account details...</p>
          )}
        </section>

        <section className="mt-5 rounded-2xl border border-white/10 bg-[#111a29]/80 p-6">
          <div className="flex items-center gap-3">
            <LockKeyhole className="text-blue-300" />
            <div>
              <h2 className="font-semibold">Change password</h2>
              <p className="text-sm text-gray-400">Use at least 8 characters.</p>
            </div>
          </div>
          <form onSubmit={(event) => void submitPasswordChange(event)} className="mt-6 grid gap-4 sm:grid-cols-2">
            <input
              type="password"
              autoComplete="current-password"
              required
              aria-label="Current password"
              placeholder="Current password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className={fieldClass}
            />
            <span className="hidden sm:block" />
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              aria-label="New password"
              placeholder="New password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className={fieldClass}
            />
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              aria-label="Confirm new password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className={fieldClass}
            />
            {passwordError && <p role="alert" className="text-sm text-red-300 sm:col-span-2">{passwordError}</p>}
            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-500 px-5 py-3 text-sm font-semibold hover:bg-blue-400 disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
            >
              {savingPassword && <Loader2 className="size-4 animate-spin" />}
              Update password
            </button>
          </form>
        </section>

        <section className="mt-5 rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-6">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-red-300" />
            <div>
              <h2 className="font-semibold">Delete account</h2>
              <p className="text-sm text-gray-400">Permanently remove your projects and account data.</p>
            </div>
          </div>
          <form onSubmit={(event) => void submitAccountDeletion(event)} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <input
              type="password"
              autoComplete="current-password"
              required
              aria-label="Password to confirm account deletion"
              placeholder="Confirm with your password"
              value={deletePassword}
              onChange={(event) => setDeletePassword(event.target.value)}
              className={fieldClass}
            />
            <button
              type="submit"
              disabled={deletingAccount}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-400/30 px-5 py-3 text-sm font-semibold text-red-200 transition hover:bg-red-500/10 disabled:opacity-60"
            >
              {deletingAccount && <Loader2 className="size-4 animate-spin" />}
              Delete account
            </button>
            {deleteError && <p role="alert" className="text-sm text-red-300 sm:self-center">{deleteError}</p>}
          </form>
        </section>
      </main>
      <Footer />
    </div>
  );
}
