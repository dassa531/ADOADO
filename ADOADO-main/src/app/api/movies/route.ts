import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { movies as mockMovies } from '@/lib/mock-data';

// Helper to seed the database with mock movies on first run
async function ensureSeeded() {
  const count = await db.movie.count();
  if (count === 0) {
    console.log('🌱 Seeding SQLite database with mock movies...');
    for (const m of mockMovies) {
      await db.movie.create({
        data: {
          id: m.id,
          title: m.title,
          description: m.description,
          poster: m.poster,
          backdrop: m.backdrop,
          genres: m.genres.join(','),
          actors: m.actors.join(','),
          director: m.director,
          year: m.year,
          runtime: m.runtime,
          rating: m.rating,
          language: m.language,
          country: m.country,
          watchLink: m.watchLink,
          downloadLink: m.downloadLink,
          telegramLink: m.telegramLink,
          trailerLink: m.trailerLink,
          imdbRating: m.imdbRating,
          quality: m.quality,
          category: m.category,
          views: m.views,
          trending: m.trending || false,
          newRelease: m.newRelease || false,
        }
      });
    }
    console.log('✅ Seeding completed.');
  }
}

export async function GET(request: NextRequest) {
  try {
    await ensureSeeded();

    const { searchParams } = request.nextUrl;

    const q = searchParams.get('q')?.trim() || '';
    const genre = searchParams.get('genre')?.trim() || '';
    const year = searchParams.get('year')?.trim() || '';
    const ratingMin = parseFloat(searchParams.get('rating_min') || '0');
    const sort = searchParams.get('sort') || 'views';
    const order = (searchParams.get('order') || 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const quality = searchParams.get('quality')?.trim() || '';

    // Construct Prisma where filter
    const where: any = {};

    if (q) {
      where.OR = [
        { title: { contains: q } },
        { director: { contains: q } },
        { actors: { contains: q } }
      ];
    }

    if (genre && genre.toLowerCase() !== 'all') {
      where.genres = { contains: genre };
    }

    if (year && year !== 'All') {
      const y = parseInt(year, 10);
      if (!isNaN(y)) {
        where.year = y;
      }
    }

    if (ratingMin > 0) {
      where.rating = { gte: ratingMin };
    }

    if (quality) {
      where.quality = { contains: quality };
    }

    // Determine sort ordering
    const orderBy: any = {};
    const validSorts = ['rating', 'views', 'year', 'title'];
    const sortKey = validSorts.includes(sort) ? sort : 'views';
    orderBy[sortKey] = order;

    // Paginated query
    const total = await db.movie.count({ where });
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    const dbMovies = await db.movie.findMany({
      where,
      orderBy,
      skip: start,
      take: limit
    });

    // Map genres & actors from comma-separated string back to array
    const formattedMovies = dbMovies.map((m) => ({
      ...m,
      genres: m.genres ? m.genres.split(',') : [],
      actors: m.actors ? m.actors.split(',') : []
    }));

    return NextResponse.json({
      success: true,
      data: formattedMovies,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error: any) {
    console.error('Error fetching movies:', error);
    return NextResponse.json(
      { success: false, error: 'INTERNAL_SERVER_ERROR', message: error.message },
      { status: 500 }
    );
  }
}