import { NextRequest, NextResponse } from 'next/server';
import { movies } from '@/lib/mock-data';

/**
 * GET /api/movies/new-releases
 *
 * Query params (optional):
 *   limit – max results (default: 12, max: 50)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '12', 10)));

  const newReleases = movies
    .filter((m) => m.newRelease)
    .sort((a, b) => b.year - a.year || b.views - a.views)
    .slice(0, limit);

  return NextResponse.json({
    success: true,
    data: newReleases,
    count: newReleases.length,
  });
}