import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET /api/user/watchlist?userEmail=xxx  → returns array of movieIds
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const userEmail = searchParams.get('userEmail');
  if (!userEmail) return NextResponse.json({ error: 'userEmail required' }, { status: 400 });

  const items = await prisma.watchlist.findMany({ where: { userEmail }, orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ success: true, data: items.map((i) => i.movieId) });
}

// POST /api/user/watchlist  { userEmail, movieId }  → toggles
export async function POST(req: NextRequest) {
  try {
    const { userEmail, movieId } = await req.json();
    if (!userEmail || !movieId) return NextResponse.json({ error: 'userEmail and movieId required' }, { status: 400 });

    const existing = await prisma.watchlist.findUnique({ where: { userEmail_movieId: { userEmail, movieId } } });
    if (existing) {
      await prisma.watchlist.delete({ where: { id: existing.id } });
      return NextResponse.json({ success: true, action: 'removed' });
    } else {
      await prisma.watchlist.create({ data: { userEmail, movieId } });
      return NextResponse.json({ success: true, action: 'added' });
    }
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
