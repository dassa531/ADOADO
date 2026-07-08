'use client';

import { Play, Info, Star, Send } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { Movie } from '@/lib/store';

interface MovieCardProps {
  movie: Movie;
  index?: number;
  rank?: number;
  variant?: 'grid' | 'poster';
}

export function MovieCard({ movie, index = 0, rank, variant = 'grid' }: MovieCardProps) {
  const { selectMovie } = useAppStore();

  if (variant === 'poster') {
    return <PosterCard movie={movie} index={index} />;
  }

  return <GridCard movie={movie} index={index} rank={rank} />;
}

/* ─── Grid Card (Image 15 style: landscape, overlay info, badges) ─── */
function GridCard({ movie, index, rank }: { movie: Movie; index: number; rank?: number }) {
  const { selectMovie } = useAppStore();

  return (
    <div
      className="animate-card-entrance cursor-pointer group"
      style={{ animationDelay: `${Math.min(index * 0.04, 0.3)}s` }}
      onClick={() => selectMovie(movie)}
    >
      <div className="relative overflow-hidden rounded-lg border border-white/15 bg-[#1a1a1a] transition-all duration-300 hover:border-white/30 hover:shadow-lg hover:shadow-black/40">
        {/* Poster Image */}
        <div className="relative aspect-[3/4] sm:aspect-[2/3]">
          <img
            src={movie.poster}
            alt={movie.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            decoding="async"
            draggable={false}
          />

          {/* Bottom gradient overlay */}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/90 via-black/50 to-transparent" />

          {/* ── Top 10 Red Circle ── */}
          {rank !== undefined && rank < 10 && (
            <div className="absolute left-2 top-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-[#E11D48] text-xs font-extrabold text-white shadow-md">
              {rank + 1}
            </div>
          )}

          {/* ── Quality Badge (top-left, only if no rank) ── */}
          {rank === undefined && (
            <div className="absolute left-2 top-2 z-10">
              <span className="rounded bg-[#E11D48] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                {movie.quality}
              </span>
            </div>
          )}

          {/* ── TV / MOVIE Badge (top-right) ── */}
          <div className="absolute right-2 top-2 z-10">
            <span className="rounded bg-[#E11D48] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
              {movie.category === 'Movie' ? 'Movie' : 'TV'}
            </span>
          </div>

          {/* ── Trending badge ── */}
          {movie.trending && (
            <div className="absolute right-2 top-9 z-10">
              <span className="rounded bg-[#FBBF24] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-black">
                Trending
              </span>
            </div>
          )}

          {/* ── Bottom Info (always visible) ── */}
          <div className="absolute inset-x-0 bottom-0 z-10 p-2.5">
            <h3 className="line-clamp-1 text-[12px] font-bold leading-tight text-white">
              {movie.title}
            </h3>
            <div className="mt-1 flex items-center gap-2 text-[10px]">
              <span className="text-white/60">{movie.year}</span>
              <span className="flex items-center gap-0.5 text-[#FBBF24]">
                <Star size={9} fill="#FBBF24" />
                {movie.rating.toFixed(1)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Poster Card (Image 14 style: portrait poster + title + Watch/Info buttons below) ─── */
function PosterCard({ movie, index }: { movie: Movie; index: number }) {
  const { selectMovie } = useAppStore();

  return (
    <div
      className="animate-card-entrance cursor-pointer"
      style={{ animationDelay: `${Math.min(index * 0.04, 0.3)}s` }}
      onClick={() => selectMovie(movie)}
    >
      {/* Poster */}
      <div className="relative overflow-hidden rounded-lg border border-white/10 bg-[#1a1a1a] transition-all duration-300 hover:border-white/25">
        <div className="relative aspect-[2/3]">
          <img
            src={movie.poster}
            alt={movie.title}
            className="h-full w-full object-cover"
            loading="lazy"
            decoding="async"
            draggable={false}
          />
          {/* Quality badge */}
          <div className="absolute right-2 top-2 z-10">
            <span className="rounded bg-[#E11D48] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
              {movie.quality}
            </span>
          </div>
        </div>
      </div>

      {/* Title + Year below poster */}
      <div className="mt-2 px-0.5">
        <h3 className="line-clamp-1 text-[13px] font-bold leading-tight text-white">
          {movie.title}
        </h3>
        <p className="mt-0.5 text-[11px] text-white/50">{movie.year}</p>
      </div>

      {/* Watch + Info + Telegram Buttons */}
      <div className="mt-2 flex gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            selectMovie(movie);
          }}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-md bg-[#E11D48] py-2 text-[12px] font-bold text-white transition-colors hover:bg-[#c4103a] active:scale-[0.97]"
        >
          <Play size={12} fill="white" />
          Watch
        </button>
        <a
          href={movie.telegramLink || '#'}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="flex items-center justify-center rounded-md bg-[#0088cc] px-3 py-2 transition-colors hover:bg-[#0077b5] active:scale-[0.97]"
        >
          <Send size={13} className="text-white" />
        </a>
        <button
          onClick={(e) => {
            e.stopPropagation();
            selectMovie(movie);
          }}
          className="flex items-center justify-center rounded-md bg-[#2a2a2a] px-3 py-2 transition-colors hover:bg-[#3a3a3a] active:scale-[0.97]"
        >
          <Info size={13} className="text-white" />
        </button>
      </div>
    </div>
  );
}