import { useCallback, useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Zap, Menu, X, ChevronRight, LogOut } from "lucide-react";
import { toast } from "sonner";
import { getUserProfile, type UserProfile } from "../lib/api";
import {
  clearAuthSession,
  getApiErrorMessage,
  getStoredToken,
  isAuthError,
} from "../lib/axios";

export default function Navbar() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);

  const loadProfile = useCallback(async () => {
    if (!getStoredToken()) {
      setUser(null);
      return;
    }

    try {
      const profile = await getUserProfile();
      setUser(profile);
    } catch (error) {
      setUser(null);
      if (!isAuthError(error)) {
        toast.error(getApiErrorMessage(error, "Failed to load your profile"));
      }
    }
  }, []);

  const signOut = () => {
    clearAuthSession();
    setUser(null);
    window.dispatchEvent(new Event("auth-changed"));
    toast.success("You have been signed out.");
    navigate("/");
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadProfile();
    });

    const handleAuthChange = () => {
      void loadProfile();
    };

    window.addEventListener("auth-changed", handleAuthChange);
    window.addEventListener("storage", handleAuthChange);

    return () => {
      window.removeEventListener("auth-changed", handleAuthChange);
      window.removeEventListener("storage", handleAuthChange);
    };
  }, [loadProfile]);

  const navLinks = [
    { name: "Home", link: "/" },
    { name: "Projects", link: "/projects" },
    { name: "Community", link: "/community" },
    { name: "Pricing", link: "/pricing" },
    ...(user ? [{ name: "Settings", link: "/settings" }] : []),
  ];

  const initials = user?.name
    ? user.name
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "U";

  return (
    <>
      <header className="relative z-30 border-b border-white/[0.06]">
        <nav
          className="mx-auto flex h-[76px] max-w-7xl
          items-center justify-between px-5 sm:px-8 lg:px-12"
        >
          {/* Logo */}
          <NavLink to="/" className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center
              justify-center rounded-xl bg-blue-500/15
              text-blue-400"
            >
              <Zap size={22} fill="currentColor" />
            </div>

            <span className="text-xl font-semibold tracking-tight">
              SiteBuilder
            </span>
          </NavLink>

          {/* Desktop Navigation */}
          <div className="hidden items-center gap-9 md:flex">
            {navLinks.map((item) => (
              <NavLink
                key={item.link}
                to={item.link}
                className="text-sm font-medium text-gray-400
                  transition-colors duration-200
                  hover:text-white aria-[current=page]:text-white aria-[current=page]:font-bold"
              >
                {item.name}
              </NavLink>
            ))}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <span className="hidden rounded-full border border-white/[0.09] bg-white/[0.04] px-3 py-1.5 text-xs text-white/70 sm:block">
                  Credits : {user.credits}
                </span>

                <div
                  title={`${user.name} (${user.email})`}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/10 text-sm font-semibold"
                >
                  {initials}
                </div>
                <button
                  type="button"
                  onClick={signOut}
                  className="hidden items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/10 hover:text-white sm:inline-flex"
                >
                  <LogOut size={14} />
                  Sign out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  navigate("/auth", { state: { from: "/projects", mode: "sign-up" } })
                }
                className="ml-auto inline-flex min-h-7 items-center gap-2 rounded-xl bg-blue-500 px-4 py-1.5 text-sm font-medium text-white shadow-lg shadow-blue-500/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-blue-400 hover:shadow-blue-500/30 active:scale-95"
              >
                Get Started
              </button>
            )}

            {/* Hamburger */}
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
              className="rounded-lg border border-white/10
                p-2 text-gray-300 transition
                hover:bg-white/10 hover:text-white md:hidden"
            >
              <Menu size={21} />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Sidebar Overlay */}
      <div
        onClick={() => setMenuOpen(false)}
        className={`fixed inset-0 z-40 bg-black/60
          backdrop-blur-sm transition-opacity duration-300
          md:hidden ${
            menuOpen ? "visible opacity-100" : "invisible opacity-0"
          }`}
      />

      {/* Mobile Sidebar */}
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full
          w-[280px] max-w-[85vw] flex-col
          border-l border-white/10 bg-[#101722]
          p-6 shadow-2xl transition-transform duration-300
          ease-in-out md:hidden ${
            menuOpen ? "translate-x-0" : "translate-x-full"
          }`}
      >
        <div
          className="flex items-center justify-between
          border-b border-white/10 pb-6"
        >
          <div className="flex items-center gap-2">
            <Zap className="text-blue-400" size={22} />
            <span className="text-lg font-semibold">SiteBuilder</span>
          </div>

          <button
            onClick={() => setMenuOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-2 text-gray-400
              hover:bg-white/10 hover:text-white"
          >
            <X size={21} />
          </button>
        </div>

        <div className="mt-8 flex flex-col gap-2">
          {navLinks.map((item) => (
            <NavLink
              key={item.link}
              to={item.link}
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-between
                rounded-xl px-4 py-3.5 text-sm font-medium
                text-gray-300 transition
                hover:bg-blue-500/10 hover:text-blue-400
                aria-[current=page]:text-white aria-[current=page]:font-bold"
            >
              {item.name}
              <ChevronRight size={17} />
            </NavLink>
          ))}
        </div>

        <div
          className="mt-auto rounded-xl border
          border-blue-400/10 bg-blue-500/10 p-4"
        >
          {user ? (
            <button
              type="button"
              onClick={signOut}
              className="mb-4 inline-flex items-center gap-2 text-sm text-gray-300 hover:text-white"
            >
              <LogOut size={15} />
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                navigate("/auth", {
                  state: { from: "/projects", mode: "sign-up" },
                });
              }}
              className="mb-4 w-full rounded-lg bg-blue-500 px-3 py-2 text-sm font-medium text-white hover:bg-blue-400"
            >
              Get Started
            </button>
          )}
          <p className="text-sm font-medium text-white">
            Build something amazing!
          </p>
        </div>
      </aside>
    </>
  );
}
