'use client';

import dynamic from 'next/dynamic';
import { useAppStore } from '@/lib/store';
import {
  getTrendingMovies,
  getNewReleases,
  getMostWatched,
  getMoviesByGenre,
} from '@/lib/mock-data';
import {
  Sparkles,
  Eye,
  Sword,
  Rocket,
  Drama,
  Heart,
  Ghost,
  Flame,
} from 'lucide-react';

/* Lazy load all view components */
const Navbar = dynamic(() => import('@/components/flicknest/Navbar'), { ssr: false });
const HeroSection = dynamic(() => import('@/components/flicknest/HeroSection'), { ssr: false });
const SearchPanel = dynamic(() => import('@/components/flicknest/SearchPanel'), { ssr: false });
const AdminPanel = dynamic(() => import('@/components/flicknest/AdminPanel'), { ssr: false });
const Footer = dynamic(() => import('@/components/flicknest/Footer'), { ssr: false });

/* Lazy load with named export handling */
const MovieCarousel = dynamic(
  () => import('@/components/flicknest/MovieCarousel').then((mod) => {
    const Comp = mod.MovieCarousel;
    Comp.displayName = 'MovieCarousel';
    return { default: Comp };
  }),
  { ssr: false }
);

const MovieDetails = dynamic(
  () => import('@/components/flicknest/MovieDetails').then((mod) => {
    const Comp = mod.MovieDetails;
    Comp.displayName = 'MovieDetails';
    return { default: Comp };
  }),
  { ssr: false }
);

function HomePage() {
  return (
    <div className="min-h-screen animate-view-enter">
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
    </div>
  );
}

export default function FlickNestApp() {
  const { currentView } = useAppStore();

  return (
    <div className="flex min-h-screen flex-col bg-deep-space">
      <Navbar />

      <main className="flex-1">
        <div key={currentView} className="animate-view-enter">
          {currentView === 'home' && <HomePage />}
          {currentView === 'movie' && <MovieDetails />}
          {currentView === 'search' && <SearchPanel />}
          {currentView === 'admin' && <AdminPanel />}
        </div>
      </main>

      <Footer />
    </div>
  );
}