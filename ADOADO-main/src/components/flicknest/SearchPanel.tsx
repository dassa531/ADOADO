'use client';
import { useState, useMemo, useEffect, useRef } from 'react';
import { Search, X, SlidersHorizontal, Star, Calendar, Globe, Film } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/lib/store';
import { MovieCard } from './MovieCard';
import type { Movie } from '@/lib/store';


const GENRES = ['All', 'Action', 'Sci-Fi', 'Drama', 'Romance', 'Horror', 'Thriller', 'Comedy', 'Fantasy', 'Animation', 'Crime'];
const YEARS = ['All', '2024', '2023', '2022'];
const RATING_FILTERS = ['All', '7+', '8+', '9+'] as const;

export default function SearchPanel() {
  const { selectMovie, setCurrentView, searchQuery, setSearchQuery, movies } = useAppStore();
  const [query, setQuery] = useState(searchQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedRating, setSelectedRating] = useState<string>('All');
  const [showFilters, setShowFilters] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Auto-focus on mount
  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 100);
    return () => clearTimeout(timer);
  }, []);

  // Debounce query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
      setSearchQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, setSearchQuery]);

  // Close suggestions on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Get search suggestions
  const suggestions = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    return movies
      .filter((m) => m.title.toLowerCase().includes(q))
      .slice(0, 5);
  }, [query, movies]);

  // Filtered results
  const results = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    let filtered: Movie[] = q
      ? movies.filter((m) =>
          m.title.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.actors.some((a) => a.toLowerCase().includes(q)) ||
          m.director.toLowerCase().includes(q) ||
          m.genres.some((g) => g.toLowerCase().includes(q))
        )
      : [...movies];

    // Genre filter
    if (selectedGenre !== 'All') {
      filtered = filtered.filter((m) => m.genres.includes(selectedGenre));
    }

    // Year filter
    if (selectedYear !== 'All') {
      const year = parseInt(selectedYear);
      filtered = filtered.filter((m) => m.year === year);
    }

    // Rating filter
    if (selectedRating !== 'All') {
      const minRating = parseInt(selectedRating);
      filtered = filtered.filter((m) => m.rating >= minRating);
    }

    return filtered;
  }, [debouncedQuery, selectedGenre, selectedYear, selectedRating, movies]);

  const handleClear = () => {
    setQuery('');
    setDebouncedQuery('');
    setSearchQuery('');
    setSelectedGenre('All');
    setSelectedYear('All');
    setSelectedRating('All');
    inputRef.current?.focus();
  };

  const handleSelectSuggestion = (movie: Movie) => {
    setQuery(movie.title);
    setDebouncedQuery(movie.title);
    setSearchQuery(movie.title);
    setShowSuggestions(false);
    selectMovie(movie);
  };

  const hasActiveFilters = selectedGenre !== 'All' || selectedYear !== 'All' || selectedRating !== 'All';

  return (
    <div className="min-h-screen bg-[#0D0D0D] px-4 pb-12 pt-20 md:pt-24 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex items-center justify-between animate-fade-in-up">
        <button
          onClick={() => setCurrentView('home')}
          className="flex items-center gap-2 text-sm text-white/60 transition-colors hover:text-white"
        >
          <X size={18} />
          <span>Back</span>
        </button>
        <h1 className="bg-gradient-to-r from-[#A855F7] to-[#FF1493] bg-clip-text text-lg font-bold text-transparent">
          Search Movies
        </h1>
        <div className="w-16" />
      </div>

      {/* Search Bar */}
      <div className="relative mx-auto mb-6 max-w-2xl animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-5 text-white/40">
            <Search size={20} />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => {
              if (query.trim()) setShowSuggestions(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setShowSuggestions(false);
                inputRef.current?.blur();
              }
            }}
            placeholder="Search movies, actors, directors..."
            className="h-14 w-full rounded-full border border-white/10 bg-white/[0.07] pl-14 pr-14 text-base text-white placeholder-white/40 shadow-[0_0_40px_rgba(168,85,247,0.08)] backdrop-blur-xl transition-all duration-300 focus:border-[#A855F7]/50 focus:shadow-[0_0_60px_rgba(168,85,247,0.15)] focus:outline-none"
          />
          {query && (
            <button
              onClick={handleClear}
              className="absolute right-5 flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/60 transition-all hover:bg-white/20 hover:text-white"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Suggestions Dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div
            ref={suggestionsRef}
            className="absolute left-0 right-0 top-full z-50 mt-2 origin-top overflow-hidden rounded-2xl border border-white/10 bg-[#121212]/95 p-2 shadow-2xl backdrop-blur-xl animate-dropdown-in"
          >
            {suggestions.map((movie) => (
              <button
                key={movie.id}
                onClick={() => handleSelectSuggestion(movie)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.07]"
              >
                <img
                  src={movie.poster}
                  alt={movie.title}
                  className="h-12 w-8 flex-shrink-0 rounded-md object-cover"
                  loading="lazy"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">
                    {movie.title}
                  </p>
                  <p className="text-xs text-white/50">
                    {movie.year} · {movie.genres.slice(0, 2).join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs text-[#FFA500]">
                  <Star size={10} className="fill-[#FFA500]" />
                  {movie.rating}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filter Toggle + Active Filters Count */}
      <div className="mb-4 flex items-center justify-center gap-3 animate-fade-in" style={{ animationDelay: '0.2s' }}>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-300 ${
            showFilters || hasActiveFilters
              ? 'bg-[#A855F7]/20 text-[#A855F7] shadow-[0_0_20px_rgba(168,85,247,0.15)]'
              : 'bg-white/[0.05] text-white/60 hover:bg-white/[0.08] hover:text-white'
          }`}
        >
          <SlidersHorizontal size={14} />
          Filters
          {hasActiveFilters && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#A855F7] text-[10px] font-bold text-white">
              {[selectedGenre !== 'All', selectedYear !== 'All', selectedRating !== 'All'].filter(Boolean).length}
            </span>
          )}
        </button>
        {hasActiveFilters && (
          <button
            onClick={() => {
              setSelectedGenre('All');
              setSelectedYear('All');
              setSelectedRating('All');
            }}
            className="text-xs text-white/40 transition-colors hover:text-white/70"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Filter Pills */}
      {showFilters && (
        <div className="animate-collapse-in">
          <div className="mx-auto mb-8 max-w-4xl space-y-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 backdrop-blur-sm">
            {/* Genres */}
            <div>
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/40">
                <Film size={12} />
                Genre
              </div>
              <div className="flex flex-wrap gap-2">
                {GENRES.map((genre) => (
                  <button
                    key={genre}
                    onClick={() => setSelectedGenre(genre)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ${
                      selectedGenre === genre
                        ? 'bg-[#A855F7] text-white shadow-[0_0_16px_rgba(168,85,247,0.4)]'
                        : 'bg-white/[0.06] text-white/60 hover:bg-white/[0.1] hover:text-white'
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>

            {/* Year */}
            <div>
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/40">
                <Calendar size={12} />
                Year
              </div>
              <div className="flex flex-wrap gap-2">
                {YEARS.map((year) => (
                  <button
                    key={year}
                    onClick={() => setSelectedYear(year)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ${
                      selectedYear === year
                        ? 'bg-[#A855F7] text-white shadow-[0_0_16px_rgba(168,85,247,0.4)]'
                        : 'bg-white/[0.06] text-white/60 hover:bg-white/[0.1] hover:text-white'
                    }`}
                  >
                    {year}
                  </button>
                ))}
              </div>
            </div>

            {/* Rating */}
            <div>
              <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/40">
                <Star size={12} />
                Rating
              </div>
              <div className="flex flex-wrap gap-2">
                {RATING_FILTERS.map((rating) => (
                  <button
                    key={rating}
                    onClick={() => setSelectedRating(rating)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ${
                      selectedRating === rating
                        ? 'bg-[#A855F7] text-white shadow-[0_0_16px_rgba(168,85,247,0.4)]'
                        : 'bg-white/[0.06] text-white/60 hover:bg-white/[0.1] hover:text-white'
                    }`}
                  >
                    {rating === 'All' ? 'All Ratings' : `${rating} Stars`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Genre Pills (always visible when filters are hidden) */}
      {!showFilters && (
        <div className="mx-auto mb-8 flex max-w-4xl flex-wrap justify-center gap-2 animate-fade-in" style={{ animationDelay: '0.25s' }}>
          {GENRES.filter((g) => g !== 'All').map((genre) => (
            <button
              key={genre}
              onClick={() => {
                setSelectedGenre(selectedGenre === genre ? 'All' : genre);
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-all duration-200 ${
                selectedGenre === genre
                  ? 'bg-[#A855F7] text-white shadow-[0_0_16px_rgba(168,85,247,0.3)]'
                  : 'bg-white/[0.04] text-white/50 hover:bg-white/[0.08] hover:text-white/80'
              }`}
            >
              {genre}
            </button>
          ))}
        </div>
      )}

      {/* Results Count */}
      <div className="mb-6 flex items-center justify-between px-1 animate-fade-in" style={{ animationDelay: '0.3s' }}>
        <p className="text-sm text-white/50">
          <span className="font-semibold text-white">{results.length}</span>{' '}
          {results.length === 1 ? 'movie' : 'movies'} found
          {debouncedQuery && (
            <span>
              {' '}for &ldquo;
              <span className="text-[#FF1493]">{debouncedQuery}</span>&rdquo;
            </span>
          )}
        </p>
        {(selectedGenre !== 'All' || selectedYear !== 'All' || selectedRating !== 'All') && (
          <div className="flex gap-1.5">
            {selectedGenre !== 'All' && (
              <Badge
                variant="outline"
                className="cursor-pointer border-[#A855F7]/30 bg-[#A855F7]/10 text-[#A855F7] hover:bg-[#A855F7]/20"
                onClick={() => setSelectedGenre('All')}
              >
                {selectedGenre} <X size={10} className="ml-1" />
              </Badge>
            )}
            {selectedYear !== 'All' && (
              <Badge
                variant="outline"
                className="cursor-pointer border-[#A855F7]/30 bg-[#A855F7]/10 text-[#A855F7] hover:bg-[#A855F7]/20"
                onClick={() => setSelectedYear('All')}
              >
                {selectedYear} <X size={10} className="ml-1" />
              </Badge>
            )}
            {selectedRating !== 'All' && (
              <Badge
                variant="outline"
                className="cursor-pointer border-[#A855F7]/30 bg-[#A855F7]/10 text-[#A855F7] hover:bg-[#A855F7]/20"
                onClick={() => setSelectedRating('All')}
              >
                {selectedRating}+ <X size={10} className="ml-1" />
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Results Grid */}
      {results.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {results.map((movie, i) => (
            <MovieCard key={movie.id} movie={movie} index={i} variant="grid" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-in-scale">
          <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-white/[0.03] ring-1 ring-white/10">
            <Search size={32} className="text-white/20" />
          </div>
          <h3 className="mb-2 text-lg font-semibold text-white/70">No movies found</h3>
          <p className="max-w-sm text-sm text-white/40">
            Try adjusting your search query or filters to find what you&apos;re looking for.
          </p>
          <button
            onClick={handleClear}
            className="mt-4 rounded-full bg-[#A855F7]/20 px-5 py-2 text-sm font-medium text-[#A855F7] transition-colors hover:bg-[#A855F7]/30"
          >
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}