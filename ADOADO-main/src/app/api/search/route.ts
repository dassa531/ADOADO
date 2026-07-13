import { NextRequest, NextResponse } from 'next/server';
import { movies, searchMovies } from '@/lib/mock-data';

/**
 * GET /api/search
 *
 * Query params:
 *   q       – search query (required)
 *   limit   – max results (default: 20, max: 50)
 *   suggest – "true" to return quick suggestions (top 5, minimal data)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const q = searchParams.get('q')?.trim() || '';

  if (!q) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'MISSING_QUERY',
          message: 'Query parameter "q" is required',
        },
      },
      { status: 400 }
    );
  }

  const isSuggest = searchParams.get('suggest') === 'true';
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));

  const results = searchMovies(q).slice(0, isSuggest ? 5 : limit);

  if (isSuggest) {
    // Return minimal data for autocomplete/suggestions
    const suggestions = results.map((m) => ({
      id: m.id,
      title: m.title,
      year: m.year,
      poster: m.poster,
      genres: m.genres.slice(0, 2),
      rating: m.rating,
    }));

    return NextResponse.json({
      success: true,
      data: suggestions,
      query: q,
      count: suggestions.length,
    });
  }

  return NextResponse.json({
    success: true,
    data: results,
    query: q,
    count: results.length,
  });
}