import { NextRequest, NextResponse } from 'next/server';
import { movies, getMoviesByGenre } from '@/lib/mock-data';

/**
 * GET /api/movies
 *
 * Query params (all optional):
 *   q          – search query (title, actor, director)
 *   genre      – filter by genre
 *   year       – filter by year
 *   rating_min – minimum rating (e.g. 7, 8, 9)
 *   sort       – "rating" | "views" | "year" | "title" (default: "views")
 *   order      – "asc" | "desc" (default: "desc")
 *   page       – page number (default: 1)
 *   limit      – items per page (default: 20, max: 50)
 *   quality    – filter by quality (e.g. "4K", "1080p")
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const q = searchParams.get('q')?.trim() || '';
  const genre = searchParams.get('genre')?.trim() || '';
  const year = searchParams.get('year')?.trim() || '';
  const ratingMin = parseFloat(searchParams.get('rating_min') || '0');
  const sort = searchParams.get('sort') || 'views';
  const order = searchParams.get('order') || 'desc';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
  const quality = searchParams.get('quality')?.trim() || '';

  // ── Base dataset ──
  let result = [...movies];

  // ── Search filter ──
  if (q) {
    const lower = q.toLowerCase();
    result = result.filter((m) => {
      const haystack = [m.title, m.director, ...m.actors].join(' ').toLowerCase();
      return haystack.includes(lower);
    });
  }

  // ── Genre filter ──
  if (genre && genre.toLowerCase() !== 'all') {
    const gLower = genre.toLowerCase();
    result = result.filter((m) => m.genres.some((g) => g.toLowerCase() === gLower));
  }

  // ── Year filter ──
  if (year && year !== 'All') {
    const y = parseInt(year, 10);
    if (!isNaN(y)) {
      result = result.filter((m) => m.year === y);
    }
  }

  // ── Rating filter ──
  if (ratingMin > 0) {
    result = result.filter((m) => m.rating >= ratingMin);
  }

  // ── Quality filter ──
  if (quality) {
    const qLower = quality.toLowerCase();
    result = result.filter((m) => m.quality.toLowerCase().includes(qLower));
  }

  // ── Sort ──
  const validSorts = ['rating', 'views', 'year', 'title'] as const;
  const sortKey = validSorts.includes(sort as typeof validSorts[number]) ? sort : 'views';
  const isAsc = order.toLowerCase() === 'asc';

  result.sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case 'rating':
        cmp = a.rating - b.rating;
        break;
      case 'views':
        cmp = a.views - b.views;
        break;
      case 'year':
        cmp = a.year - b.year;
        break;
      case 'title':
        cmp = a.title.localeCompare(b.title);
        break;
    }
    return isAsc ? cmp : -cmp;
  });

  // ── Pagination ──
  const total = result.length;
  const totalPages = Math.ceil(total / limit);
  const start = (page - 1) * limit;
  const paginated = result.slice(start, start + limit);

  return NextResponse.json({
    success: true,
    data: paginated,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  });
}