"use client";
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  User as UserIcon,
  X,
} from 'lucide-react';
import { request, Trip, User, titleOf } from '@/lib/api';
import { photoFor } from '@/lib/destinations';
import ThemePicker from '@/components/ThemePicker';
import { AuthCard } from '@/components/AuthForm';

type AppCtx = {
  user: User | null;
  setUser: (user: User) => void;
  openAuth: (mode?: 'login' | 'register', redirectTo?: string) => void;
};

const UserContext = createContext<AppCtx>({
  user: null,
  setUser: () => {},
  openAuth: () => {},
});
export const useUser = () => useContext(UserContext);

export function BrandEmblem({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
      <path d="M15 44L27 22L36 35.5L43 26L50 44H15Z" stroke="#FFFFFF" strokeWidth="3.2" strokeLinejoin="round" />
      <circle cx="44" cy="18" r="3.8" fill="#F0AD65" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="arch-brand">
      <BrandEmblem size={28} />
      <span>Wandiamo</span>
    </Link>
  );
}

function getGreeting() {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
}

function shortTripDate(start: string, end: string) {
  const s = new Date(start + 'T12:00:00');
  const e = new Date(end + 'T12:00:00');
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return '';
  const days = Math.max(1, Math.round((e.getTime() - s.getTime()) / 86400000) + 1);
  const label = s.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  return `${days}d · ${label}`;
}

