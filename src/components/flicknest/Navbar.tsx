'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Bell, User, Menu, X, Home, Film, Settings } from 'lucide-react';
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
  { label: 'Admin', view: 'admin', icon: <Settings className="h-4 w-4" /> },
];

/* ------------------------------------------------------------------ */
/*  Mobile menu overlay & panel variants                               */
/* ------------------------------------------------------------------ */
const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const panelVariants = {
  hidden: { x: '100%' },
  visible: {
    x: 0,
    transition: { type: 'spring', stiffness: 300, damping: 30 },
  },
  exit: {
    x: '100%',
    transition: { type: 'spring', stiffness: 300, damping: 30 },
  },
};

const mobileItemVariants = {
  hidden: { opacity: 0, x: 24 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: 0.08 * i, duration: 0.3, ease: 'easeOut' },
  }),
};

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
  const isActive = (view: MovieView) => currentView === view;

  const navigate = (view: MovieView) => {
    setCurrentView(view);
  };

  /* ------------------------------------------------------------------ */
  /*  Render                                                            */
  /* ------------------------------------------------------------------ */
  return (
    <>
      {/* ====== DESKTOP / MOBILE TOP BAR ====== */}
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26, delay: 0.1 }}
        className={`
          fixed top-0 left-0 right-0 z-50
          h-16 md:h-16 h-14
          flex items-center justify-between
          px-4 sm:px-6 lg:px-8
          transition-all duration-500 ease-out
          ${scrolled
            ? 'glass-strong shadow-[0_4px_30px_rgba(157,78,221,0.15)]'
            : 'glass'
          }
        `}
      >
        {/* ---- Logo ---- */}
        <motion.div
          className="flex items-center gap-2.5 select-none shrink-0"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate('home')}
          role="button"
          tabIndex={0}
          aria-label="Go to home"
        >
          <img
            src="/logo.jpg"
            alt="FlickNest"
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg object-cover"
            style={{ boxShadow: '0 0 12px rgba(157,78,221,0.4)' }}
          />
          <span className="text-glow-purple text-lg sm:text-xl font-extrabold tracking-tight text-white">
            Flick<span className="text-[#9D4EDD]">Nest</span>
          </span>
        </motion.div>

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
                ${isActive(link.view)
                  ? 'text-[#00D4FF]'
                  : 'text-white/70 hover:text-white hover:bg-white/5'
                }
              `}
            >
              {/* Active bottom accent */}
              {isActive(link.view) && (
                <motion.span
                  layoutId="activeNavTab"
                  className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full bg-[#00D4FF]"
                  style={{ boxShadow: '0 0 8px rgba(0,212,255,0.6)' }}
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                />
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
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#FF9E45] shadow-[0_0_6px_rgba(255,158,69,0.7)]" />
          </Button>

          {/* User Avatar */}
          <Button
            variant="ghost"
            size="icon"
            className="hidden sm:inline-flex rounded-full text-white/70 hover:text-white hover:bg-white/10"
            aria-label="User profile"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#9D4EDD] to-[#00D4FF] text-white text-xs font-bold">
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
      </motion.header>

      {/* ====== MOBILE SLIDE-IN MENU ====== */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Overlay */}
            <motion.div
              key="mobile-overlay"
              variants={overlayVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm md:hidden"
              onClick={() => setMobileOpen(false)}
            />

            {/* Panel */}
            <motion.aside
              key="mobile-panel"
              variants={panelVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="
                fixed top-0 right-0 bottom-0 z-[70] w-72
                flex flex-col
                bg-[#120B20]/95 backdrop-blur-xl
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
              <nav className="flex-1 flex flex-col gap-1 px-3 py-4">
                {NAV_LINKS.map((link, i) => (
                  <motion.button
                    key={link.label}
                    custom={i}
                    variants={mobileItemVariants}
                    initial="hidden"
                    animate="visible"
                    onClick={() => navigate(link.view)}
                    className={`
                      flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium
                      transition-colors duration-200 text-left w-full
                      ${isActive(link.view)
                        ? 'text-[#00D4FF] bg-[#00D4FF]/10'
                        : 'text-white/70 hover:text-white hover:bg-white/5'
                      }
                    `}
                  >
                    {link.icon}
                    {link.label}

                    {/* Active indicator */}
                    {isActive(link.view) && (
                      <motion.span
                        layoutId="mobileActiveIndicator"
                        className="ml-auto h-1.5 w-1.5 rounded-full bg-[#00D4FF]"
                        style={{ boxShadow: '0 0 6px rgba(0,212,255,0.7)' }}
                        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      />
                    )}
                  </motion.button>
                ))}
              </nav>

              {/* Panel Footer */}
              <div className="px-5 py-4 border-t border-white/5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#9D4EDD] to-[#00D4FF]">
                    <User className="h-4 w-4 text-white" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">Guest User</p>
                    <p className="text-xs text-white/40 truncate">Where Stories Come Alive</p>
                  </div>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}