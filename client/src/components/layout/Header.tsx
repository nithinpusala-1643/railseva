import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell, ChevronDown, Globe2, LogOut, Menu, Moon, ShieldCheck, Sun, Ticket, TrainFront, User, X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../lib/api';
import { initials, relativeTime } from '../../lib/format';
import type { AppNotification } from '../../types';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/trains', label: 'Train Search' },
  { to: '/pnr', label: 'PNR Status' },
  { to: '/schedule', label: 'Train Schedule' },
  { to: '/live', label: 'Live Status' },
  { to: '/bookings', label: 'My Bookings' },
];

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'mr', label: 'मराठी' },
];

export function Header() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [language, setLanguage] = useState(() => localStorage.getItem('railseva_lang') ?? 'en');
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const loadNotifications = async () => {
    setLoadingNotifs(true);
    try {
      const res = await api.get<{ notifications: AppNotification[]; unread: number }>('/auth/notifications');
      setNotifications(res.notifications);
    } catch {
      /* signed out or offline */
    } finally {
      setLoadingNotifs(false);
    }
  };

  const openNotifications = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next && isAuthenticated) void loadNotifications();
  };

  const markAllRead = async () => {
    try {
      await api.post('/auth/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success('All caught up', 'Every notification is marked as read.');
    } catch {
      toast.error('Could not update notifications');
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out', 'See you on the next journey.');
    navigate('/');
  };

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <header
      className={`sticky top-0 z-50 border-b transition-colors ${
        scrolled
          ? 'border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-white/10 dark:bg-navy-950/85'
          : 'border-transparent bg-white dark:bg-navy-950'
      }`}
    >
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="RailSeva home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-saffron-400 shadow-sm dark:bg-saffron-500 dark:text-navy-950">
            <TrainFront className="h-5 w-5" aria-hidden />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-lg font-extrabold tracking-tight text-navy-900 dark:text-white">
              RailSeva
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 sm:block">
              Rail journeys, simplified
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Primary">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-navy-50 text-navy-900 dark:bg-white/10 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <label className="relative hidden items-center md:flex">
            <Globe2 className="pointer-events-none absolute left-2.5 h-4 w-4 text-slate-400" aria-hidden />
            <span className="sr-only">Interface language</span>
            <select
              value={language}
              onChange={(e) => {
                const code = e.target.value;
                setLanguage(code);
                localStorage.setItem('railseva_lang', code);
                toast.info(
                  'Language preference saved',
                  'This build ships English copy; the preference is stored on your device.',
                );
              }}
              className="appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-6 text-xs font-semibold text-slate-600 transition hover:border-slate-300 dark:border-white/10 dark:bg-navy-900 dark:text-slate-200"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-1.5 h-3 w-3 text-slate-400" aria-hidden />
          </label>

          <button
            type="button"
            onClick={toggle}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          {isAuthenticated ? (
            <>
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={openNotifications}
                  className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                  aria-label="Notifications"
                  aria-expanded={notifOpen}
                >
                  <Bell className="h-5 w-5" />
                  {unread > 0 ? (
                    <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-saffron-500 px-1 text-[10px] font-bold text-white">
                      {unread}
                    </span>
                  ) : null}
                </button>

                <AnimatePresence>
                  {notifOpen ? (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lift dark:border-white/10 dark:bg-navy-900"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/10">
                        <p className="text-sm font-bold">Notifications</p>
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-xs font-semibold text-navy-600 hover:underline dark:text-saffron-400"
                        >
                          Mark all read
                        </button>
                      </div>
                      <div className="max-h-80 overflow-auto">
                        {loadingNotifs ? (
                          <p className="px-4 py-6 text-center text-xs text-slate-500">Loading…</p>
                        ) : notifications.length === 0 ? (
                          <p className="px-4 py-6 text-center text-xs text-slate-500">No notifications yet.</p>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className={`border-b border-slate-50 px-4 py-3 last:border-0 dark:border-white/5 ${
                                n.read ? '' : 'bg-saffron-50/50 dark:bg-saffron-500/5'
                              }`}
                            >
                              <p className="text-xs font-bold text-navy-900 dark:text-white">{n.title}</p>
                              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{n.body}</p>
                              <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                                {relativeTime(n.createdAt)}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-lg p-1 pr-2 transition hover:bg-slate-100 dark:hover:bg-white/10"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white dark:bg-saffron-500 dark:text-navy-950">
                    {initials(user?.name ?? 'RS')}
                  </span>
                  <span className="hidden max-w-24 truncate text-sm font-semibold text-navy-900 dark:text-white sm:block">
                    {user?.name.split(' ')[0]}
                  </span>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" aria-hidden />
                </button>

                <AnimatePresence>
                  {menuOpen ? (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      role="menu"
                      className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lift dark:border-white/10 dark:bg-navy-900"
                    >
                      <div className="border-b border-slate-100 px-4 pb-2.5 pt-1.5 dark:border-white/10">
                        <p className="truncate text-sm font-bold">{user?.name}</p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
                      </div>
                      <MenuLink to="/profile" icon={<User className="h-4 w-4" />} label="My profile" />
                      <MenuLink to="/bookings" icon={<Ticket className="h-4 w-4" />} label="My bookings" />
                      {isAdmin ? (
                        <MenuLink to="/admin" icon={<ShieldCheck className="h-4 w-4" />} label="Admin dashboard" />
                      ) : null}
                      <button
                        type="button"
                        onClick={handleLogout}
                        role="menuitem"
                        className="flex w-full items-center gap-2.5 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10"
                      >
                        <LogOut className="h-4 w-4" aria-hidden />
                        Sign out
                      </button>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-ghost btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn-primary btn-sm">
                Register
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10 lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-slate-100 bg-white dark:border-white/10 dark:bg-navy-950 lg:hidden"
          >
            <div className="container-page space-y-1 py-3">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `block rounded-lg px-3 py-2.5 text-sm font-semibold ${
                      isActive
                        ? 'bg-navy-50 text-navy-900 dark:bg-white/10 dark:text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              {isAdmin ? (
                <NavLink to="/admin" className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300">
                  Admin dashboard
                </NavLink>
              ) : null}
              {!isAuthenticated ? (
                <div className="flex gap-2 pt-2">
                  <Link to="/login" className="btn-outline flex-1">
                    Login
                  </Link>
                  <Link to="/register" className="btn-primary flex-1">
                    Register
                  </Link>
                </div>
              ) : null}
              <div className="flex items-center gap-2 pt-2">
                <label className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-white/10">
                  <Globe2 className="h-4 w-4 text-slate-400" aria-hidden />
                  <select
                    value={language}
                    onChange={(e) => {
                      setLanguage(e.target.value);
                      localStorage.setItem('railseva_lang', e.target.value);
                    }}
                    className="w-full bg-transparent text-xs font-semibold text-slate-600 dark:text-slate-200"
                    aria-label="Interface language"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </label>
                <Link to="/help" className="btn-outline btn-sm">
                  Help
                </Link>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function MenuLink({ to, icon, label }: { to: string; icon: ReactNode; label: string }) {
  return (
    <Link
      to={to}
      role="menuitem"
      className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/5"
    >
      {icon}
      {label}
    </Link>
  );
}