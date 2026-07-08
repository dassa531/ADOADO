'use client';

import dynamic from 'next/dynamic';
import { useAppStore } from '@/lib/store';
import {
  getTrendingMovies,
  getNewReleases,
  getMostWatched,
  getMoviesByGenre,
  getSeries,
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
  Tv,
} from 'lucide-react';

/* Lazy load all view components */
const Navbar = dynamic(() => import('@/components/flicknest/Navbar'), { ssr: false });
const HeroSection = dynamic(() => import('@/components/flicknest/HeroSection'), { ssr: false });
const SearchPanel = dynamic(() => import('@/components/flicknest/SearchPanel'), { ssr: false });
const ProfilePage = dynamic(() => import('@/components/flicknest/ProfilePage'), { ssr: false });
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

const VideoPlayer = dynamic(() => import('@/components/flicknest/VideoPlayer'), { ssr: false });

function HomePage() {
  return (
    <div className="min-h-screen animate-view-enter">
      <HeroSection />

      {/* Genre Carousels */}
      <div className="relative z-10 -mt-16 space-y-4 pb-12">
        <MovieCarousel
          title="Top 10"
          subtitle="Watch everyone's favorite movies"
          movies={getMostWatched().slice(0, 10)}
          icon={<Flame className="h-4 w-4" />}
          showRank
        />
        <MovieCarousel
          title="Trending Now"
          subtitle="What people are watching"
          movies={getTrendingMovies()}
          icon={<Eye className="h-4 w-4" />}
        />
        <MovieCarousel
          title="New Releases"
          subtitle="Fresh content just added"
          movies={getNewReleases()}
          icon={<Sparkles className="h-4 w-4" />}
        />
        <MovieCarousel
          title="Action"
          subtitle="Adrenaline-pumping hits"
          movies={getMoviesByGenre('Action')}
          icon={<Sword className="h-4 w-4" />}
        />
        <MovieCarousel
          title="Sci-Fi"
          subtitle="Explore the future"
          movies={getMoviesByGenre('Sci-Fi')}
          icon={<Rocket className="h-4 w-4" />}
        />
        <MovieCarousel
          title="Drama"
          subtitle="Stories that move you"
          movies={getMoviesByGenre('Drama').slice(0, 15)}
          icon={<Drama className="h-4 w-4" />}
        />
        <MovieCarousel
          title="Romance"
          subtitle="Love stories & more"
          movies={getMoviesByGenre('Romance')}
          icon={<Heart className="h-4 w-4" />}
        />
        <MovieCarousel
          title="Horror"
          subtitle="Fear at its finest"
          movies={getMoviesByGenre('Horror')}
          icon={<Ghost className="h-4 w-4" />}
        />
        <MovieCarousel
          title="TV Series"
          subtitle="Binge-worthy shows"
          movies={getSeries()}
          icon={<Tv className="h-4 w-4" />}
        />
      </div>
    </div>
  );
}

export default function FlickNestApp() {
  const { currentView } = useAppStore();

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