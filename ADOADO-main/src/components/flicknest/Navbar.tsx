'use client';

import { useState, useEffect } from 'react';
import { Search, Bell, User, Menu, X, Home, Film, UserCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppStore, MovieView } from '@/lib/store';

/* ------------------------------------------------------------------ */
/*  Nav link definition                                                */
/* ------------------------------------------------------------------ */
interface NavLink {
  label: string;
  view: MovieView;
  icon: React.ReactNode;
}

const NAV_LINKS: NavLink[] = [
  { label: 'Home', view: 'home', icon: <Home className="h-4 w-4" /> },
  { label: 'Movies', view: 'home', icon: <Film className="h-4 w-4" /> },
  { label: 'Search', view: 'search', icon: <Search className="h-4 w-4" /> },
  { label: 'Profile', view: 'profile', icon: <UserCircle className="h-4 w-4" /> },
];

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */
export default function Navbar() {
  const { currentView, setCurrentView } = useAppStore();

  /* Scroll-based opacity ------------------------------------------------ */
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  /* Mobile menu --------------------------------------------------------- */
  const [mobileOpen, setMobileOpen] = useState(false);

  /* Close mobile menu on route change ----------------------------------- */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobileOpen(false);
  }, [currentView]);

  /* Lock body scroll when mobile menu is open -------------------------- */
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  /* Helpers ------------------------------------------------------------- */
  const isActive = (link: NavLink) => {
    if (link.label === 'Home') return currentView === 'home';
    if (link.label === 'Movies') return currentView === 'movie' || currentView === 'player';
    return currentView === link.view;
  };

  const navigate = (view: MovieView) => {
    setCurrentView(view);
  };

  /* ------------------------------------------------------------------ */
  /*  Render                                                            */
  /* ------------------------------------------------------------------ */
  return (
    <>
      {/* ====== DESKTOP / MOBILE TOP BAR ====== */}
      <header
        className={`
          animate-slide-in-top
          fixed top-0 left-0 right-0 z-50
          h-14 md:h-16
          flex items-center justify-between
          px-4 sm:px-6 lg:px-8
          transition-all duration-500 ease-out
          ${scrolled
            ? 'glass-strong shadow-[0_4px_30px_rgba(168,85,247,0.15)]'
            : 'glass'
          }
        `}
      >
        {/* ---- Logo ---- */}
        <div
          className="flex items-center gap-2.5 select-none shrink-0 cursor-pointer transition-transform duration-200 hover:scale-[1.04] active:scale-[0.97]"
          onClick={() => navigate('home')}
          role="button"
          tabIndex={0}
          aria-label="Go to home"
        >
          <img
            src="/logo.jpg"
            alt="FlickNest"
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg object-cover"
            style={{ boxShadow: '0 0 12px rgba(168,85,247,0.4)' }}
            loading="lazy"
          />
          <span className="text-glow-purple text-lg sm:text-xl font-extrabold tracking-tight text-white">
            Flick<span className="text-[#A855F7]">Nest</span>
          </span>
        </div>

        {/* ---- Center Nav Links (desktop) ---- */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <Button
              key={link.label}
              variant="ghost"
              onClick={() => navigate(link.view)}
              className={`
                relative px-4 py-2 rounded-lg text-sm font-medium
                transition-colors duration-200
                ${isActive(link)
                  ? 'text-[#FF1493]'
                  : 'text-white/70 hover:text-white hover:bg-white/5'
                }
              `}
            >
              {/* Active bottom accent */}
              {isActive(link) && (
                <span className="nav-tab-active" />
              )}
              <span className="flex items-center gap-1.5">
                {link.icon}
                {link.label}
              </span>
            </Button>
          ))}
        </nav>

        {/* ---- Right Actions ---- */}
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Search shortcut (desktop) */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('search')}
            className="hidden sm:inline-flex text-white/70 hover:text-white hover:bg-white/10"
            aria-label="Search"
          >
            <Search className="h-4 w-4" />
          </Button>

          {/* Notifications */}
          <Button
            variant="ghost"
            size="icon"
            className="relative text-white/70 hover:text-white hover:bg-white/10"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {/* Notification dot */}
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#FFA500] shadow-[0_0_6px_rgba(255,165,0,0.7)]" />
          </Button>

          {/* User Avatar — goes to profile */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('profile')}
            className="hidden sm:inline-flex rounded-full text-white/70 hover:text-white hover:bg-white/10"
            aria-label="User profile"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#A855F7] to-[#FF1493] text-white text-xs font-bold">
              <User className="h-4 w-4" />
            </span>
          </Button>

          {/* Hamburger (mobile) */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden text-white/70 hover:text-white hover:bg-white/10"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </header>

      {/* ====== MOBILE SLIDE-IN MENU ====== */}
      {mobileOpen && (
        <>
          {/* Overlay */}
          <div
            className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm md:hidden animate-overlay-in"
            onClick={() => setMobileOpen(false)}
          />

          {/* Panel */}
          <aside
            className="animate-slide-in-right
              fixed top-0 right-0 bottom-0 z-[70] w-72
              flex flex-col
              bg-[#0e0e14]/95 backdrop-blur-xl
              border-l border-white/5
              md:hidden
            "
          >
            {/* Panel Header */}
            <div className="flex items-center justify-between px-5 h-14 border-b border-white/5">
              <span className="text-sm font-semibold text-white/80">Menu</span>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(false)}
                className="text-white/60 hover:text-white hover:bg-white/10"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Nav Items */}
            <nav className="flex-1 flex flex-col gap-1 px-3 py-4 stagger-children">
              {NAV_LINKS.map((link) => (
                <button
                  key={link.label}
                  onClick={() => navigate(link.view)}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium
                    transition-colors duration-200 text-left w-full
                    ${isActive(link)
                      ? 'text-[#FF1493] bg-[#FF1493]/10'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                    }
                  `}
                >
                  {link.icon}
                  {link.label}

                  {/* Active indicator */}
                  {isActive(link) && (
                    <span
                      className="ml-auto h-1.5 w-1.5 rounded-full bg-[#FF1493]"
                      style={{ boxShadow: '0 0 6px rgba(255,20,147,0.7)' }}
                    />
                  )}
                </button>
              ))}
            </nav>

            {/* Panel Footer */}
            <div className="px-5 py-4 border-t border-white/5">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#A855F7] to-[#FF1493] transition-transform hover:scale-105"
                  onClick={() => { setMobileOpen(false); navigate('profile'); }}
                >
                  <User className="h-4 w-4 text-white" />
                </span>
                <div
                  className="min-w-0 cursor-pointer"
                  onClick={() => { setMobileOpen(false); navigate('profile'); }}
                >
                  <p className="text-sm font-medium text-white truncate">Guest User</p>
                  <p className="text-xs text-white/40 truncate">Where Stories Come Alive</p>
                </div>
              </div>
            </div>
          </aside>
        </>
      )}
    </>
  );
}