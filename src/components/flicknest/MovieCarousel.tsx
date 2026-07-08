'use client';

import { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MovieCard } from './MovieCard';
import type { Movie } from '@/lib/store';

interface MovieCarouselProps {
  title: string;
  subtitle?: string;
  movies: Movie[];
  icon?: React.ReactNode;
  variant?: 'grid' | 'poster';
  showRank?: boolean;
}

const SCROLL_AMOUNT = 600;

export function MovieCarousel({
  title,
  subtitle,
  movies,
  icon,
  variant = 'grid',
  showRank = false,
}: MovieCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [isVisible, setIsVisible] = useState(false);

  /* Lazy load section with IntersectionObserver */
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px', threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const updateScrollState = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const offset = direction === 'left' ? -SCROLL_AMOUNT : SCROLL_AMOUNT;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  };

  if (!movies || movies.length === 0) return null;

  const isGrid = variant === 'grid';

  return (
    <section ref={sectionRef} className="relative py-4 md:py-6">
      {/* ── Section Title ── */}
      <div className="flex items-center justify-between px-4 md:px-6 mb-3 md:mb-4">
        <div className="flex items-center gap-3">
          {/* Red pill title (like StreamBox reference) */}
          <span className="section-pill">
            {icon}
            {title}
          </span>
          {subtitle && (
            <span className="hidden text-sm text-white/40 sm:inline">{subtitle}</span>
          )}
        </div>

        {isGrid && (
          <button
            className="text-sm font-semibold text-[#E11D48] transition-opacity hover:opacity-70"
            onClick={() => {}}
          >
            See All
          </button>
        )}
      </div>

      {/* ── Scrollable Container ── */}
      <div className="relative">
        {/* Left Arrow */}
        {isGrid && canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-1 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white opacity-0 backdrop-blur-sm transition-all hover:bg-black/90 group-hover/section:opacity-100 md:opacity-100"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* Right Arrow */}
        {isGrid && canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-1 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white opacity-0 backdrop-blur-sm transition-all hover:bg-black/90 group-hover/section:opacity-100 md:opacity-100"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}

        {/* ── Grid Layout (PC) / Horizontal Scroll (mobile for grid, always for poster) ── */}
        {isGrid ? (
          /* Grid: responsive columns on PC, horizontal scroll on mobile */
          <div className="px-4 md:px-6">
            {isVisible ? (
              <div
                ref={scrollRef}
                onScroll={updateScrollState}
                className="flex gap-3 overflow-x-auto hide-scrollbar scroll-smooth md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 md:gap-4 md:overflow-x-visible"
              >
                {movies.map((movie, index) => (
                  <MovieCard
                    key={movie.id}
                    movie={movie}
                    index={index}
                    rank={showRank ? index : undefined}
                    variant="grid"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3 md:grid-cols-4 lg:grid-cols-5 md:gap-4">
                {movies.slice(0, 10).map((movie) => (
                  <div key={movie.id} className="aspect-[3/4] sm:aspect-[2/3] animate-pulse rounded-lg bg-white/5" />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Poster variant: horizontal scroll with Watch/Info buttons */
          <div
            ref={scrollRef}
            onScroll={updateScrollState}
            className="flex gap-3 overflow-x-auto hide-scrollbar px-4 md:px-6 scroll-smooth"
          >
            {isVisible
              ? movies.map((movie, index) => (
                  <div
                    key={movie.id}
                    className="w-[140px] flex-shrink-0 sm:w-[160px] md:w-[175px]"
                  >
                    <MovieCard movie={movie} index={index} variant="poster" />
                  </div>
                ))
              : movies.slice(0, 8).map((movie) => (
                  <div
                    key={movie.id}
                    className="w-[140px] flex-shrink-0 sm:w-[160px] md:w-[175px]"
                  >
                    <div className="aspect-[2/3] animate-pulse rounded-lg bg-white/5" />
                    <div className="mt-2 h-3 w-3/4 animate-pulse rounded bg-white/5" />
                    <div className="mt-1.5 h-2.5 w-1/3 animate-pulse rounded bg-white/5" />
                    <div className="mt-2 flex gap-2">
                      <div className="h-8 flex-1 animate-pulse rounded-md bg-white/5" />
                      <div className="h-8 w-8 animate-pulse rounded-md bg-white/5" />
                      <div className="h-8 w-8 animate-pulse rounded-md bg-white/5" />
                    </div>
                  </div>
                ))}
          </div>
        )}
      </div>
    </section>
  );
}