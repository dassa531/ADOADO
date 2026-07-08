'use client';

import { motion } from 'framer-motion';
import { Star, Download, Heart } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { Movie } from '@/lib/store';

interface MovieCardProps {
  movie: Movie;
  index?: number;
}

export function MovieCard({ movie, index = 0 }: MovieCardProps) {
  const { selectMovie, toggleFavorite, favorites } = useAppStore();
  const isFavorite = favorites.includes(movie.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3, delay: index * 0.03, ease: 'easeOut' }}
      className="group relative cursor-pointer"
      onClick={() => selectMovie(movie)}
    >
      {/* Poster Container */}
      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/10 transition-all duration-500 ease-out group-hover:ring-[#9D4EDD]/50 group-hover:shadow-[0_0_30px_rgba(157,78,221,0.25)] group-hover:scale-[1.03]">
        <img
          src={movie.poster}
          alt={movie.title}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          loading="lazy"
          decoding="async"
        />

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

        {/* Quality Badge */}
        <div className="absolute left-2 top-2">
          <span className="inline-flex items-center rounded-md bg-[#00D4FF]/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black backdrop-blur-sm">
            {movie.quality}
          </span>
        </div>

        {/* New Release Badge */}
        {movie.newRelease && (
          <div className="absolute left-2 top-8">
            <span className="inline-flex items-center rounded-md bg-[#FF9E45]/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black backdrop-blur-sm">
              New
            </span>
          </div>
        )}

        {/* Trending Badge - no emoji */}
        {movie.trending && (
          <div className="absolute right-2 top-2">
            <span className="inline-flex items-center rounded-md bg-[#9D4EDD]/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-sm">
              Trending
            </span>
          </div>
        )}

        {/* Favorite Button */}
        <button
          className="absolute right-2 bottom-14 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-all duration-300 hover:bg-[#9D4EDD]/80 hover:scale-110"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(movie.id);
          }}
        >
          <Heart
            size={14}
            className={`transition-colors duration-200 ${isFavorite ? 'fill-red-500 text-red-500' : ''}`}
          />
        </button>

        {/* Download Button Overlay */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#9D4EDD]/90 shadow-[0_0_30px_rgba(157,78,221,0.5)] backdrop-blur-sm transition-all duration-300 group-hover:scale-110">
            <Download size={24} className="text-white" />
          </div>
        </div>

        {/* Bottom Info */}
        <div className="absolute bottom-0 left-0 right-0 p-3">
          <h3 className="mb-1 line-clamp-2 text-sm font-semibold leading-tight text-white">
            {movie.title}
          </h3>
          <div className="flex items-center gap-2 text-xs text-white/70">
            <span className="flex items-center gap-1">
              <Star size={10} className="fill-[#FF9E45] text-[#FF9E45]" />
              {movie.rating}
            </span>
            <span>{movie.year}</span>
            <span className="truncate">{movie.genres[0]}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}