'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Plus, Star, Info, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/lib/store';
import type { Movie } from '@/lib/store';

/* ────────────────────────────── Featured Movies Data ────────────────────────────── */

const featuredMovies: Movie[] = [
  {
    id: 'hero-1',
    title: 'Stellar Horizon',
    description:
      'In the year 2187, a rogue astrophysicist discovers a wormhole at the edge of the solar system — and the signal coming from the other side is unmistakably human.',
    poster: 'https://picsum.photos/seed/stellar-poster/400/600',
    backdrop: 'https://picsum.photos/seed/flicknest-hero/1920/1080',
    genres: ['Sci-Fi', 'Action', 'Drama'],
    actors: ['Elena Voss', 'Marcus Chen', 'Aisha Okafor'],
    director: 'Nora Ishikawa',
    year: 2024,
    runtime: '2h 28m',
    rating: 8.7,
    language: 'English',
    country: 'USA',
    watchLink: '#',
    trailerLink: '#',
    imdbRating: 8.7,
    quality: '4K',
    category: 'movie',
    views: 12_400_000,
    trending: true,
    newRelease: true,
  },
  {
    id: 'hero-2',
    title: 'Midnight Protocol',
    description:
      'A disgraced intelligence officer uncovers a global surveillance network that has been silently manipulating governments for decades — and she is its next target.',
    poster: 'https://picsum.photos/seed/midnight-poster/400/600',
    backdrop: 'https://picsum.photos/seed/flicknest-midnight/1920/1080',
    genres: ['Thriller', 'Action'],
    actors: ['James Whitfield', 'Sana Mirza', 'Leo Strand'],
    director: 'Denis Karpov',
    year: 2024,
    runtime: '2h 11m',
    rating: 8.3,
    language: 'English',
    country: 'UK',
    watchLink: '#',
    trailerLink: '#',
    imdbRating: 8.3,
    quality: '4K HDR',
    category: 'movie',
    views: 9_800_000,
    trending: true,
  },
  {
    id: 'hero-3',
    title: 'The Last Ember',
    description:
      'After a catastrophic solar event leaves Earth in perpetual twilight, a lone cartographer must cross the ash-covered continents to reach the last functioning city — before the final light dies.',
    poster: 'https://picsum.photos/seed/ember-poster/400/600',
    backdrop: 'https://picsum.photos/seed/flicknest-ember/1920/1080',
    genres: ['Sci-Fi', 'Adventure', 'Drama'],
    actors: ['Theo Park', 'Amara Diallo', 'Ren Takahashi'],
    director: 'Sofia Almeda',
    year: 2024,
    runtime: '2h 44m',
    rating: 9.1,
    language: 'English',
    country: 'Canada',
    watchLink: '#',
    trailerLink: '#',
    imdbRating: 9.1,
    quality: 'IMAX 4K',
    category: 'movie',
    views: 15_200_000,
    trending: true,
    newRelease: true,
  },
  {
    id: 'hero-4',
    title: 'Obsidian Veil',
    description:
      'Twin sisters separated at birth discover each other on opposite sides of a shadow war between parallel dimensions, where memories are the most dangerous currency.',
    poster: 'https://picsum.photos/seed/obsidian-poster/400/600',
    backdrop: 'https://picsum.photos/seed/flicknest-obsidian/1920/1080',
    genres: ['Fantasy', 'Sci-Fi', 'Mystery'],
    actors: ['Zara Knight', 'Luna Knight', 'Dev Patel'],
    director: 'Jordan Ayala',
    year: 2024,
    runtime: '2h 19m',
    rating: 8.9,
    language: 'English',
    country: 'Australia',
    watchLink: '#',
    trailerLink: '#',
    imdbRating: 8.9,
    quality: '4K Dolby Vision',
    category: 'movie',
    views: 11_600_000,
    trending: true,
    newRelease: true,
  },
];

/* ────────────────────────────── Animation Config ────────────────────────────── */

const EASE_OUT = [0.25, 0.46, 0.45, 0.94] as const;
const DURATION = 0.7;

const backdropVariants = {
  initial: { opacity: 0, scale: 1.08 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: DURATION, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    transition: { duration: DURATION * 0.8, ease: EASE_OUT },
  },
};

