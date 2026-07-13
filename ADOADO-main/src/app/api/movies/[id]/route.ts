import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = request.nextUrl;

    // Find movie by ID (or slug/title)
    const movie = await db.movie.findUnique({
      where: { id }
    }) || await db.movie.findFirst({
      where: {
        OR: [
          { title: { equals: id } }
        ]
      }
    });

    if (!movie) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: `Movie with id/title "${id}" not found`,
          },
        },
        { status: 404 }
      );
    }

    // Map genres & actors from comma-separated string back to array
    const formattedMovie = {
      ...movie,
      genres: movie.genres ? movie.genres.split(',') : [],
      actors: movie.actors ? movie.actors.split(',') : []
    };

    const response: Record<string, unknown> = {
      success: true,
      data: formattedMovie,
    };

    // Include related movies if requested
    if (searchParams.get('related') === 'true') {
      const limit = Math.min(20, Math.max(1, parseInt(searchParams.get('related_limit') || '10', 10)));
      
      // Find movies in the same genre
      const firstGenre = formattedMovie.genres[0] || '';
      const relatedMovies = await db.movie.findMany({
        where: {
          id: { not: movie.id },
          genres: { contains: firstGenre }
        },
        take: limit
      });

      response.related = relatedMovies.map((m) => ({
        ...m,
        genres: m.genres ? m.genres.split(',') : [],
        actors: m.actors ? m.actors.split(',') : []
      }));
    }

    return NextResponse.json(response);
  } catch (error: any) {
    console.error('Error fetching movie details:', error);
    return NextResponse.json(
      { success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message },
      { status: 500 }
    );
  }
}