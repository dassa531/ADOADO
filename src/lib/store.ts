import { create } from 'zustand';

export type MovieView = 'home' | 'movie' | 'search' | 'profile' | 'player';

export interface Movie {
  id: string;
  title: string;
  description: string;
  poster: string;
  backdrop: string;
  genres: string[];
  actors: string[];
  director: string;
  year: number;
  runtime: string;
  rating: number;
  language: string;
  country: string;
  watchLink: string;
  downloadLink: string;
  telegramLink: string;
  trailerLink: string;
  imdbRating: number;
  quality: string;
  category: string;
  views: number;
  trending?: boolean;
  newRelease?: boolean;
}

export interface AppState {
  currentView: MovieView;
  selectedMovie: Movie | null;
  searchQuery: string;
  favorites: string[];
  watchlist: string[];
  recentlyWatched: string[];
  setCurrentView: (view: MovieView) => void;
  selectMovie: (movie: Movie | null) => void;
  setSearchQuery: (q: string) => void;
  toggleFavorite: (id: string) => void;
  toggleWatchlist: (id: string) => void;
  addRecentlyWatched: (id: string) => void;
}

// Fix: remove trailing duplicate import
export const useAppStore = create<AppState>((set) => ({
  currentView: 'home',
  selectedMovie: null,
  searchQuery: '',
  favorites: [],
  watchlist: [],
  recentlyWatched: [],
  setCurrentView: (view) => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'instant' });
    set({ currentView: view });
  },
  selectMovie: (movie) => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'instant' });
    set({ selectedMovie: movie, currentView: movie ? 'movie' : 'home' });
  },
  setSearchQuery: (q) => set({ searchQuery: q }),
  toggleFavorite: (id) => set((s) => ({
    favorites: s.favorites.includes(id) ? s.favorites.filter(f => f !== id) : [...s.favorites, id]
  })),
  toggleWatchlist: (id) => set((s) => ({
    watchlist: s.watchlist.includes(id) ? s.watchlist.filter(w => w !== id) : [...s.watchlist, id]
  })),
  addRecentlyWatched: (id) => set((s) => ({
    recentlyWatched: [id, ...s.recentlyWatched.filter(r => r !== id)].slice(0, 20)
  })),
}));