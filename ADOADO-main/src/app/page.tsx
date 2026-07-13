'use client';

export const dynamic = 'force-dynamic';

import nextDynamic from 'next/dynamic';
import { useEffect, useMemo } from 'react';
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


/* ── Derived helper functions that operate on a movies array ── */
function byGenre(movies: Movie[], genre: string) {
  const lower = genre.toLowerCase();
  return movies.filter((m) => m.genres.some((g) => g.toLowerCase() === lower));
}
function trending(movies: Movie[]) { return movies.filter((m) => m.trending); }
function newReleases(movies: Movie[]) { return movies.filter((m) => m.newRelease); }
function mostWatched(movies: Movie[]) { return [...movies].sort((a, b) => b.views - a.views); }
function series(movies: Movie[]) { return movies.filter((m) => m.category === 'Series'); }

/* ── Home Page ── */
function HomePage() {
  const { movies } = useAppStore();

  const top10 = useMemo(() => mostWatched(movies).slice(0, 10), [movies]);
  const trendingMovies = useMemo(() => trending(movies), [movies]);
  const newReleaseMovies = useMemo(() => newReleases(movies), [movies]);
  const actionMovies = useMemo(() => byGenre(movies, 'Action'), [movies]);
  const scifiMovies = useMemo(() => byGenre(movies, 'Sci-Fi'), [movies]);
  const dramaMovies = useMemo(() => byGenre(movies, 'Drama'), [movies]);
  const romanceMovies = useMemo(() => byGenre(movies, 'Romance'), [movies]);
  const horrorMovies = useMemo(() => byGenre(movies, 'Horror'), [movies]);
  const seriesMovies = useMemo(() => series(movies), [movies]);

  return (
    <div className="min-h-screen animate-view-enter">
      <HeroSection />

      {/* Genre Carousels */}
      <div className="relative z-10 -mt-16 space-y-4 pb-12">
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
  const { currentView, setUser, setMovies, moviesLoaded } = useAppStore();

  /* Fetch all movies from DB on first load */
  useEffect(() => {
    if (moviesLoaded) return;
    fetch('/api/movies?limit=100&sort=views&order=desc')
      .then((r) => r.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setMovies(json.data);
        }
      })
      .catch((err) => console.error('Failed to fetch movies from DB:', err));
  }, [moviesLoaded, setMovies]);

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
    </div>
  );
}