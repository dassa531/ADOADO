import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET /api/user/comments?movieId=xxx OR ?userEmail=xxx
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const movieId = searchParams.get('movieId');
  const userEmail = searchParams.get('userEmail');
  
  if (!movieId && !userEmail) return NextResponse.json({ error: 'movieId or userEmail required' }, { status: 400 });

  const whereClause = movieId ? { movieId } : { userEmail: userEmail as string };

  const comments = await prisma.comment.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ success: true, data: comments });
}

// POST /api/user/comments
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { movieId, userEmail, userName, avatar, text, rating } = body;
    if (!movieId || !userEmail || !text) {
      return NextResponse.json({ error: 'movieId, userEmail and text are required' }, { status: 400 });
    }
    const comment = await prisma.comment.create({
      data: {
        movieId,
        userEmail,
        userName: userName || userEmail.split('@')[0],
        avatar: avatar || '',
        text,
        rating: rating ? Number(rating) : null,
      },
    });
    return NextResponse.json({ success: true, data: comment });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