export default function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [sidebarTrips, setSidebarTrips] = useState<Trip[]>([]);
  const [toast, setToast] = useState<{ message: string; kind: string } | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [authModal, setAuthModal] = useState<{ open: boolean; register: boolean; redirectTo?: string }>({
    open: false,
    register: false,
  });

  const isApp = ['/dashboard', '/trips', '/explore', '/settings'].some((value) => path.startsWith(value));
  const isLanding = path === '/';
  const isAuth = ['/login', '/register'].includes(path);
  const isShare = path.startsWith('/share/');

  useEffect(() => {
    setMenuOpen(false);
    setAuthModal((prev) => ({ ...prev, open: false }));
  }, [path]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setAuthModal((prev) => ({ ...prev, open: false }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (isApp && !token) {
      window.location.replace('/login?next=' + encodeURIComponent(window.location.pathname + window.location.search));
      return;
    }
    if (token) {
      request<User>('/api/me').then(setUser).catch(() => {});
      request<Trip[]>('/api/trips')
        .then((list) => setSidebarTrips(list.filter((t) => t.status !== 'archived')))
        .catch(() => {});
    }
  }, [isApp, path]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const listener = (event: Event) => {
      setToast((event as CustomEvent).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 4200);
    };
    window.addEventListener('trip-toast', listener);
    return () => {
      window.removeEventListener('trip-toast', listener);
      clearTimeout(timer);
    };
  }, []);

  function logout() {
    localStorage.removeItem('token');
    setUser(null);
    window.location.href = '/';
  }

  function openAuth(mode: 'login' | 'register' = 'login', redirectTo?: string) {
    setMenuOpen(false);
    setAuthModal({ open: true, register: mode === 'register', redirectTo });
  }

  const publicLinks = [
    { href: '/#destinations', label: 'Destinations', icon: Compass },
    { href: '/#how-it-works', label: 'Overview', icon: LayoutDashboard },
  ];

  const appLinks = [
    { href: '/', label: 'Home', icon: Compass },
    { href: '/dashboard', label: 'Travel Desk', icon: LayoutDashboard },
    { href: '/explore', label: 'Explore', icon: Compass },
    { href: '/trips', label: 'My Trips', icon: CalendarDays },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  const firstName = user?.name?.split(' ')[0] || 'Traveler';
  const pageMeta =
    path === '/dashboard'
      ? { tag: 'Travel Desk', title: `${getGreeting()}, ${firstName}`, sub: 'Your upcoming routes, destination hubs, saved escapes, and live budgets.' }
      : path === '/explore'
      ? { tag: 'Curated Destinations', title: 'Explore Indian Escapes', sub: 'Compare real road and rail travel windows, durations, and group budgets.' }
      : path === '/trips'
      ? { tag: 'Route Archive', title: 'Saved Trips & Drafts', sub: 'Manage active itineraries, duplicate plans, or review past routes.' }
      : path === '/trips/new'
      ? { tag: 'Route Builder', title: 'Plan Your Next Journey', sub: 'Enter your route directly or paste a rough trip brief to auto-fill.' }
      : path === '/settings'
      ? { tag: 'Preferences & Security', title: 'Workspace Settings', sub: 'Customize your default travel pace, dietary notes, theme, and exports.' }
      : isShare
      ? { tag: 'Shared Route', title: 'Read-Only Itinerary', sub: 'A shared route timeline — private notes, messages, and expenses stay hidden.' }
      : { tag: 'Trip Workspace', title: 'Active Itinerary & Logistics', sub: 'Edit stops, track group settlements, inspect stays, and check live forecasts.' };

  const todayFormatted = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <UserContext.Provider value={{ user, setUser, openAuth }}>
      <div className="app-shell landing-nav-wrap">
        {/* ── Single Clean Unified Header (Zero Duplicate Buttons) ── */}
        <header className="unified-arch-header">
          <div className="unified-header-left">
            <button
              type="button"
              className="arch-mobile-menu-btn"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={16} />
            </button>
            <Logo />
          </div>

          <nav className="unified-header-nav" aria-label="Primary navigation">
            {(user ? appLinks : publicLinks).map((item) => {
              const active =
                item.href === path ||
                (item.href === '/trips' && path.startsWith('/trips/') && path !== '/trips/new');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={'unified-nav-link' + (active ? ' active' : '')}
                  aria-current={active ? 'page' : undefined}
                >
                  {item.label}
                  {item.href === '/trips' && sidebarTrips.length > 0 && (
                    <span className="unified-nav-badge mono">{sidebarTrips.length}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="unified-header-right">
            {isAuth ? (
              <Link href="/" className="arch-cta">
                Back to Home
              </Link>
            ) : user ? (
              <>
                <Link href="/trips/new" className="arch-cta">
                  <Plus size={14} />
                  New Trip
                </Link>
                <button
                  type="button"
                  className="arch-menu-btn"
                  aria-label="Log out"
                  title="Log out"
                  onClick={logout}
                  style={{ padding: '8px 12px' }}
                >
                  <LogOut size={14} />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="arch-menu-btn"
                  style={{ textTransform: 'none', letterSpacing: 0 }}
                  onClick={() => openAuth('login')}
                >
                  <UserIcon size={13} />
                  Sign In
                </button>
                <button
                  type="button"
                  className="arch-cta"
                  onClick={() => openAuth('register', '/trips/new')}
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </header>

        {/* ── Unified Mobile Glass Drawer ── */}
        {menuOpen && (
          <div className="arch-drawer-overlay" onClick={() => setMenuOpen(false)}>
            <nav className="arch-drawer-panel" aria-label="Mobile navigation" onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <Logo />
                <button
                  type="button"
                  className="icon-btn"
                  style={{ background: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)', color: '#fff' }}
                  aria-label="Close menu"
                  onClick={() => setMenuOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              {(user ? appLinks : publicLinks).map((item) => (
                <Link key={item.href} href={item.href} className="arch-drawer-link" onClick={() => setMenuOpen(false)}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                    <item.icon size={16} />
                    {item.label}
                  </span>
                  <ArrowUpRight size={15} />
                </Link>
              ))}

              {user && sidebarTrips.length > 0 && (
                <div style={{ marginTop: 8, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                  <span style={{ display: 'block', fontSize: 10.5, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.55)', padding: '0 8px 6px' }}>
                    Recent Trips
                  </span>
                  {sidebarTrips.slice(0, 3).map((trip) => (
                    <Link key={trip.id} href={'/trips/' + trip.id} className="arch-drawer-link" style={{ padding: '8px 10px' }} onClick={() => setMenuOpen(false)}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                        <img src={photoFor(trip.destination)} alt={trip.destination} style={{ width: 26, height: 26, borderRadius: 6 }} />
                        <span style={{ fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{titleOf(trip)}</span>
                      </span>
                      <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>{shortTripDate(trip.start_date, trip.end_date)}</span>
                    </Link>
                  ))}
                </div>
              )}

              <div style={{ marginTop: 'auto', paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <ThemePicker />
                {user ? (
                  <button
                    type="button"
                    className="arch-drawer-link"
                    style={{ width: '100%', background: 'rgba(248,113,113,0.12)', color: '#fca5a5', border: 0 }}
                    onClick={logout}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <LogOut size={16} />
                      Logout
                    </span>
                  </button>
                ) : (
                  <button type="button" className="btn light full" onClick={() => openAuth('login')}>
                    Sign In / Register
                    <ArrowUpRight size={15} />
                  </button>
                )}
              </div>
            </nav>
          </div>
        )}

        {/* ── Seamless In-Page Twilight Auth Modal (Merged Into Landing & App) ── */}
        {authModal.open && (
          <div className="arch-modal-backdrop" role="dialog" aria-modal="true" aria-label="Sign in to Wandiamo" onClick={() => setAuthModal((p) => ({ ...p, open: false }))}>
            <div className="arch-modal-frame" onClick={(e) => e.stopPropagation()}>
              <AuthCard
                initialRegister={authModal.register}
                redirectTo={authModal.redirectTo}
                modalMode
                onClose={() => setAuthModal((p) => ({ ...p, open: false }))}
              />
            </div>
          </div>
        )}

        {/* ── Main Content ── */}
        {isLanding || isAuth ? (
          <main className="public-main">{children}</main>
        ) : (
          <>
            <section className="arch-subhero arch-grid-lines" aria-label="Page context">
              <div className="arch-subhero-bg">
                <img src="/images/hero-sanctuary.jpg" alt="" />
              </div>
              <div className="arch-subhero-inner">
                <div>
                  <span className="arch-hub-pill" style={{ marginBottom: 10 }}>
                    {pageMeta.tag} · {todayFormatted}
                  </span>
                  <h1>{pageMeta.title}</h1>
                  <p>{pageMeta.sub}</p>
                </div>
              </div>
            </section>

            <main className="arch-app-canvas arch-grid-lines-light">
              <div className="arch-app-inner page-enter">{children}</div>
            </main>

            <footer className="arch-footer-stage" style={{ paddingTop: 48 }}>
              <div className="arch-footer-bg">
                <img src="/images/spiti-valley.jpg" alt="" loading="lazy" />
              </div>
              <div className="arch-footer-cols">
                <div className="arch-footer-brand">
                  <Logo />
                  <p>Thoughtful route planning, honest transit buffers, and shared trip budgets for journeys across India.</p>
                </div>
                <div className="arch-footer-col">
                  <h3>Explore</h3>
                  <Link href="/explore">Destinations</Link>
                  <Link href="/trips/new">Route Builder</Link>
                  <Link href="/#how-it-works">Overview</Link>
                </div>
                <div className="arch-footer-col">
                  <h3>Workspace</h3>
                  <Link href="/dashboard">Travel Desk</Link>
                  <Link href="/trips">My Trips</Link>
                  <Link href="/settings">Preferences</Link>
                </div>
                <div className="arch-footer-col">
                  <h3>Theme</h3>
                  <ThemePicker />
                </div>
              </div>
              <div className="arch-footer-base">
                <span>Built by CODESCHMIEDE Technology Pvt. Ltd.</span>
                <span>Practical routes · Zero booking fees</span>
              </div>
            </footer>
          </>
        )}

        {toast && (
          <div className={'toast ' + toast.kind} role="status" aria-live="polite">
            <Check size={16} />
            <span>{toast.message}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification">
              <X size={14} />
            </button>
          </div>
        )}
      </div>
    </UserContext.Provider>
  );
}
