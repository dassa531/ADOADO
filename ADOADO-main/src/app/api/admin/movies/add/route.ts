import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const apiKey = request.headers.get('x-api-key');
    const adminApiKey = process.env.ADMIN_API_KEY;

    if (!adminApiKey || apiKey !== adminApiKey) {
      return NextResponse.json(
        { success: false, error: 'UNAUTHORIZED', message: 'Invalid API Key' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const {
      title,
      description,
      poster,
      backdrop,
      genres, // Array of strings from frontend/bot
      actors, // Array of strings from frontend/bot
      director,
      year,
      runtime,
      rating,
      language,
      country,
      watchLink,
      downloadLink,
      telegramLink,
      trailerLink,
      imdbRating,
      quality,
      category,
      trending,
      newRelease
    } = body;

    // Validate required fields
    if (!title || !watchLink || !telegramLink) {
      return NextResponse.json(
        { success: false, error: 'BAD_REQUEST', message: 'Title, watchLink, and telegramLink are required.' },
        { status: 400 }
      );
    }

    // Convert arrays of strings to comma-separated lists for SQLite DB storage
    const genresStr = Array.isArray(genres) ? genres.join(',') : (genres || '');
    const actorsStr = Array.isArray(actors) ? actors.join(',') : (actors || '');

    const movie = await db.movie.create({
      data: {
        title,
        description: description || '',
        poster: poster || 'https://picsum.photos/seed/default/400/600',
        backdrop: backdrop || 'https://picsum.photos/seed/default/1920/1080',
        genres: genresStr,
        actors: actorsStr,
        director: director || 'Unknown',
        year: year ? parseInt(year, 10) : new Date().getFullYear(),
        runtime: runtime || 'N/A',
        rating: rating ? parseFloat(rating) : 0,
        language: language || 'English',
        country: country || 'N/A',
        watchLink,
        downloadLink: downloadLink || watchLink,
        telegramLink,
        trailerLink: trailerLink || '#',
        imdbRating: imdbRating ? parseFloat(imdbRating) : (rating ? parseFloat(rating) : 0),
        quality: quality || '1080p',
        category: category || 'Movie',
        trending: Boolean(trending),
        newRelease: Boolean(newRelease)
      }
    });

    return NextResponse.json({
      success: true,
      data: movie
    });
  } catch (error: any) {
    console.error('Error adding movie:', error);
    return NextResponse.json(
      { success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message },
      { status: 500 }
    );
  }
}
