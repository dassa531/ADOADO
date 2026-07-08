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
          className="text-sm font-semibold text-[#00BFFF] transition-opacity hover:opacity-70"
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
            className="absolute left-0.5 top-1/2 -translate-y-1/2 z-50 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white/80 opacity-0 backdrop-blur-md transition-all duration-300 hover:bg-black/80 hover:text-white group-hover/section:opacity-100 md:opacity-100 border border-white/10"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {/* Right Arrow */}
        {canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-0.5 top-1/2 -translate-y-1/2 z-50 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white/80 opacity-0 backdrop-blur-md transition-all duration-300 hover:bg-black/80 hover:text-white group-hover/section:opacity-100 md:opacity-100 border border-white/10"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          className="flex gap-2.5 sm:gap-3 overflow-x-auto hide-scrollbar scroll-smooth px-4 md:px-6"
          style={{ isolation: 'isolate' }}
        >
          {isVisible
            ? movies.map((movie, index) => (
                <div
                  key={movie.id}
                  className="flex-shrink-0 w-[130px] sm:w-[165px] md:w-[185px] lg:w-[205px] xl:w-[225px]"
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
                  className="flex-shrink-0 w-[130px] sm:w-[165px] md:w-[185px] lg:w-[205px] xl:w-[225px]"
                >
                  <div className="aspect-[2/3] animate-pulse rounded-md bg-white/[0.03]" />
                </div>
              ))}
        </div>
      </div>
    </section>
  );
}