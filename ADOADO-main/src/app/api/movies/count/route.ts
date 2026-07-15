import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const count = await db.movie.count();
    const latest = await db.movie.findFirst({
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, poster: true, createdAt: true },
    });

    return NextResponse.json({
      success: true,
      count,
      latestId: latest?.id ?? null,
      latestTitle: latest?.title ?? null,
      latestPoster: latest?.poster ?? null,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message },
      { status: 500 }
    );
  }
}