const contentVariants = {
  initial: { opacity: 0, y: 30, filter: 'blur(8px)' },
  animate: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: DURATION, ease: EASE_OUT, delay: 0.15 },
  },
  exit: {
    opacity: 0,
    y: -20,
    filter: 'blur(6px)',
    transition: { duration: DURATION * 0.6, ease: EASE_OUT },
  },
};

const ratingVariants = {
  initial: { opacity: 0, x: 40, scale: 0.8 },
  animate: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: DURATION, ease: EASE_OUT, delay: 0.3 },
  },
  exit: {
    opacity: 0,
    x: 30,
    scale: 0.9,
    transition: { duration: DURATION * 0.5, ease: EASE_OUT },
  },
};

const badgeVariants = {
  initial: { opacity: 0, scale: 0.8, y: 10 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE_OUT, delay: 0.1 },
  },
  exit: {
    opacity: 0,
    scale: 0.8,
    transition: { duration: 0.3, ease: EASE_OUT },
  },
};

/* ────────────────────────────── Component ────────────────────────────── */

export default function HeroSection() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isPaused, setIsPaused] = useState(false);
  const { selectMovie, toggleWatchlist } = useAppStore();

  const movie = featuredMovies[currentIndex];

  /* ── Auto-rotate ── */
  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % featuredMovies.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isPaused]);

  /* ── Parallax on mouse move ── */
  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;  // -1 to 1
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;  // -1 to 1
    setMousePos({ x, y });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setMousePos({ x: 0, y: 0 });
  }, []);

  const goToSlide = useCallback((index: number) => {
    setCurrentIndex(index);
    setIsPaused(true);
    setTimeout(() => setIsPaused(false), 10000); // resume after 10s
  }, []);

  return (
    <section
      className="relative h-screen min-h-screen w-full overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={() => setIsPaused(true)}
    >
      {/* ── Background Layer ── */}
      <AnimatePresence mode="wait">
        <motion.div
          key={movie.id}
          className="absolute inset-0"
          variants={backdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          <div
            className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-transform duration-[2000ms] ease-out"
            style={{
              backgroundImage: `url(${movie.backdrop})`,
              transform: `translate(${mousePos.x * -12}px, ${mousePos.y * -8}px) scale(1.05)`,
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* ── Gradient Overlays ── */}
      <div className="gradient-hero absolute inset-0 z-[1]" />
      <div className="gradient-horizontal absolute inset-0 z-[2]" />

      {/* ── Animated Accent Lines ── */}
      <div className="pointer-events-none absolute inset-0 z-[3]">
        {/* Left edge accent */}
        <motion.div
          className="absolute left-0 top-0 h-full w-[2px]"
          animate={{
            background: [
              'linear-gradient(180deg, transparent 0%, rgba(157,78,221,0.0) 20%, rgba(157,78,221,0.6) 50%, rgba(0,212,255,0.6) 80%, transparent 100%)',
              'linear-gradient(180deg, transparent 0%, rgba(0,212,255,0.6) 20%, rgba(157,78,221,0.6) 50%, rgba(0,212,255,0.0) 80%, transparent 100%)',
              'linear-gradient(180deg, transparent 0%, rgba(157,78,221,0.0) 20%, rgba(157,78,221,0.6) 50%, rgba(0,212,255,0.6) 80%, transparent 100%)',
            ],
          }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Right edge accent */}
        <motion.div
          className="absolute right-0 top-0 h-full w-[2px]"
          animate={{
            background: [
              'linear-gradient(180deg, transparent 0%, rgba(0,212,255,0.0) 30%, rgba(0,212,255,0.5) 60%, rgba(157,78,221,0.5) 85%, transparent 100%)',
              'linear-gradient(180deg, transparent 0%, rgba(157,78,221,0.5) 30%, rgba(0,212,255,0.5) 60%, rgba(0,212,255,0.0) 85%, transparent 100%)',
              'linear-gradient(180deg, transparent 0%, rgba(0,212,255,0.0) 30%, rgba(0,212,255,0.5) 60%, rgba(157,78,221,0.5) 85%, transparent 100%)',
            ],
          }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Bottom horizontal accent bar */}
        <motion.div
          className="absolute bottom-0 left-0 h-[1px] w-full"
          animate={{
            background: [
              'linear-gradient(90deg, transparent 0%, rgba(157,78,221,0.4) 25%, rgba(0,212,255,0.4) 50%, rgba(157,78,221,0.4) 75%, transparent 100%)',
              'linear-gradient(90deg, transparent 0%, rgba(0,212,255,0.4) 25%, rgba(255,158,69,0.3) 50%, rgba(0,212,255,0.4) 75%, transparent 100%)',
              'linear-gradient(90deg, transparent 0%, rgba(157,78,221,0.4) 25%, rgba(0,212,255,0.4) 50%, rgba(157,78,221,0.4) 75%, transparent 100%)',
            ],
          }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Top horizontal accent line */}
        <motion.div
          className="absolute left-0 top-0 h-[1px] w-full"
          animate={{
            background: [
              'linear-gradient(90deg, rgba(157,78,221,0.3) 0%, transparent 30%, transparent 70%, rgba(0,212,255,0.3) 100%)',
              'linear-gradient(90deg, transparent 0%, rgba(0,212,255,0.3) 30%, rgba(157,78,221,0.3) 70%, transparent 100%)',
              'linear-gradient(90deg, rgba(157,78,221,0.3) 0%, transparent 30%, transparent 70%, rgba(0,212,255,0.3) 100%)',
            ],
          }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Ambient corner glow — top right */}
        <motion.div
          className="absolute -right-32 -top-32 h-64 w-64 rounded-full"
          animate={{
            background: 'radial-gradient(circle, rgba(157,78,221,0.15) 0%, transparent 70%)',
            opacity: [0.5, 0.8, 0.5],
            scale: [1, 1.15, 1],
          }}
          transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Ambient corner glow — bottom left */}
        <motion.div
          className="absolute -bottom-24 -left-24 h-48 w-48 rounded-full"
          animate={{
            background: 'radial-gradient(circle, rgba(0,212,255,0.1) 0%, transparent 70%)',
            opacity: [0.4, 0.7, 0.4],
            scale: [1, 1.1, 1],
          }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      {/* ── Main Content ── */}
      <div className="relative z-10 flex h-full flex-col justify-end px-6 pb-24 sm:px-10 md:px-16 lg:px-24">
        <AnimatePresence mode="wait">
          <motion.div
            key={movie.id}
            variants={contentVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="max-w-2xl"
          >
            {/* Trending Badge */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`badge-${movie.id}`}
                variants={badgeVariants}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <span className="neon-glow-purple animate-pulse-glow mb-5 inline-flex items-center gap-2 rounded-full border border-[rgba(157,78,221,0.4)] bg-[rgba(157,78,221,0.15)] px-4 py-1.5 text-xs font-bold tracking-[0.2em] uppercase text-[#00D4FF]">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#00D4FF]" />
                  {movie.newRelease ? 'New Release' : 'Trending Now'}
                </span>
              </motion.div>
            </AnimatePresence>

            {/* Title */}
            <h1 className="text-glow-purple mb-4 text-5xl font-bold leading-tight tracking-tight text-white md:text-6xl lg:text-7xl">
              {movie.title}
            </h1>

            {/* Metadata */}
            <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-[rgba(255,255,255,0.55)]">
              <span className="text-white/70">{movie.year}</span>
              <span className="text-[rgba(255,255,255,0.2)]">|</span>
              <span>{movie.runtime}</span>
              <span className="text-[rgba(255,255,255,0.2)]">|</span>
              <span>{movie.genres.join(', ')}</span>
              <span className="text-[rgba(255,255,255,0.2)]">|</span>
              <span className="rounded bg-[rgba(0,212,255,0.15)] px-2 py-0.5 text-xs font-semibold text-[#00D4FF]">
                {movie.quality}
              </span>
            </div>

            {/* Description */}
            <p className="mb-8 max-w-xl text-base leading-relaxed text-[rgba(255,255,255,0.65)] md:text-lg">
              {movie.description}
            </p>

            {/* Buttons */}
            <div className="flex flex-wrap items-center gap-4">
              {/* Download Button */}
              <Button
                onClick={() => selectMovie(movie)}
                className="group relative h-12 overflow-hidden rounded-full border-0 px-7 text-base font-semibold text-white transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_30px_rgba(157,78,221,0.5),0_0_60px_rgba(0,212,255,0.2)] active:scale-[0.98]"
                style={{
                  background: 'linear-gradient(135deg, #9D4EDD 0%, #00D4FF 100%)',
                }}
              >
                {/* Shimmer overlay */}
                <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
                  <span
                    className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite]"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent)',
                    }}
                  />
                </span>
                <Download className="mr-2 h-5 w-5 fill-white transition-transform duration-300 group-hover:scale-110" />
                Download
              </Button>

              {/* Telegram Download Button */}
              <Button
                onClick={() => selectMovie(movie)}
                className="group relative h-12 overflow-hidden rounded-full border-0 px-7 text-base font-semibold text-white transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_30px_rgba(0,136,204,0.4)] active:scale-[0.98]"
                style={{
                  background: 'linear-gradient(135deg, #0088cc 0%, #00a8e8 100%)',
                }}
              >
                <Send className="mr-2 h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
                Telegram
              </Button>

              {/* Add to Watchlist */}
              <Button
                onClick={() => toggleWatchlist(movie.id)}
                variant="ghost"
                className="glass group h-12 rounded-full border border-[rgba(255,255,255,0.2)] px-6 text-base font-semibold text-white transition-all duration-300 hover:border-[rgba(255,255,255,0.4)] hover:bg-[rgba(255,255,255,0.1)] hover:shadow-[0_0_20px_rgba(255,255,255,0.1)] active:scale-[0.98]"
              >
                <Plus className="mr-2 h-5 w-5 transition-transform duration-300 group-hover:rotate-90 group-hover:scale-110" />
                Watchlist
              </Button>

              {/* More Info */}
              <Button
                onClick={() => selectMovie(movie)}
                variant="ghost"
                className="group h-12 w-12 rounded-full border border-[rgba(255,255,255,0.15)] text-white/70 transition-all duration-300 hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.08)] hover:text-white"
              >
                <Info className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* ── IMDb-Style Rating Badge (right side) ── */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`rating-${movie.id}`}
            variants={ratingVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="absolute bottom-32 right-6 hidden md:right-16 lg:right-24 lg:block"
          >
            <div
              className="glass relative flex items-center gap-3 rounded-xl px-5 py-3"
              style={{
                boxShadow:
                  '0 0 20px rgba(255,158,69,0.15), 0 4px 30px rgba(0,0,0,0.4)',
              }}
            >
              {/* Star icon */}
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[rgba(255,158,69,0.15)]">
                <Star className="h-5 w-5 fill-[#FF9E45] text-[#FF9E45]" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-medium tracking-wider text-[rgba(255,255,255,0.45)]">
                  IMDb
                </span>
                <span className="text-2xl font-bold leading-none text-white">
                  {movie.imdbRating.toFixed(1)}
                </span>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* ── Progress Bar ── */}
        <div className="absolute bottom-0 left-0 right-0 z-10">
          <div className="h-1 w-full bg-[rgba(255,255,255,0.05)]">
            <AnimatePresence mode="wait">
              <motion.div
                key={`progress-${movie.id}`}
                className="h-full"
                style={{
                  background:
                    'linear-gradient(90deg, #9D4EDD, #00D4FF, #9D4EDD)',
                  backgroundSize: '200% 100%',
                }}
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                exit={{ width: '0%' }}
                transition={
                  isPaused
                    ? { duration: 0 }
                    : { duration: 6, ease: 'linear' }
                }
              />
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── Indicator Dots ── */}
      <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3">
        {featuredMovies.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            aria-label={`Go to slide ${index + 1}`}
            className="group relative flex items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-[#9D4EDD] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080808] rounded-full"
          >
            <motion.span
              className="block rounded-full transition-colors duration-300"
              animate={
                index === currentIndex
                  ? {
                      width: 32,
                      height: 4,
                      backgroundColor: '#9D4EDD',
                      boxShadow: '0 0 10px rgba(157,78,221,0.6)',
                    }
                  : {
                      width: 4,
                      height: 4,
                      backgroundColor: 'rgba(255,255,255,0.3)',
                      boxShadow: '0 0 0px transparent',
                    }
              }
              transition={{ duration: 0.4, ease: 'easeOut' }}
              whileHover={
                index !== currentIndex
                  ? {
                      width: 20,
                      backgroundColor: 'rgba(255,255,255,0.5)',
                    }
                  : undefined
              }
            />
          </button>
        ))}
      </div>

      {/* ── Vignette (cinematic depth) ── */}
      <div
        className="pointer-events-none absolute inset-0 z-[4]"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 50%, rgba(8,8,8,0.5) 100%)',
        }}
      />
    </section>
  );
}