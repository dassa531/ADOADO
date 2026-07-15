'use client';

import { Play, Info, Star, Send, Heart, ThumbsUp, Tv } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { Movie } from '@/lib/store';

interface MovieCardProps {
  movie: Movie;
  index?: number;
  rank?: number;
  variant?: string;
}

export function MovieCard({ movie, index = 0, rank, variant }: MovieCardProps) {
  const { selectMovie, toggleFavorite } = useAppStore();
  const isFav = useAppStore((s) => s.favorites.includes(movie.id));
  const matchPct = Math.floor(Math.random() * 15) + 85;

  return (
    <div
      className="pro-card animate-card-entrance"
      style={{ animationDelay: `${Math.min(index * 0.04, 0.3)}s` }}
      onClick={() => selectMovie(movie)}
    >
      {/* Poster */}
      <div className="pro-card-poster">
        <img
          src={movie.poster}
          alt={movie.title}
          className="pro-card-img"
          loading="lazy"
          decoding="async"
          draggable={false}
        />

        {/* Always-visible bottom gradient + minimal info */}
        <div className="pro-card-base-info" />

        {/* Always visible: title + meta */}
        <div className="pro-card-always-info">
          <h3 className="pro-card-title">{movie.title}</h3>
          <div className="pro-card-meta">
            <span className="pro-match">{matchPct}%</span>
            <span>{movie.year}</span>
            <span className="flex items-center gap-0.5 text-amber-400">
              <Star size={9} fill="currentColor" />
              {movie.rating.toFixed(1)}
            </span>
          </div>
        </div>

        {/* Quality badge — always visible */}
        <div className="pro-quality">{movie.quality}</div>

        {/* Series badge */}
        {movie.category === 'Series' && (
          <div className="absolute left-1.5 top-1.5 z-10 flex items-center gap-1 rounded-md bg-[#A855F7]/90 px-1.5 py-0.5 text-[8px] font-bold text-white shadow-lg backdrop-blur-sm">
            <Tv size={8} />
            SERIES
          </div>
        )}

        {/* Trending indicator */}
        {movie.trending && (
          <div className="pro-trending">
            <ThumbsUp size={7} fill="currentColor" />
            HOT
          </div>
        )}

        {/* Top 10 rank number */}
        {rank !== undefined && rank < 10 && (
          <div className="pro-rank">{rank + 1}</div>
        )}

        {/* Hover: expanded overlay + actions */}
        <div className="pro-card-hover-layer">
          {/* Play button — wide pill */}
          <button
            onClick={(e) => { e.stopPropagation(); selectMovie(movie); }}
            className="pro-play-btn"
          >
            <Play size={13} fill="white" />
            <span>Watch</span>
          </button>

          {/* Secondary actions row */}
          <div className="pro-secondary-actions">
            <a
              href={movie.telegramLink || '#'}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="pro-icon-btn pro-telegram"
            >
              <Send size={13} />
            </a>
            <button
              onClick={(e) => { e.stopPropagation(); toggleFavorite(movie.id); }}
              className={`pro-icon-btn pro-fav ${isFav ? 'pro-fav-active' : ''}`}
            >
              <Heart size={13} fill={isFav ? '#FF1493' : 'none'} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); selectMovie(movie); }}
              className="pro-icon-btn"
            >
              <Info size={13} />
            </button>
          </div>

          {/* Genres */}
          <div className="pro-genres">
            {movie.genres.slice(0, 3).map((g) => (
              <span key={g}>{g}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}