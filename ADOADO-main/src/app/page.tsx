'use client';

export const dynamic = 'force-dynamic';

import nextDynamic from 'next/dynamic';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { Movie } from '@/lib/store';
import {
  Sparkles,
  Eye,
  Sword,
  Rocket,
  Drama,
  Heart,
  Ghost,
  Flame,
  Tv,
  X,
  Clapperboard,
} from 'lucide-react';

/* Lazy load all view components */
const Navbar = nextDynamic(() => import('@/components/flicknest/Navbar'), { ssr: false });
const HeroSection = nextDynamic(() => import('@/components/flicknest/HeroSection'), { ssr: false });
const SearchPanel = nextDynamic(() => import('@/components/flicknest/SearchPanel'), { ssr: false });
const ProfilePage = nextDynamic(() => import('@/components/flicknest/ProfilePage'), { ssr: false });
const Footer = nextDynamic(() => import('@/components/flicknest/Footer'), { ssr: false });

/* Lazy load with named export handling */
const MovieCarousel = nextDynamic(
  () => import('@/components/flicknest/MovieCarousel').then((mod) => {
    const Comp = mod.MovieCarousel;
    Comp.displayName = 'MovieCarousel';
    return { default: Comp };
  }),
  { ssr: false }
);

const MovieDetails = nextDynamic(
  () => import('@/components/flicknest/MovieDetails').then((mod) => {
    const Comp = mod.MovieDetails;
    Comp.displayName = 'MovieDetails';
    return { default: Comp };
  }),
  { ssr: false }
);

const VideoPlayer = nextDynamic(() => import('@/components/flicknest/VideoPlayer'), { ssr: false });

/* ── New Movie Toast ── */
interface NewMovieToast {
  id: string;
  title: string;
  poster: string;
}

function NewMovieNotification({ toasts, onDismiss }: { toasts: NewMovieToast[]; onDismiss: (id: string) => void }) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-6 right-4 z-[9999] flex flex-col gap-2 items-end pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-center gap-3 rounded-xl border border-purple-500/30 bg-black/80 px-4 py-3 shadow-2xl shadow-purple-900/40 backdrop-blur-xl animate-slide-in-right"
          style={{ minWidth: 260, maxWidth: 320 }}
        >
          {/* Poster thumbnail */}
          <div className="relative h-14 w-10 flex-shrink-0 overflow-hidden rounded-md border border-white/10">
            <img src={t.poster} alt={t.title} className="h-full w-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center bg-purple-600/20">
              <Clapperboard size={12} className="text-purple-400" />
            </div>
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-purple-400">New Movie Added!</p>
            <p className="mt-0.5 truncate text-sm font-bold text-white">{t.title}</p>
            <p className="text-[10px] text-white/40">Just uploaded to FlickNest 🎬</p>
          </div>

          {/* Dismiss */}
          <button
            onClick={() => onDismiss(t.id)}
            className="ml-1 flex-shrink-0 rounded-full p-1 text-white/40 transition hover:bg-white/10 hover:text-white"
          >
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ── Derived helper functions that operate on a movies array ── */
function byGenre(movies: Movie[], genre: string) {
  const lower = genre.toLowerCase();
  return movies.filter((m) => m.genres.some((g) => g.toLowerCase() === lower));
}
function trendingFn(movies: Movie[]) { return movies.filter((m) => m.trending); }
function newReleases(movies: Movie[]) { return movies.filter((m) => m.newRelease); }
function mostWatched(movies: Movie[]) { return [...movies].sort((a, b) => b.views - a.views); }
function series(movies: Movie[]) { return movies.filter((m) => m.category === 'Series'); }

/* ── Home Page ── */
function HomePage() {
  const { movies } = useAppStore();

  const top10 = useMemo(() => mostWatched(movies).slice(0, 10), [movies]);
  const trendingMovies = useMemo(() => trendingFn(movies), [movies]);
  const newReleaseMovies = useMemo(() => newReleases(movies), [movies]);
  const actionMovies = useMemo(() => byGenre(movies, 'Action'), [movies]);
  const scifiMovies = useMemo(() => byGenre(movies, 'Sci-Fi'), [movies]);
  const dramaMovies = useMemo(() => byGenre(movies, 'Drama'), [movies]);
  const romanceMovies = useMemo(() => byGenre(movies, 'Romance'), [movies]);
  const horrorMovies = useMemo(() => byGenre(movies, 'Horror'), [movies]);
  const seriesMovies = useMemo(() => series(movies), [movies]);
  // All movies sorted by newest first
  const allMovies = useMemo(() => [...movies].reverse(), [movies]);

  return (
    <div className="min-h-screen animate-view-enter">
      <HeroSection />

      {/* Genre Carousels */}
      <div className="relative z-10 -mt-16 space-y-4 pb-12">
        {/* 🆕 All Movies — shows every movie added by the bot, newest first */}
        <MovieCarousel
          title="All Movies"
          subtitle="Every movie on FlickNest"
          movies={allMovies}
          icon={<Clapperboard className="h-4 w-4" />}
        />
        <MovieCarousel
          title="Top 10"
          subtitle="Watch everyone's favorite movies"
          movies={top10}
          icon={<Flame className="h-4 w-4" />}
          showRank
        />
        <MovieCarousel
          title="Trending Now"
          subtitle="What people are watching"
          movies={trendingMovies}
          icon={<Eye className="h-4 w-4" />}
        />
        <MovieCarousel
          title="New Releases"
          subtitle="Fresh content just added"
          movies={newReleaseMovies}
          icon={<Sparkles className="h-4 w-4" />}
        />
        <MovieCarousel
          title="Action"
          subtitle="Adrenaline-pumping hits"
          movies={actionMovies}
          icon={<Sword className="h-4 w-4" />}
        />
        <MovieCarousel
          title="Sci-Fi"
          subtitle="Explore the future"
          movies={scifiMovies}
          icon={<Rocket className="h-4 w-4" />}
        />
        <MovieCarousel
          title="Drama"
          subtitle="Stories that move you"
          movies={dramaMovies}
          icon={<Drama className="h-4 w-4" />}
        />
        <MovieCarousel
          title="Romance"
          subtitle="Love stories & more"
          movies={romanceMovies}
          icon={<Heart className="h-4 w-4" />}
        />
        <MovieCarousel
          title="Horror"
          subtitle="Fear at its finest"
          movies={horrorMovies}
          icon={<Ghost className="h-4 w-4" />}
        />
        <MovieCarousel
          title="TV Series"
          subtitle="Binge-worthy shows"
          movies={seriesMovies}
          icon={<Tv className="h-4 w-4" />}
        />
      </div>
    </div>
  );
}

