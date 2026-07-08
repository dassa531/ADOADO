import { NextRequest, NextResponse } from 'next/server';
import { movies } from '@/lib/mock-data';

/**
 * GET /api/movies/trending
 *
 * Query params (optional):
 *   limit – max results (default: 12, max: 50)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '12', 10)));

  const trending = movies
    .filter((m) => m.trending)
    .sort((a, b) => b.views - a.views)
    .slice(0, limit);

  return NextResponse.json({
    success: true,
    data: trending,
    count: trending.length,
  });
}