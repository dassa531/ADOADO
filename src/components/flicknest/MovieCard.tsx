'use client';

import { Play, Info, Star, Send, Heart, Plus, ThumbsUp } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { Movie } from '@/lib/store';

interface MovieCardProps {
  movie: Movie;
  index?: number;
  rank?: number;
}

export function MovieCard({ movie, index = 0, rank }: MovieCardProps) {
  const { selectMovie, toggleFavorite, toggleWatchlist } = useAppStore();
  const isFav = useAppStore((s) => s.favorites.includes(movie.id));
  const matchPct = Math.floor(Math.random() * 15) + 85; // 85-99%

  return (
    <div
      className="netflix-card animate-card-entrance"
      style={{ animationDelay: `${Math.min(index * 0.04, 0.3)}s` }}
    >
      {/* Poster Image */}
      <div className="netflix-card-poster">
        <img
          src={movie.poster}
          alt={movie.title}
          className="netflix-card-img"
          loading="lazy"
          decoding="async"
          draggable={false}
        />

        {/* Hover overlay gradient */}
        <div className="netflix-card-overlay" />

        {/* ── Quality Badge ── */}
        <div className="quality-badge">
          {movie.quality}
        </div>

        {/* ── Trending Badge ── */}
        {movie.trending && (
          <div className="trend-badge">
            <ThumbsUp size={8} fill="currentColor" />
            Trending
          </div>
        )}

        {/* ── Top 10 Rank ── */}
        {rank !== undefined && rank < 10 && (
          <div className="absolute -left-3 top-1/2 -translate-y-1/2 z-20 flex items-center">
            <span
              className="text-5xl sm:text-6xl font-black leading-none"
              style={{
                color: 'transparent',
                WebkitTextStroke: '2px rgba(225, 29, 72, 0.8)',
                textShadow: '0 0 20px rgba(225, 29, 72, 0.3)',
                fontFamily: 'var(--font-geist-sans)',
              }}
            >
              {rank + 1}
            </span>
          </div>
        )}

        {/* ── Slide-up Info Panel ── */}
        <div className="card-info">
          {/* Title */}
          <h3 className="netflix-card-title">{movie.title}</h3>

          {/* Meta row */}
          <div className="meta-row">
            <span className="match-pct">{matchPct}% Match</span>
            <span className="text-white/50">{movie.year}</span>
            <span className="text-white/50">{movie.runtime}</span>
            <span className="flex items-center gap-0.5 text-[#FBBF24]">
              <Star size={10} fill="#FBBF24" />
              {movie.rating.toFixed(1)}
            </span>
          </div>

          {/* Action buttons */}
          <div className="card-actions">
            <button
              onClick={(e) => {
                e.stopPropagation();
                selectMovie(movie);
              }}
              className="action-btn action-btn-play"
              title="Watch Now"
            >
              <Play size={14} fill="white" />
            </button>
            <a
              href={movie.telegramLink || '#'}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="action-btn action-btn-telegram"
              title="Telegram"
            >
              <Send size={14} />
            </a>
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(movie.id);
              }}
              className={`action-btn action-btn-fav ${isFav ? 'is-fav' : ''}`}
              title="Favorite"
            >
              <Heart size={14} fill={isFav ? '#E11D48' : 'none'} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleWatchlist(movie.id);
              }}
              className="action-btn action-btn-watchlist"
              title="Watchlist"
            >
              <Plus size={14} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                selectMovie(movie);
              }}
              className="action-btn action-btn-info"
              title="More Info"
            >
              <Info size={14} />
            </button>
          </div>

          {/* Genre tags */}
          <div className="genre-tags">
            {movie.genres.slice(0, 3).map((g) => (
              <span key={g} className="genre-tag">{g}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}