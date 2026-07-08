'use client';
import { Star, Play, Download, Heart, Bookmark, Share2, ArrowLeft, Clock, Globe, Film, Calendar, Users, ChevronRight, Send, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/lib/store';
import { movies } from '@/lib/mock-data';
import { MovieCarousel } from './MovieCarousel';
import { getRelatedMovies } from '@/lib/mock-data';

const mockComments = [
  {
    id: 1,
    name: 'Alex Rivera',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
    time: '2 hours ago',
    text: 'Absolutely incredible visuals and a storyline that keeps you on the edge of your seat. The director really outdid themselves this time.',
  },
  {
    id: 2,
    name: 'Jordan Chen',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan',
    time: '5 hours ago',
    text: 'The cast delivered phenomenal performances. Every scene felt authentic and emotionally charged. Definitely worth the watch.',
  },
  {
    id: 3,
    name: 'Sam Okafor',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sam',
    time: '1 day ago',
    text: "A masterpiece of modern cinema. The cinematography alone is worth it. I've already watched it three times.",
  },
  {
    id: 4,
    name: 'Mia Larsson',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mia',
    time: '2 days ago',
    text: 'Great pacing and the soundtrack was perfectly curated. The twist at the end completely caught me off guard!',
  },
];

export function MovieDetails() {
  const { selectedMovie, setCurrentView, toggleFavorite, toggleWatchlist, favorites, watchlist } = useAppStore();

  if (!selectedMovie) return null;

  const isFavorite = favorites.includes(selectedMovie.id);
  const isWatchlisted = watchlist.includes(selectedMovie.id);
  const relatedMovies = getRelatedMovies(selectedMovie.id);
  const recommendedMovies = movies
    .filter((m) => m.id !== selectedMovie.id && !relatedMovies.find((r) => r.id === m.id))
    .slice(0, 10);

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: selectedMovie.title,
          text: `Check out ${selectedMovie.title} on FlickNest!`,
          url: window.location.href,
        });
      }
    } catch {
      // fallback: copy to clipboard
    }
  };

  const infoCards = [
    { icon: Film, label: 'Director', value: selectedMovie.director },
    { icon: Globe, label: 'Country', value: selectedMovie.country },
    { icon: Calendar, label: 'Year', value: String(selectedMovie.year) },
    { icon: Clock, label: 'Runtime', value: selectedMovie.runtime },
  ];

  return (
    <div className="h-full overflow-y-auto animate-view-enter">
      {/* ======================== HERO SECTION ======================== */}
      <div className="relative w-full" style={{ minHeight: 'auto' }}>
        {/* Backdrop Image — shorter on mobile */}
        <div className="absolute inset-0 h-[320px] sm:h-[400px] md:min-h-[70vh] md:h-auto">
          <img
            src={selectedMovie.backdrop}
            alt={selectedMovie.title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>

        {/* Gradient Overlays */}
        <div className="gradient-hero absolute inset-0 z-10" />
        <div className="gradient-horizontal absolute inset-0 z-10" />

        {/* Back Button */}
        <div className="absolute left-3 top-3 z-30 sm:left-4 sm:top-4 md:left-8 md:top-6">
          <Button
            onClick={() => setCurrentView('home')}
            className="glass group flex h-9 w-9 items-center justify-center rounded-full p-0 text-white hover:bg-white/10 sm:h-10 sm:w-10"
          >
            <ArrowLeft className="size-4 sm:size-5 transition-transform group-hover:-translate-x-0.5" />
          </Button>
        </div>

        {/* Hero Content */}
        <div className="relative z-20 px-4 pb-6 pt-16 sm:px-6 sm:pb-10 sm:pt-20 md:absolute md:inset-0 md:flex md:items-end md:px-8 md:pb-14">
          <div className="mx-auto w-full max-w-7xl">
            <div className="flex flex-col gap-4 sm:gap-5 md:flex-row md:items-end md:gap-8">

              {/* Poster — compact on mobile */}
              <img
                src={selectedMovie.poster}
                alt={selectedMovie.title}
                className="hidden sm:block w-40 self-start rounded-xl border-2 border-white/10 shadow-2xl md:w-64 animate-fade-in-scale"
                style={{ animationDelay: '0.15s' }}
                loading="lazy"
              />

              {/* Text Content */}
              <div className="flex flex-1 flex-col gap-2.5 sm:gap-3">

                {/* Title — smaller on mobile */}
                <h1 className="text-xl font-bold leading-tight text-white sm:text-2xl md:text-5xl lg:text-6xl animate-fade-in-up" style={{ animationDelay: '0.25s' }}>
                  {selectedMovie.title}
                </h1>

                {/* Rating Row — compact */}
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                  <span className="flex items-center gap-1 font-semibold text-[#FFA500]">
                    <Star className="size-3.5 fill-[#FFA500] text-[#FFA500]" />
                    {selectedMovie.rating.toFixed(1)}
                  </span>
                  <Badge className="border-yellow-500/30 bg-yellow-500/10 px-1.5 py-0 text-[10px] font-bold text-yellow-400 sm:px-2 sm:py-0.5 sm:text-xs">
                    IMDb {selectedMovie.imdbRating.toFixed(1)}
                  </Badge>
                  <span className="flex items-center gap-1 text-gray-400">
                    <Calendar className="size-3" />
                    {selectedMovie.year}
                  </span>
                  <span className="hidden sm:flex items-center gap-1 text-gray-400">
                    <Clock className="size-3.5" />
                    {selectedMovie.runtime}
                  </span>
                  <Badge className="border-[#FF1493]/30 bg-[#FF1493]/10 px-1.5 py-0 text-[10px] font-bold text-[#FF1493] sm:px-2 sm:py-0.5 sm:text-xs">
                    {selectedMovie.quality}
                  </Badge>
                </div>

                {/* Genre Badges */}
                <div className="flex flex-wrap gap-1.5 sm:gap-2 animate-fade-in" style={{ animationDelay: '0.35s' }}>
                  {selectedMovie.genres.map((genre) => (
                    <Badge
                      key={genre}
                      className="glass cursor-pointer text-[10px] text-gray-200 sm:text-xs transition-colors hover:bg-white/10"
                    >
                      {genre}
                    </Badge>
                  ))}
                </div>

                {/* Description — shorter on mobile */}
                <p className="max-w-2xl text-xs leading-relaxed text-gray-300 line-clamp-3 sm:text-sm sm:line-clamp-4 md:text-base animate-fade-in" style={{ animationDelay: '0.4s' }}>
                  {selectedMovie.description}
                </p>

                {/* ===== ACTION BUTTONS ===== */}
                {/* Mobile Layout: 2 primary buttons full-width, 2 secondary icon-only, 3 action circles */}
                <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5 animate-fade-in-up" style={{ animationDelay: '0.45s' }}>

                  {/* Row 1: Watch Now + Telegram (side by side on mobile) */}
                  <div className="flex gap-2 sm:gap-3">
                    <Button
                      onClick={() => {}}
                      className="h-10 flex-1 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#C084FC] px-4 text-sm font-semibold text-white shadow-lg shadow-purple-500/25 transition-all duration-300 hover:shadow-purple-500/40 hover:brightness-110 sm:h-11 sm:flex-none sm:rounded-full sm:px-6 sm:hover:scale-[1.03]"
                    >
                      <Play className="size-4 fill-white" />
                      Watch Now
                    </Button>

                    <Button
                      onClick={() => {}}
                      className="h-10 flex-1 rounded-xl px-4 text-sm font-semibold text-white shadow-lg transition-all duration-300 hover:brightness-110 sm:h-11 sm:flex-none sm:rounded-full sm:px-6 sm:hover:scale-[1.03]"
                      style={{ background: 'linear-gradient(135deg, #0088cc 0%, #00a8e8 100%)' }}
                    >
                      <Send className="size-4" />
                      Telegram
                    </Button>
                  </div>

                  {/* Row 2: Download + Trailer (side by side on mobile) */}
                  <div className="flex gap-2 sm:gap-3">
                    <Button
                      onClick={() => {}}
                      className="h-10 flex-1 rounded-xl border border-white/15 bg-white/[0.06] px-4 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/[0.12] sm:h-11 sm:flex-none sm:rounded-full sm:px-6 sm:hover:scale-[1.03]"
                      style={{ background: 'linear-gradient(135deg, rgba(168,85,247,0.3) 0%, rgba(255,20,147,0.3) 100%)' }}
                    >
                      <Download className="size-4" />
                      Download
                    </Button>

                    <Button
                      className="h-10 flex-1 rounded-xl border border-white/15 bg-white/[0.06] px-4 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/12 sm:h-11 sm:flex-none sm:rounded-full sm:px-5 sm:hover:scale-[1.03]"
                    >
                      Trailer
                    </Button>
                  </div>

                  {/* Row 3: Share + Favorite + Watchlist (icon circles) */}
                  <div className="flex items-center gap-2 sm:gap-3">
                    <Button
                      onClick={handleShare}
                      className="glass flex h-10 w-10 items-center justify-center rounded-full p-0 text-white/70 transition-colors hover:bg-white/10 hover:text-white sm:h-11 sm:w-11"
                    >
                      <Share2 className="size-4" />
                    </Button>
                    <Button
                      onClick={() => toggleFavorite(selectedMovie.id)}
                      className="flex h-10 w-10 items-center justify-center rounded-full p-0 transition-all hover:scale-110 sm:h-11 sm:w-11"
                    >
                      <Heart
                        className={`size-5 transition-colors ${
                          isFavorite
                            ? 'fill-red-500 text-red-500'
                            : 'text-white/70 hover:text-red-400'
                        }`}
                      />
                    </Button>
                    <Button
                      onClick={() => toggleWatchlist(selectedMovie.id)}
                      className="flex h-10 w-10 items-center justify-center rounded-full p-0 transition-all hover:scale-110 sm:h-11 sm:w-11"
                    >
                      <Bookmark
                        className={`size-5 transition-colors ${
                          isWatchlisted
                            ? 'fill-[#FF1493] text-[#FF1493]'
                            : 'text-white/70 hover:text-[#FF1493]'
                        }`}
                      />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ======================== CONTENT WRAPPER ======================== */}
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:space-y-12 sm:px-6 sm:py-12 md:px-8 md:py-16">

        {/* ======================== MOVIE INFO GRID ======================== */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          {infoCards.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="glass group flex items-center gap-2.5 rounded-xl p-3 sm:gap-3 sm:p-4 transition-colors hover:bg-white/[0.07]"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#A855F7]/15 text-[#A855F7] transition-colors group-hover:bg-[#A855F7]/25 sm:h-10 sm:w-10">
                <Icon className="size-4 sm:size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground sm:text-xs">{label}</p>
                <p className="truncate text-xs font-semibold text-white sm:text-sm">{value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ======================== CAST SECTION ======================== */}
        <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          <div className="mb-4 flex items-center gap-2 sm:mb-5">
            <Users className="size-4 text-[#A855F7] sm:size-5" />
            <h2 className="text-lg font-bold text-white sm:text-xl md:text-2xl">Cast</h2>
          </div>

          <div className="hide-scrollbar flex gap-2.5 overflow-x-auto pb-2 sm:gap-3">
            {selectedMovie.actors.map((actor) => (
              <div
                key={actor}
                className="glass flex shrink-0 items-center gap-2.5 rounded-full pl-1 pr-4 py-1 transition-colors hover:bg-white/[0.07] sm:gap-3 sm:pr-5"
              >
                <img
                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(actor)}`}
                  alt={actor}
                  className="h-8 w-8 rounded-full border-2 border-[#A855F7]/30 sm:h-9 sm:w-9"
                  loading="lazy"
                />
                <span className="whitespace-nowrap text-xs font-medium text-gray-200 sm:text-sm">
                  {actor}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ======================== RELATED MOVIES ======================== */}
        {relatedMovies.length > 0 && (
          <div className="animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            <div className="mb-4 flex items-center gap-2 sm:mb-5">
              <Film className="size-4 text-[#FF1493] sm:size-5" />
              <h2 className="text-lg font-bold text-white sm:text-xl md:text-2xl">Related Movies</h2>
              <ChevronRight className="size-4 text-gray-500" />
            </div>
            <MovieCarousel movies={relatedMovies} />
          </div>
        )}

        {/* ======================== COMMENTS SECTION ======================== */}
        <div className="animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
          <div className="mb-4 flex items-center gap-2 sm:mb-5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFA500]/15 sm:h-8 sm:w-8">
              <MessageSquare className="size-3.5 text-[#FFA500] sm:size-4" />
            </div>
            <h2 className="text-lg font-bold text-white sm:text-xl md:text-2xl">Comments</h2>
            <Badge className="ml-1 border-white/10 bg-white/5 text-[10px] text-gray-400 sm:text-xs">
              {mockComments.length}
            </Badge>
          </div>

          <div className="space-y-3 sm:space-y-4">
            {mockComments.map((comment) => (
              <div
                key={comment.id}
                className="glass rounded-xl p-3 sm:p-4 transition-colors hover:bg-white/[0.07]"
              >
                <div className="mb-2 flex items-center gap-2.5 sm:gap-3">
                  <img
                    src={comment.avatar}
                    alt={comment.name}
                    className="h-7 w-7 rounded-full border border-white/10 sm:h-8 sm:w-8"
                    loading="lazy"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-white sm:text-sm">{comment.name}</span>
                    <span className="text-[10px] text-muted-foreground sm:text-xs">{comment.time}</span>
                  </div>
                </div>
                <p className="pl-9 text-xs leading-relaxed text-gray-300 sm:pl-11 sm:text-sm">{comment.text}</p>
              </div>
            ))}
          </div>

          {/* Add Comment Input */}
          <div className="glass mt-3 flex items-center gap-2.5 rounded-xl p-2.5 sm:mt-4 sm:gap-3 sm:p-3">
            <img
              src="https://api.dicebear.com/7.x/avataaars/svg?seed=You"
              alt="You"
              className="h-7 w-7 shrink-0 rounded-full border border-white/10 sm:h-8 sm:w-8"
              loading="lazy"
            />
            <input
              type="text"
              placeholder="Add a comment..."
              className="flex-1 bg-transparent text-xs text-white placeholder:text-gray-500 outline-none sm:text-sm"
            />
            <Button
              size="sm"
              className="shrink-0 rounded-full bg-gradient-to-r from-[#A855F7] to-[#FF1493] px-3 text-[10px] font-semibold text-white sm:px-4 sm:text-xs"
            >
              Post
            </Button>
          </div>
        </div>

        {/* ======================== RECOMMENDED MOVIES ======================== */}
        {recommendedMovies.length > 0 && (
          <div className="animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
            <div className="mb-4 flex items-center gap-2 sm:mb-5">
              <Star className="size-4 text-[#FFA500] sm:size-5" />
              <h2 className="text-lg font-bold text-white sm:text-xl md:text-2xl">Recommended For You</h2>
              <ChevronRight className="size-4 text-gray-500" />
            </div>
            <MovieCarousel movies={recommendedMovies} />
          </div>
        )}

        {/* Bottom Spacing */}
        <div className="h-6 sm:h-8" />
      </div>
    </div>
  );
}