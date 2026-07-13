import { NextResponse } from 'next/server';
import { movies } from '@/lib/mock-data';

/**
 * GET /api/genres
 *
 * Returns all available genres with movie counts and average ratings.
 */
export async function GET() {
  const genreMap = new Map<string, { count: number; totalRating: number; totalViews: number }>();

  for (const movie of movies) {
    for (const genre of movie.genres) {
      const existing = genreMap.get(genre) || { count: 0, totalRating: 0, totalViews: 0 };
      existing.count += 1;
      existing.totalRating += movie.rating;
      existing.totalViews += movie.views;
      genreMap.set(genre, existing);
    }
  }

  const genres = Array.from(genreMap.entries())
    .map(([name, stats]) => ({
      name,
      count: stats.count,
      avgRating: Math.round((stats.totalRating / stats.count) * 10) / 10,
      totalViews: stats.totalViews,
    }))
    .sort((a, b) => b.count - a.count);

  return NextResponse.json({
    success: true,
    data: genres,
    count: genres.length,
  });
}