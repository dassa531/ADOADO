import { create } from 'zustand';

export type MovieView = 'home' | 'movie' | 'search' | 'profile' | 'player';

export interface Episode {
  id: string;
  episodeNumber: number;
  title: string;
  description: string;
  thumbnail: string;
  duration: string;
  watchLink: string;
  released?: boolean;
}

export interface Season {
  seasonNumber: number;
  title: string;
  episodes: Episode[];
}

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
  createdAt?: string;
  seasons?: Season[];
  totalEpisodes?: number;
  totalSeasons?: number;
}

export interface AppState {
  currentView: MovieView;
  selectedMovie: Movie | null;
  selectedSeason: number;
  selectedEpisode: Episode | null;
  searchQuery: string;
  favorites: string[];
  watchlist: string[];
  recentlyWatched: string[];
  watchedEpisodes: string[];
  user: any | null;
  // DB movies
  movies: Movie[];
  moviesLoaded: boolean;
  knownMovieCount: number;
  setMovies: (movies: Movie[]) => void;
  addMovies: (newMovies: Movie[]) => void;
  setKnownMovieCount: (count: number) => void;
  setCurrentView: (view: MovieView) => void;
  selectMovie: (movie: Movie | null) => void;
  setSelectedSeason: (season: number) => void;
  setSelectedEpisode: (episode: Episode | null) => void;
  markEpisodeWatched: (episodeId: string) => void;
  setSearchQuery: (q: string) => void;
  toggleFavorite: (id: string) => void;
  toggleWatchlist: (id: string) => void;
  addRecentlyWatched: (id: string) => void;
  setUser: (user: any | null) => void;
}

/* ── Helpers to sync with DB API ── */
async function dbPost(path: string, body: object) {
  try {
    await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch { /* silent fail */ }
}

async function dbLoadUserData(email: string): Promise<{ favorites: string[]; watchlist: string[]; recentlyWatched: string[] }> {
  try {
    const [favRes, wlRes, histRes] = await Promise.all([
      fetch(`/api/user/favorites?userEmail=${encodeURIComponent(email)}`),
      fetch(`/api/user/watchlist?userEmail=${encodeURIComponent(email)}`),
      fetch(`/api/user/history?userEmail=${encodeURIComponent(email)}`),
    ]);
    const [fav, wl, hist] = await Promise.all([favRes.json(), wlRes.json(), histRes.json()]);
    return {
      favorites: fav.success ? fav.data : [],
      watchlist: wl.success ? wl.data : [],
      recentlyWatched: hist.success ? hist.data : [],
    };
  } catch {
    return { favorites: [], watchlist: [], recentlyWatched: [] };
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  currentView: 'home',
  selectedMovie: null,
  selectedSeason: 1,
  selectedEpisode: null,
  searchQuery: '',
  favorites: [],
  watchlist: [],
  recentlyWatched: [],
  watchedEpisodes: [],
  user: null,
  movies: [],
  moviesLoaded: false,
  knownMovieCount: 0,
  setMovies: (movies) => set({ movies, moviesLoaded: true, knownMovieCount: movies.length }),
  addMovies: (newMovies) => set((s) => ({
    movies: [
      ...newMovies.filter((nm) => !s.movies.find((m) => m.id === nm.id)),
      ...s.movies,
    ],
    knownMovieCount: s.knownMovieCount + newMovies.filter((nm) => !s.movies.find((m) => m.id === nm.id)).length,
  })),
  setKnownMovieCount: (count) => set({ knownMovieCount: count }),
  setCurrentView: (view) => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'instant' });
    set({ currentView: view });
  },
  selectMovie: (movie) => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'instant' });
    set({ selectedMovie: movie, currentView: movie ? 'movie' : 'home', selectedSeason: 1, selectedEpisode: null });
  },
  setSelectedSeason: (season) => set({ selectedSeason: season, selectedEpisode: null }),
  setSelectedEpisode: (episode) => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'instant' });
    set({ selectedEpisode: episode, currentView: episode ? 'player' : 'movie' });
  },
  markEpisodeWatched: (episodeId) => set((s) => ({
    watchedEpisodes: s.watchedEpisodes.includes(episodeId)
      ? s.watchedEpisodes
      : [...s.watchedEpisodes, episodeId]
  })),
  setSearchQuery: (q) => set({ searchQuery: q }),

  toggleFavorite: (id) => {
    const s = get();
    const updated = s.favorites.includes(id)
      ? s.favorites.filter(f => f !== id)
      : [...s.favorites, id];
    set({ favorites: updated });
    // Sync to localStorage (instant) + DB (async)
    if (typeof window !== 'undefined' && s.user) {
      localStorage.setItem(`flicknest_favs_${s.user.id}`, JSON.stringify(updated));
      dbPost('/api/user/favorites', { userEmail: s.user.email, movieId: id });
    }
  },

  toggleWatchlist: (id) => {
    const s = get();
    const updated = s.watchlist.includes(id)
      ? s.watchlist.filter(w => w !== id)
      : [...s.watchlist, id];
    set({ watchlist: updated });
    if (typeof window !== 'undefined' && s.user) {
      localStorage.setItem(`flicknest_watchlist_${s.user.id}`, JSON.stringify(updated));
      dbPost('/api/user/watchlist', { userEmail: s.user.email, movieId: id });
    }
  },

  addRecentlyWatched: (id) => {
    const s = get();
    const updated = [id, ...s.recentlyWatched.filter(r => r !== id)].slice(0, 20);
    set({ recentlyWatched: updated });
    if (typeof window !== 'undefined' && s.user) {
      localStorage.setItem(`flicknest_recent_${s.user.id}`, JSON.stringify(updated));
      dbPost('/api/user/history', { userEmail: s.user.email, movieId: id });
    }
  },

  setUser: (user) => {
    set({ user });
    if (!user) {
      set({ favorites: [], watchlist: [], recentlyWatched: [] });
      return;
    }
    // Load from localStorage immediately for instant UI
    if (typeof window !== 'undefined') {
      const uid = user.id;
      const favs = localStorage.getItem(`flicknest_favs_${uid}`);
      const watch = localStorage.getItem(`flicknest_watchlist_${uid}`);
      const recent = localStorage.getItem(`flicknest_recent_${uid}`);
      set({
        favorites: favs ? JSON.parse(favs) : [],
        watchlist: watch ? JSON.parse(watch) : [],
        recentlyWatched: recent ? JSON.parse(recent) : [],
      });
    }
    // Then load from DB and merge (DB is source of truth)
    dbLoadUserData(user.email).then(({ favorites, watchlist, recentlyWatched }) => {
      set({ favorites, watchlist, recentlyWatched });
      // Cache to localStorage for next load
      if (typeof window !== 'undefined') {
        localStorage.setItem(`flicknest_favs_${user.id}`, JSON.stringify(favorites));
        localStorage.setItem(`flicknest_watchlist_${user.id}`, JSON.stringify(watchlist));
        localStorage.setItem(`flicknest_recent_${user.id}`, JSON.stringify(recentlyWatched));
      }
    });
  },
}));