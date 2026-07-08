'use client';
import { motion } from 'framer-motion';
import { Download, Star, Heart, Bookmark, Share2, ArrowLeft, Clock, Globe, Film, Calendar, Users, ChevronRight, Send, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/lib/store';
import { movies } from '@/lib/mock-data';
import { MovieCarousel } from './MovieCarousel';
import { getRelatedMovies, getMovieById } from '@/lib/mock-data';

const sectionVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.12, duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] },
  }),
};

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
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="h-full overflow-y-auto"
    >
      {/* ======================== HERO SECTION ======================== */}
      <div className="relative min-h-[70vh] w-full">
        {/* Backdrop Image */}
        <div className="absolute inset-0">
          <img
            src={selectedMovie.backdrop}
            alt={selectedMovie.title}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Gradient Overlays */}
        <div className="gradient-hero absolute inset-0 z-10" />
        <div className="gradient-horizontal absolute inset-0 z-10" />

        {/* Back Button */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="absolute left-4 top-4 z-30 md:left-8 md:top-6"
        >
          <Button
            onClick={() => setCurrentView('home')}
            className="glass group flex h-10 w-10 items-center justify-center rounded-full p-0 text-white hover:bg-white/10"
          >
            <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-0.5" />
          </Button>
        </motion.div>

        {/* Hero Content */}
        <div className="absolute inset-0 z-20 flex items-end px-4 pb-10 md:px-8 md:pb-14">
          <div className="mx-auto w-full max-w-7xl">
            {/* Mobile: poster above text */}
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:gap-8">
              {/* Poster */}
              <motion.img
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.15, duration: 0.5, ease: 'easeOut' }}
                src={selectedMovie.poster}
                alt={selectedMovie.title}
                className="w-48 self-start rounded-xl border-2 border-white/10 shadow-2xl md:w-64"
              />

              {/* Text Content */}
              <div className="flex flex-1 flex-col gap-4">
                {/* Title */}
                <motion.h1
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25, duration: 0.5 }}
                  className="text-3xl font-bold text-white text-glow-purple md:text-5xl lg:text-6xl"
                >
                  {selectedMovie.title}
                </motion.h1>

                {/* Rating Row */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                  className="flex flex-wrap items-center gap-3 text-sm"
                >
                  {/* Star + Rating */}
                  <span className="flex items-center gap-1 font-semibold text-[#FF9E45]">
                    <Star className="size-4 fill-[#FF9E45] text-[#FF9E45]" />
                    {selectedMovie.rating.toFixed(1)}
                  </span>

                  {/* IMDb Badge */}
                  <Badge className="border-yellow-500/30 bg-yellow-500/10 text-xs font-bold text-yellow-400">
                    IMDb {selectedMovie.imdbRating.toFixed(1)}
                  </Badge>

                  {/* Year */}
                  <span className="flex items-center gap-1 text-gray-400">
                    <Calendar className="size-3.5" />
                    {selectedMovie.year}
                  </span>

                  {/* Runtime */}
                  <span className="flex items-center gap-1 text-gray-400">
                    <Clock className="size-3.5" />
                    {selectedMovie.runtime}
                  </span>

                  {/* Quality */}
                  <Badge className="border-[#00D4FF]/30 bg-[#00D4FF]/10 text-xs font-bold text-[#00D4FF]">
                    {selectedMovie.quality}
                  </Badge>
                </motion.div>

                {/* Genre Badges */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.35, duration: 0.5 }}
                  className="flex flex-wrap gap-2"
                >
                  {selectedMovie.genres.map((genre) => (
                    <Badge
                      key={genre}
                      className="glass cursor-pointer text-xs text-gray-200 transition-colors hover:bg-white/10"
                    >
                      {genre}
                    </Badge>
                  ))}
                </motion.div>

                {/* Description */}
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.5 }}
                  className="max-w-2xl text-sm leading-relaxed text-gray-300 line-clamp-4 md:text-base"
                >
                  {selectedMovie.description}
                </motion.p>

                {/* Action Buttons */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.45, duration: 0.5 }}
                  className="flex flex-wrap items-center gap-3 pt-1"
                >
                  {/* Download Button */}
                  <Button
                    onClick={() => {}}
                    className="h-11 rounded-full bg-gradient-to-r from-[#9D4EDD] to-[#00D4FF] px-6 font-semibold text-white shadow-lg shadow-purple-500/25 transition-all duration-300 hover:shadow-purple-500/40 hover:brightness-110 hover:scale-[1.03]"
                  >
                    <Download className="size-4" />
                    Download
                  </Button>

                  {/* Telegram Download */}
                  <Button
                    onClick={() => {}}
                    className="h-11 rounded-full px-6 font-semibold text-white shadow-lg transition-all duration-300 hover:brightness-110 hover:scale-[1.03]"
                    style={{ background: 'linear-gradient(135deg, #0088cc 0%, #00a8e8 100%)' }}
                  >
                    <Send className="size-4" />
                    Telegram
                  </Button>

                  {/* Trailer */}
                  <Button
                    className="glass h-11 rounded-full px-5 text-white transition-colors hover:bg-white/10"
                  >
                    Trailer
                  </Button>

                  {/* Share */}
                  <Button
                    onClick={handleShare}
                    className="glass flex h-11 w-11 items-center justify-center rounded-full p-0 text-white transition-colors hover:bg-white/10"
                  >
                    <Share2 className="size-4" />
                  </Button>

                  {/* Favorite */}
                  <Button
                    onClick={() => toggleFavorite(selectedMovie.id)}
                    className="flex h-11 w-11 items-center justify-center rounded-full p-0 transition-all hover:scale-110"
                  >
                    <Heart
                      className={`size-5 transition-colors ${
                        isFavorite
                          ? 'fill-red-500 text-red-500'
                          : 'text-white/70 hover:text-red-400'
                      }`}
                    />
                  </Button>

                  {/* Watchlist */}
                  <Button
                    onClick={() => toggleWatchlist(selectedMovie.id)}
                    className="flex h-11 w-11 items-center justify-center rounded-full p-0 transition-all hover:scale-110"
                  >
                    <Bookmark
                      className={`size-5 transition-colors ${
                        isWatchlisted
                          ? 'fill-[#00D4FF] text-[#00D4FF]'
                          : 'text-white/70 hover:text-[#00D4FF]'
                      }`}
                    />
                  </Button>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ======================== CONTENT WRAPPER ======================== */}
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 md:px-8 md:py-16">

        {/* ======================== MOVIE INFO GRID ======================== */}
        <motion.div
          custom={0}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={sectionVariants}
          className="grid grid-cols-2 gap-4 lg:grid-cols-4"
        >
          {infoCards.map(({ icon: Icon, label, value }) => (
            <div
              key={label}
              className="glass group flex items-center gap-3 rounded-xl p-4 transition-colors hover:bg-white/[0.07]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#9D4EDD]/15 text-[#9D4EDD] transition-colors group-hover:bg-[#9D4EDD]/25">
                <Icon className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="truncate text-sm font-semibold text-white">{value}</p>
              </div>
            </div>
          ))}
        </motion.div>

        {/* ======================== CAST SECTION ======================== */}
        <motion.div
          custom={1}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={sectionVariants}
        >
          <div className="mb-5 flex items-center gap-2">
            <Users className="size-5 text-[#9D4EDD]" />
            <h2 className="text-xl font-bold text-white md:text-2xl">Cast</h2>
          </div>

          <div className="hide-scrollbar flex gap-3 overflow-x-auto pb-2">
            {selectedMovie.actors.map((actor, i) => (
              <div
                key={actor}
                className="glass flex shrink-0 items-center gap-3 rounded-full pl-1 pr-5 py-1 transition-colors hover:bg-white/[0.07]"
              >
                <img
                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(actor)}`}
                  alt={actor}
                  className="h-9 w-9 rounded-full border-2 border-[#9D4EDD]/30"
                />
                <span className="whitespace-nowrap text-sm font-medium text-gray-200">
                  {actor}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* ======================== RELATED MOVIES ======================== */}
        {relatedMovies.length > 0 && (
          <motion.div
            custom={2}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            variants={sectionVariants}
          >
            <div className="mb-5 flex items-center gap-2">
              <Film className="size-5 text-[#00D4FF]" />
              <h2 className="text-xl font-bold text-white md:text-2xl">Related Movies</h2>
              <ChevronRight className="size-4 text-gray-500" />
            </div>
            <MovieCarousel movies={relatedMovies} />
          </motion.div>
        )}

        {/* ======================== COMMENTS SECTION ======================== */}
        <motion.div
          custom={3}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          variants={sectionVariants}
        >
          <div className="mb-5 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FF9E45]/15">
              <MessageSquare className="size-4 text-[#FF9E45]" />
            </div>
            <h2 className="text-xl font-bold text-white md:text-2xl">Comments</h2>
            <Badge className="ml-1 border-white/10 bg-white/5 text-xs text-gray-400">
              {mockComments.length}
            </Badge>
          </div>

          <div className="space-y-4">
            {mockComments.map((comment) => (
              <div
                key={comment.id}
                className="glass rounded-xl p-4 transition-colors hover:bg-white/[0.07]"
              >
                <div className="mb-2 flex items-center gap-3">
                  <img
                    src={comment.avatar}
                    alt={comment.name}
                    className="h-8 w-8 rounded-full border border-white/10"
                  />
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-white">{comment.name}</span>
                    <span className="text-xs text-muted-foreground">{comment.time}</span>
                  </div>
                </div>
                <p className="pl-11 text-sm leading-relaxed text-gray-300">{comment.text}</p>
              </div>
            ))}
          </div>

          {/* Add Comment Input */}
          <div className="glass mt-4 flex items-center gap-3 rounded-xl p-3">
            <img
              src="https://api.dicebear.com/7.x/avataaars/svg?seed=You"
              alt="You"
              className="h-8 w-8 shrink-0 rounded-full border border-white/10"
            />
            <input
              type="text"
              placeholder="Add a comment..."
              className="flex-1 bg-transparent text-sm text-white placeholder:text-gray-500 outline-none"
            />
            <Button
              size="sm"
              className="shrink-0 rounded-full bg-gradient-to-r from-[#9D4EDD] to-[#00D4FF] px-4 text-xs font-semibold text-white"
            >
              Post
            </Button>
          </div>
        </motion.div>

        {/* ======================== RECOMMENDED MOVIES ======================== */}
        {recommendedMovies.length > 0 && (
          <motion.div
            custom={4}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            variants={sectionVariants}
          >
            <div className="mb-5 flex items-center gap-2">
              <Star className="size-5 text-[#FF9E45]" />
              <h2 className="text-xl font-bold text-white md:text-2xl">Recommended For You</h2>
              <ChevronRight className="size-4 text-gray-500" />
            </div>
            <MovieCarousel movies={recommendedMovies} />
          </motion.div>
        )}

        {/* Bottom Spacing */}
        <div className="h-8" />
      </div>
    </motion.div>
  );
}