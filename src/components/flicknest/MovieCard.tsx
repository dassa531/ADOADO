'use client';

import { Play, Heart, ThumbsUp, ChevronDown, Send } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { Movie } from '@/lib/store';

interface MovieCardProps {
  movie: Movie;
  index?: number;
  rank?: number;
}

/* Generate a fake match percentage based on rating */
function getMatchPct(rating: number): number {
  return Math.min(99, Math.round(rating * 10 + Math.random() * 5));
}

export function MovieCard({ movie, index = 0, rank }: MovieCardProps) {
  const { selectMovie, toggleFavorite, favorites } = useAppStore();
  const isFavorite = favorites.includes(movie.id);
  const matchPct = getMatchPct(movie.rating);

  return (
    <div
      className="netflix-card animate-card-entrance"
      style={{ animationDelay: `${Math.min(index * 0.04, 0.4)}s` }}
      onClick={() => selectMovie(movie)}
    >
      {/* ── Poster Image ── */}
      <div className="relative aspect-[2/3] bg-[#141418]">
        <img
          src={movie.poster}
          alt={movie.title}
          className="card-poster h-full w-full object-cover"
          loading="lazy"
          decoding="async"
          draggable={false}
        />

        {/* ── Quality Badge (top-left) ── */}
        <div className="quality-badge">
          <span
            className="inline-block rounded px-1.5 py-px text-[9px] font-extrabold uppercase tracking-wider"
            style={{
              background: 'rgba(0,0,0,0.65)',
              backdropFilter: 'blur(8px)',
              color: '#38BDF8',
              border: '1px solid rgba(56,189,248,0.2)',
            }}
          >
            {movie.quality}
          </span>
        </div>

        {/* ── Trending / New Badge (top-right) ── */}
        <div className="trend-badge flex flex-col items-end gap-1">
          {movie.trending && (
            <span
              className="inline-block rounded px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-white"
              style={{
                background: 'rgba(225,29,72,0.85)',
                backdropFilter: 'blur(8px)',
              }}
            >
              Trending
            </span>
          )}
          {movie.newRelease && (
            <span
              className="inline-block rounded px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-black"
              style={{
                background: 'rgba(251,191,36,0.9)',
                backdropFilter: 'blur(8px)',
              }}
            >
              New
            </span>
          )}
        </div>

        {/* ── Rank Number (for top 10) ── */}
        {rank !== undefined && rank < 10 && (
          <div
            className="absolute -left-0.5 bottom-0 z-20"
            style={{
              fontSize: '120px',
              fontWeight: 900,
              lineHeight: 0.85,
              fontFamily: 'system-ui, sans-serif',
              color: 'transparent',
              WebkitTextStroke: '3px rgba(225,29,72,0.5)',
              textShadow: '0 0 30px rgba(225,29,72,0.3)',
              pointerEvents: 'none',
              userSelect: 'none',
            }}
          >
            {rank + 1}
          </div>
        )}

        {/* ── Always-visible bottom bar (title + rating) ── */}
        <div className="card-bottom">
          <h3 className="line-clamp-1 text-[13px] font-semibold leading-tight text-white">
            {movie.title}
          </h3>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="match-pct">{matchPct}% Match</span>
            <span
              className="meta-dot"
              style={{ width: 2, height: 2, display: 'inline-block', borderRadius: '50%', background: 'rgba(255,255,255,0.3)' }}
            />
            <span className="text-[10px] text-white/50">{movie.year}</span>
          </div>
        </div>

        {/* ── Hover Info Panel (slides up) ── */}
        <div className="card-info">
          {/* Action Buttons */}
          <div className="card-actions">
            {/* Play button */}
            <button
              className="card-action-btn primary-btn"
              onClick={(e) => {
                e.stopPropagation();
                selectMovie(movie);
              }}
              aria-label="Play"
            >
              <Play size={14} fill="white" />
            </button>

            {/* Telegram button */}
            <a
              href={movie.telegramLink || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="card-action-btn telegram-btn"
              onClick={(e) => e.stopPropagation()}
              aria-label="Telegram"
            >
              <Send size={12} />
            </a>

            {/* Favorite */}
            <button
              className={`card-action-btn ${isFavorite ? 'border-red-500 bg-red-500/30' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(movie.id);
              }}
              aria-label="Favorite"
            >
              <Heart
                size={13}
                className={isFavorite ? 'fill-red-500 text-red-500' : ''}
              />
            </button>

            {/* Like */}
            <button
              className="card-action-btn"
              onClick={(e) => e.stopPropagation()}
              aria-label="Like"
            >
              <ThumbsUp size={13} />
            </button>

            {/* Expand / More Info */}
            <button
              className="card-action-btn"
              onClick={(e) => {
                e.stopPropagation();
                selectMovie(movie);
              }}
              aria-label="More info"
            >
              <ChevronDown size={13} />
            </button>
          </div>

          {/* Meta Row */}
          <div className="meta-row">
            <span className="match-pct">{matchPct}% Match</span>
            <span className="meta-dot" />
            <span>{movie.year}</span>
            <span className="meta-dot" />
            <span>{movie.runtime}</span>
            <span className="meta-dot" />
            <span
              style={{
                padding: '0 3px',
                borderRadius: '2px',
                border: '1px solid rgba(255,255,255,0.25)',
                fontSize: '9px',
                lineHeight: '16px',
              }}
            >
              {movie.quality}
            </span>
          </div>

          {/* Genre Tags */}
          <div className="genre-tags mt-1.5">
            {movie.genres.slice(0, 3).map((genre) => (
              <span key={genre} className="genre-tag">
                {genre}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}