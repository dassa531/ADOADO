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
  showRank?: boolean;
}

const SCROLL_AMOUNT = 600;

export function MovieCarousel({
  title,
  subtitle,
  movies,
  icon,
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

  return (
    <section ref={sectionRef} className="relative py-4 md:py-6">
      {/* ── Section Title ── */}
      <div className="flex items-center justify-between px-4 md:px-6 mb-3 md:mb-4">
        <div className="flex items-center gap-3">
          <span className="section-pill">
            {icon}
            {title}
          </span>
          {subtitle && (
            <span className="hidden text-sm text-white/40 sm:inline">{subtitle}</span>
          )}
        </div>

        <button
          className="text-sm font-semibold text-[#E11D48] transition-opacity hover:opacity-70"
          onClick={() => {}}
        >
          See All
        </button>
      </div>

      {/* ── Scrollable Row ── */}
      <div className="relative group/section">
        {/* Left Arrow */}
        {canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-1 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white opacity-0 backdrop-blur-sm transition-all duration-300 hover:bg-black/90 group-hover/section:opacity-100 md:opacity-100"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* Right Arrow */}
        {canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-1 top-1/2 -translate-y-1/2 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white opacity-0 backdrop-blur-sm transition-all duration-300 hover:bg-black/90 group-hover/section:opacity-100 md:opacity-100"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}

        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          className="flex gap-3 overflow-x-auto hide-scrollbar scroll-smooth px-4 md:px-6"
          style={{ isolation: 'isolate' }}
        >
          {isVisible
            ? movies.map((movie, index) => (
                <div
                  key={movie.id}
                  className="flex-shrink-0 w-[150px] sm:w-[180px] md:w-[200px] lg:w-[220px] xl:w-[240px]"
                >
                  <MovieCard
                    movie={movie}
                    index={index}
                    rank={showRank ? index : undefined}
                  />
                </div>
              ))
            : movies.slice(0, 10).map((movie) => (
                <div
                  key={movie.id}
                  className="flex-shrink-0 w-[150px] sm:w-[180px] md:w-[200px] lg:w-[220px] xl:w-[240px]"
                >
                  <div className="aspect-[2/3] animate-pulse rounded-lg bg-white/5" />
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}