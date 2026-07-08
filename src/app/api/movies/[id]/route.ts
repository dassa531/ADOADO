import { NextRequest, NextResponse } from 'next/server';
import { getMovieById, getRelatedMovies, movies } from '@/lib/mock-data';

/**
 * GET /api/movies/[id]
 *
 * Path params:
 *   id – movie slug (e.g. "ember-siege")
 *
 * Query params (optional):
 *   related – "true" to include related movies
 *   related_limit – max related movies (default: 10)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = request.nextUrl;

  const movie = getMovieById(id);

  if (!movie) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: `Movie with id "${id}" not found`,
        },
      },
      { status: 404 }
    );
  }

  const response: Record<string, unknown> = {
    success: true,
    data: movie,
  };

  // Include related movies if requested
  if (searchParams.get('related') === 'true') {
    const limit = Math.min(20, Math.max(1, parseInt(searchParams.get('related_limit') || '10', 10)));
    const related = getRelatedMovies(id).slice(0, limit);
    response.related = related;
  }

  return NextResponse.json(response);
}