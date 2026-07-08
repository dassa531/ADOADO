'use client';

import { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MovieCard } from './MovieCard';
import type { Movie } from '@/lib/store';

interface MovieCarouselProps {
  title: string;
  movies: Movie[];
  icon?: React.ReactNode;
}

const SCROLL_AMOUNT = 800;

export function MovieCarousel({ title, movies, icon }: MovieCarouselProps) {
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
    <section ref={sectionRef} className="relative group/section py-4 md:py-6">
      {/* Title Row */}
      <div className="flex items-center justify-between px-4 md:px-12 mb-4">
        <div className="flex items-center gap-2.5">
          {icon && <span className="text-sky-accent">{icon}</span>}
          <h2 className="text-xl md:text-2xl font-bold text-white">
            {title}
          </h2>
        </div>
        <button
          className="text-sky-accent text-sm font-semibold hover:underline underline-offset-4 transition-opacity duration-200 hover:opacity-80"
          onClick={() => {
            /* navigate to full listing */
          }}
        >
          See All
        </button>
      </div>

      {/* Carousel Container */}
      <div className="relative">
        {/* Left Fade Mask */}
        <div
          className="pointer-events-none absolute left-0 top-0 bottom-0 w-12 md:w-20 z-10 opacity-0 group-hover/section:opacity-100 transition-opacity duration-500"
          style={{
            background:
              'linear-gradient(to right, #080808 0%, rgba(14,14,20,0.8) 40%, transparent 100%)',
          }}
        />

        {/* Right Fade Mask */}
        <div
          className="pointer-events-none absolute right-0 top-0 bottom-0 w-12 md:w-20 z-10 opacity-0 group-hover/section:opacity-100 transition-opacity duration-500"
          style={{
            background:
              'linear-gradient(to left, #080808 0%, rgba(14,14,20,0.8) 40%, transparent 100%)',
          }}
        />

        {/* Left Arrow */}
        {canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-1 md:left-3 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-10 h-10 rounded-full glass opacity-0 group-hover/section:opacity-100 transition-all duration-300 hover:neon-glow-crimson hover:scale-110"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-5 h-5 text-white" />
          </button>
        )}

        {/* Right Arrow */}
        {canScrollRight && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-1 md:right-3 top-1/2 -translate-y-1/2 z-20 flex items-center justify-center w-10 h-10 rounded-full glass opacity-0 group-hover/section:opacity-100 transition-all duration-300 hover:neon-glow-crimson hover:scale-110"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-5 h-5 text-white" />
          </button>
        )}

        {/* Scrollable Track */}
        <div
          ref={scrollRef}
          onScroll={updateScrollState}
          className="flex gap-3.5 sm:gap-4 overflow-x-auto hide-scrollbar px-4 md:px-12 scroll-smooth will-change-scroll"
          style={{ isolation: 'isolate' } as React.CSSProperties}
        >
          {isVisible
            ? movies.map((movie, index) => (
                <div
                  key={movie.id}
                  className="flex-shrink-0 w-[170px] sm:w-[195px] md:w-[220px] lg:w-[230px]"
                >
                  <MovieCard movie={movie} index={index} />
                </div>
              ))
            : movies.map((movie) => (
                <div
                  key={movie.id}
                  className="flex-shrink-0 w-[170px] sm:w-[195px] md:w-[220px] lg:w-[230px]"
                >
                  <div className="aspect-[2/3] rounded-lg bg-white/5 animate-pulse" />
                </div>
              ))
          }
        </div>
      </div>
    </section>
  );
}