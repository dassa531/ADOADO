import { NextResponse } from 'next/server';
import { movies } from '@/lib/mock-data';

/**
 * GET /api/admin/stats
 *
 * Returns dashboard statistics:
 *   - Total movies, total views, active users estimate
 *   - Genre distribution
 *   - Views over time (simulated weekly data)
 *   - Recent uploads
 *   - Quality breakdown
 */
export async function GET() {
  // ── Basic Stats ──
  const totalMovies = movies.length;
  const totalViews = movies.reduce((sum, m) => sum + m.views, 0);

  // ── Average Rating ──
  const avgRating = Math.round((movies.reduce((sum, m) => sum + m.rating, 0) / totalMovies) * 10) / 10;

  // ── Genre Distribution ──
  const genreMap = new Map<string, { count: number; views: number }>();
  for (const movie of movies) {
    for (const genre of movie.genres) {
      const existing = genreMap.get(genre) || { count: 0, views: 0 };
      existing.count += 1;
      existing.views += movie.views;
      genreMap.set(genre, existing);
    }
  }
  const genreDistribution = Array.from(genreMap.entries())
    .map(([name, stats]) => ({
      name,
      count: stats.count,
      views: stats.views,
      percentage: Math.round((stats.count / totalMovies) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  // ── Quality Breakdown ──
  const qualityMap = new Map<string, number>();
  for (const movie of movies) {
    const q = movie.quality.split(' ')[0]; // "4K", "1080p", etc.
    qualityMap.set(q, (qualityMap.get(q) || 0) + 1);
  }
  const qualityBreakdown = Array.from(qualityMap.entries())
    .map(([quality, count]) => ({ quality, count }))
    .sort((a, b) => b.count - a.count);

  // ── Year Distribution ──
  const yearMap = new Map<number, number>();
  for (const movie of movies) {
    yearMap.set(movie.year, (yearMap.get(movie.year) || 0) + 1);
  }
  const yearDistribution = Array.from(yearMap.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => b.year - a.year);

  // ── Weekly Views (simulated) ──
  const weeklyViews = [
    { day: 'Mon', value: Math.round(totalViews * 0.0012) },
    { day: 'Tue', value: Math.round(totalViews * 0.0009) },
    { day: 'Wed', value: Math.round(totalViews * 0.0014) },
    { day: 'Thu', value: Math.round(totalViews * 0.0007) },
    { day: 'Fri', value: Math.round(totalViews * 0.0016) },
    { day: 'Sat', value: Math.round(totalViews * 0.0017) },
    { day: 'Sun', value: Math.round(totalViews * 0.0013) },
  ];

  // ── Recent Uploads ──
  const recentUploads = [...movies]
    .sort((a, b) => b.year - a.year || b.views - a.views)
    .slice(0, 8)
    .map((m) => ({
      id: m.id,
      title: m.title,
      poster: m.poster,
      quality: m.quality,
      genres: m.genres.slice(0, 2),
      views: m.views,
      year: m.year,
      director: m.director,
    }));

  // ── Top Movies ──
  const topMovies = [...movies]
    .sort((a, b) => b.views - a.views)
    .slice(0, 10)
    .map((m) => ({
      id: m.id,
      title: m.title,
      poster: m.poster,
      views: m.views,
      rating: m.rating,
      year: m.year,
    }));

  return NextResponse.json({
    success: true,
    data: {
      overview: {
        totalMovies,
        totalViews,
        avgRating,
        estimatedActiveUsers: '45.2K',
        telegramConnected: true,
        lastSync: '2 minutes ago',
      },
      genreDistribution,
      qualityBreakdown,
      yearDistribution,
      weeklyViews,
      recentUploads,
      topMovies,
    },
  });
}