/* ── Root App ── */
export default function FlickNestApp() {
  const { currentView, setUser, setMovies, addMovies, moviesLoaded, knownMovieCount } = useAppStore();
  const [toasts, setToasts] = useState<NewMovieToast[]>([]);
  const knownCountRef = useRef<number>(0);
  const latestIdRef = useRef<string | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /* Fetch all movies from DB on first load */
  useEffect(() => {
    if (moviesLoaded) return;
    fetch('/api/movies?limit=200&sort=createdAt&order=asc')
      .then((r) => r.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setMovies(json.data);
          knownCountRef.current = json.data.length;
          if (json.data.length > 0) {
            // Track the latest movie id to detect newly added ones
            const sorted = [...json.data].sort(
              (a: Movie, b: Movie) =>
                new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime()
            );
            latestIdRef.current = sorted[0]?.id ?? null;
          }
        }
      })
      .catch((err) => console.error('Failed to fetch movies from DB:', err));
  }, [moviesLoaded, setMovies]);

  /* ── Realtime polling: every 30s check if new movies were added by the bot ── */
  useEffect(() => {
    if (!moviesLoaded) return;

    const POLL_INTERVAL = 30_000; // 30 seconds

    const poll = async () => {
      try {
        const res = await fetch('/api/movies/count');
        if (!res.ok) return;
        const { count, latestId } = await res.json();

        // If count increased, fetch the new movies
        if (count > knownCountRef.current) {
          const diff = count - knownCountRef.current;
          const newRes = await fetch(
            `/api/movies?limit=${Math.min(diff + 2, 20)}&sort=createdAt&order=desc`
          );
          if (!newRes.ok) return;
          const newJson = await newRes.json();

          if (newJson.success && Array.isArray(newJson.data) && newJson.data.length > 0) {
            // Filter only truly new ones (not already in store)
            const currentMovies = useAppStore.getState().movies;
            const currentIds = new Set(currentMovies.map((m) => m.id));
            const brandNew: Movie[] = newJson.data.filter((m: Movie) => !currentIds.has(m.id));

            if (brandNew.length > 0) {
              addMovies(brandNew);
              knownCountRef.current = count;
              latestIdRef.current = latestId;

              // Show toast notification for each new movie (max 3)
              const toShow = brandNew.slice(0, 3);
              const newToasts: NewMovieToast[] = toShow.map((m) => ({
                id: m.id,
                title: m.title,
                poster: m.poster,
              }));
              setToasts((prev) => [...newToasts, ...prev].slice(0, 5));

              // Auto-dismiss toasts after 8 seconds
              newToasts.forEach((t) => {
                setTimeout(() => dismissToast(t.id), 8000);
              });
            }
          }
        }
      } catch (e) {
        // Silent fail — don't spam console in production
      }
    };

    const timer = setInterval(poll, POLL_INTERVAL);
    return () => clearInterval(timer);
  }, [moviesLoaded, addMovies, dismissToast]);

  /* Sync known count ref when store changes */
  useEffect(() => {
    knownCountRef.current = knownMovieCount;
  }, [knownMovieCount]);

  /* Supabase auth session listener */
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => { subscription.unsubscribe(); };
  }, [setUser]);

  return (
    <div className="flex min-h-screen flex-col bg-deep-space">
      {/* VideoPlayer renders as fixed overlay when active */}
      {currentView === 'player' && <VideoPlayer />}

      <Navbar />

      <main className="flex-1">
        <div key={currentView} className="animate-view-enter">
          {currentView === 'home' && <HomePage />}
          {currentView === 'movie' && <MovieDetails />}
          {currentView === 'search' && <SearchPanel />}
          {currentView === 'profile' && <ProfilePage />}
        </div>
      </main>

      <Footer />

      {/* Realtime new-movie toast notifications */}
      <NewMovieNotification toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}