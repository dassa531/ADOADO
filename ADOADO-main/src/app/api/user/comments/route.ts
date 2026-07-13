import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET /api/user/comments?movieId=xxx&userEmail=xxx
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const movieId = searchParams.get('movieId');
  if (!movieId) return NextResponse.json({ error: 'movieId required' }, { status: 400 });

  const comments = await prisma.comment.findMany({
    where: { movieId },
    orderBy: { createdAt: 'asc' },
  });
  return NextResponse.json({ success: true, data: comments });
}

// POST /api/user/comments
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { movieId, userEmail, userName, avatar, text } = body;
    if (!movieId || !userEmail || !text) {
      return NextResponse.json({ error: 'movieId, userEmail and text are required' }, { status: 400 });
    }
    const comment = await prisma.comment.create({
      data: { movieId, userEmail, userName: userName || userEmail.split('@')[0], avatar: avatar || '', text },
    });
    return NextResponse.json({ success: true, data: comment });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
