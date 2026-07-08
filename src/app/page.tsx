'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useAppStore } from '@/lib/store';
import Navbar from '@/components/flicknest/Navbar';
import HeroSection from '@/components/flicknest/HeroSection';
import { MovieCarousel } from '@/components/flicknest/MovieCarousel';
import { MovieDetails } from '@/components/flicknest/MovieDetails';
import SearchPanel from '@/components/flicknest/SearchPanel';
import AdminPanel from '@/components/flicknest/AdminPanel';
import VideoPlayer from '@/components/flicknest/VideoPlayer';
import Footer from '@/components/flicknest/Footer';
import {
  getTrendingMovies,
  getNewReleases,
  getMostWatched,
  getMoviesByGenre,
} from '@/lib/mock-data';
import {
  TrendingUp,
  Sparkles,
  Eye,
  Sword,
  Rocket,
  Drama,
  Heart,
  Ghost,
  Flame,
} from 'lucide-react';

const pageTransition = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] },
};

function HomePage() {
  return (
    <motion.div {...pageTransition} className="min-h-screen">
      <HeroSection />

      {/* Genre Carousels */}
      <div className="relative z-10 -mt-16 space-y-2 pb-12">
        <MovieCarousel
          title="Trending Now"
          movies={getTrendingMovies()}
          icon={<Flame className="h-6 w-6" />}
        />
        <MovieCarousel
          title="New Releases"
          movies={getNewReleases()}
          icon={<Sparkles className="h-6 w-6" />}
        />
        <MovieCarousel
          title="Most Watched"
          movies={getMostWatched()}
          icon={<Eye className="h-6 w-6" />}
        />
        <MovieCarousel
          title="Action Movies"
          movies={getMoviesByGenre('Action')}
          icon={<Sword className="h-6 w-6" />}
        />
        <MovieCarousel
          title="Sci-Fi Movies"
          movies={getMoviesByGenre('Sci-Fi')}
          icon={<Rocket className="h-6 w-6" />}
        />
        <MovieCarousel
          title="Drama"
          movies={getMoviesByGenre('Drama').slice(0, 15)}
          icon={<Drama className="h-6 w-6" />}
        />
        <MovieCarousel
          title="Romance"
          movies={getMoviesByGenre('Romance')}
          icon={<Heart className="h-6 w-6" />}
        />
        <MovieCarousel
          title="Horror"
          movies={getMoviesByGenre('Horror')}
          icon={<Ghost className="h-6 w-6" />}
        />
      </div>
    </motion.div>
  );
}

export default function FlickNestApp() {
  const { currentView } = useAppStore();

  return (
    <div className="flex min-h-screen flex-col bg-deep-space">
      <Navbar />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {currentView === 'home' && <HomePage key="home" />}
          {currentView === 'movie' && <MovieDetails key="movie" />}
          {currentView === 'search' && (
            <motion.div {...pageTransition} key="search">
              <SearchPanel />
            </motion.div>
          )}
          {currentView === 'admin' && (
            <motion.div {...pageTransition} key="admin">
              <AdminPanel />
            </motion.div>
          )}
          {currentView === 'player' && (
            <motion.div
              key="player"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <VideoPlayer />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {currentView !== 'player' && <Footer />}
    </div>
  );
}