import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET /api/user/history?userEmail=xxx  → returns array of movieIds (most recent first)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const userEmail = searchParams.get('userEmail');
  if (!userEmail) return NextResponse.json({ error: 'userEmail required' }, { status: 400 });

  const items = await prisma.history.findMany({ where: { userEmail }, orderBy: { watchedAt: 'desc' } });
  return NextResponse.json({ success: true, data: items.map((i) => i.movieId) });
}

// POST /api/user/history  { userEmail, movieId }  → upserts (updates watchedAt if exists)
export async function POST(req: NextRequest) {
  try {
    const { userEmail, movieId } = await req.json();
    if (!userEmail || !movieId) return NextResponse.json({ error: 'userEmail and movieId required' }, { status: 400 });

    await prisma.history.upsert({
      where: { userEmail_movieId: { userEmail, movieId } },
      update: { watchedAt: new Date() },
      create: { userEmail, movieId },
    });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
