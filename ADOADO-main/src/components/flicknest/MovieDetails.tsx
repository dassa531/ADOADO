'use client';
import { useState, useEffect } from 'react';
import { Star, Play, Download, Heart, Bookmark, Share2, ArrowLeft, Clock, Globe, Calendar, Users, Send, MessageSquare, Film, Tv, ChevronRight, CheckCircle2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/lib/store';
import { MovieCarousel } from './MovieCarousel';
import type { Episode, Season } from '@/lib/store';

// Mock comments removed as per request

export function MovieDetails() {
  const {
    selectedMovie, setCurrentView, toggleFavorite, toggleWatchlist,
    favorites, watchlist, selectedSeason, setSelectedSeason,
    setSelectedEpisode, watchedEpisodes, markEpisodeWatched, selectMovie,
    movies,
    user,
  } = useAppStore();

  const [comments, setComments] = useState<any[]>([]);
  const [newCommentText, setNewCommentText] = useState('');
  const [newRating, setNewRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [showAllReviews, setShowAllReviews] = useState(false);

  // Load comments from DB on mount or movie change
  useEffect(() => {
    if (!selectedMovie) return;
    setComments([]); 
    fetch(`/api/user/comments?movieId=${encodeURIComponent(selectedMovie.id)}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data.length > 0) {
          const dbComments = json.data.map((c: any) => ({
            id: c.id,
            name: c.userName,
            userEmail: c.userEmail,
            avatar: c.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(c.userEmail)}`,
            time: new Date(c.createdAt).toLocaleString(),
            text: c.text,
            rating: c.rating,
          }));
          // Sort so that the current user's comments are always at the top
          dbComments.sort((a: any, b: any) => {
             if (a.userEmail === user?.email) return -1;
             if (b.userEmail === user?.email) return 1;
             return 0;
          });
          setComments(dbComments);
        }
      })
      .catch(() => {});
  }, [selectedMovie, user?.email]);

  if (!selectedMovie) return null;

  const isFavorite = favorites.includes(selectedMovie.id);
  const isWatchlisted = watchlist.includes(selectedMovie.id);
  const isSeries = selectedMovie.category === 'Series' && !!selectedMovie.seasons?.length;
  // Related: share at least one genre, sorted by overlap count
  const relatedMovies = movies
    .filter((m) => m.id !== selectedMovie.id && m.genres.some((g) => selectedMovie.genres.includes(g)))
    .sort((a, b) => {
      const overlapA = a.genres.filter((g) => selectedMovie.genres.includes(g)).length;
      const overlapB = b.genres.filter((g) => selectedMovie.genres.includes(g)).length;
      return overlapB - overlapA;
    });
  const recommendedMovies = movies
    .filter((m) => m.id !== selectedMovie.id && !relatedMovies.find((r) => r.id === m.id))
    .slice(0, 10);

  const currentSeasonData: Season | undefined = isSeries
    ? selectedMovie.seasons?.find((s) => s.seasonNumber === selectedSeason)
    : undefined;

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

  const handleWatchNow = () => {
    if (isSeries) {
      handlePlayFirstEpisode();
    } else {
      // For movies: go to player view by setting currentView to 'player'
      setCurrentView('player');
    }
  };

  const handlePlayFirstEpisode = () => {
    if (!isSeries || !currentSeasonData) return;
    const firstReleased = currentSeasonData.episodes.find((ep) => ep.released);
    if (firstReleased) {
      setSelectedEpisode(firstReleased);
      markEpisodeWatched(firstReleased.id);
    }
  };

  const handlePlayEpisode = (ep: Episode) => {
    if (!ep.released) return;
    setSelectedEpisode(ep);
    markEpisodeWatched(ep.id);
  };

  const infoCards = isSeries
    ? [
        { icon: Film, label: 'Director', value: selectedMovie.director },
        { icon: Globe, label: 'Country', value: selectedMovie.country },
        { icon: Calendar, label: 'Year', value: String(selectedMovie.year) },
        { icon: Tv, label: 'Episodes', value: `${selectedMovie.totalEpisodes} Ep · ${selectedMovie.totalSeasons} Season${(selectedMovie.totalSeasons ?? 0) > 1 ? 's' : ''}` },
      ]
    : [
        { icon: Film, label: 'Director', value: selectedMovie.director },
        { icon: Globe, label: 'Country', value: selectedMovie.country },
        { icon: Calendar, label: 'Year', value: String(selectedMovie.year) },
        { icon: Clock, label: 'Runtime', value: selectedMovie.runtime },
      ];

  return (
    <div className="h-full overflow-y-auto animate-view-enter">
      {/* ======================== HERO SECTION ======================== */}
      <div className="relative w-full overflow-hidden min-h-[480px] sm:min-h-[520px] md:min-h-[70vh] flex flex-col justify-end">
        {/* Backdrop Image */}
        <div className="absolute inset-0 w-full h-full">
          <img
            src={selectedMovie.backdrop}
            alt={selectedMovie.title}
            className="h-full w-full object-cover object-center"
            loading="lazy"
          />
        </div>

        {/* Gradient Overlays */}
        <div className="gradient-hero absolute inset-0 z-10" />
        <div className="gradient-horizontal absolute inset-0 z-10" />

        {/* Back Button */}
        <div className="absolute left-3 top-16 z-30 sm:left-4 sm:top-20 md:left-8 md:top-24">
          <Button
            onClick={() => setCurrentView('home')}
            className="glass group flex h-9 w-9 items-center justify-center rounded-full p-0 text-white hover:bg-white/10 sm:h-10 sm:w-10"
          >
            <ArrowLeft className="size-4 sm:size-5 transition-transform group-hover:-translate-x-0.5" />
          </Button>
        </div>

        {/* Hero Content */}
        <div className="relative z-20 px-4 pb-6 pt-24 sm:px-6 sm:pb-10 sm:pt-28 md:px-8 md:pb-14 w-full">
          <div className="mx-auto w-full max-w-7xl">
            <div className="flex flex-col gap-4 sm:gap-5 md:flex-row md:items-end md:gap-8">

              {/* Poster */}
              <img
                src={selectedMovie.poster}
                alt={selectedMovie.title}
                className="hidden sm:block w-40 self-end rounded-xl border-2 border-white/10 shadow-2xl md:w-64 animate-fade-in-scale"
                style={{ animationDelay: '0.15s' }}
                loading="lazy"
              />

              {/* Text Content */}
              <div className="flex flex-1 flex-col gap-2.5 sm:gap-3">

                {/* Category Badge for Series */}
                {isSeries && (
                  <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
                    <Badge className="border-[#A855F7]/40 bg-[#A855F7]/15 px-2.5 py-1 text-[10px] font-bold text-[#A855F7] sm:text-xs">
                      <Tv className="mr-1 size-3" />
                      TV SERIES · {selectedMovie.totalSeasons} Season{(selectedMovie.totalSeasons ?? 0) > 1 ? 's' : ''}
                    </Badge>
                  </div>
                )}

                {/* Title */}
                <h1 className="text-xl font-bold leading-tight text-white sm:text-2xl md:text-5xl lg:text-6xl animate-fade-in-up" style={{ animationDelay: '0.25s' }}>
                  {selectedMovie.title}
                </h1>

                {/* Rating Row */}
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
                  <span className="flex items-center gap-1 font-semibold text-[#FFA500]">
                    <Star className="size-3.5 fill-[#FFA500] text-[#FFA500]" />
                    {(selectedMovie.rating ?? 0).toFixed(1)}
                  </span>
                  <Badge className="border-yellow-500/30 bg-yellow-500/10 px-1.5 py-0 text-[10px] font-bold text-yellow-400 sm:px-2 sm:py-0.5 sm:text-xs">
                    IMDb {(selectedMovie.imdbRating ?? 0).toFixed(1)}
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
                  {(selectedMovie.genres ?? []).map((genre) => (
                    <Badge
                      key={genre}
                      className="glass cursor-pointer text-[10px] text-gray-200 sm:text-xs transition-colors hover:bg-white/10"
                    >
                      {genre}
                    </Badge>
                  ))}
                </div>

                {/* Description */}
                <p className="max-w-2xl text-xs leading-relaxed text-gray-300 line-clamp-3 sm:text-sm sm:line-clamp-4 md:text-base animate-fade-in" style={{ animationDelay: '0.4s' }}>
                  {selectedMovie.description}
                </p>

                {/* ===== ACTION BUTTONS ===== */}
                <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5 animate-fade-in-up" style={{ animationDelay: '0.45s' }}>

                  {/* Main Buttons Row */}
                  <div className="flex flex-wrap gap-2 sm:gap-3 w-full">
                    <Button
                      onClick={handleWatchNow}
                      className="h-10 flex-1 rounded-xl bg-gradient-to-r from-[#A855F7] to-[#C084FC] px-4 text-sm font-semibold text-white shadow-lg shadow-purple-500/25 transition-all duration-300 hover:shadow-purple-500/40 hover:brightness-110 sm:h-11 sm:flex-none sm:rounded-full sm:px-6 sm:hover:scale-[1.03]"
                    >
                      <Play className="size-4 fill-white" />
                      {isSeries ? (currentSeasonData ? `S${selectedSeason}E1` : 'Play') : 'Watch Now'}
                    </Button>

                    {selectedMovie.telegramLink && selectedMovie.telegramLink !== '#' && (
                      <a
                        href={selectedMovie.telegramLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-10 flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white shadow-lg transition-all duration-300 hover:brightness-110 sm:h-11 sm:flex-none sm:rounded-full sm:px-6 sm:hover:scale-[1.03]"
                        style={{ background: 'linear-gradient(135deg, #0088cc 0%, #00a8e8 100%)' }}
                      >
                        <Send className="size-4" />
                        Telegram
                      </a>
                    )}

                    {selectedMovie.downloadLink && (
                      <a
                        href={selectedMovie.downloadLink !== '#' ? selectedMovie.downloadLink : (selectedMovie.telegramLink !== '#' ? selectedMovie.telegramLink : '#')}
                        target="_blank"
                        download
                        rel="noopener noreferrer"
                        className="h-10 flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 px-4 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:brightness-110 sm:h-11 sm:flex-none sm:rounded-full sm:px-6 sm:hover:scale-[1.03]"
                        style={{ background: 'linear-gradient(135deg, rgba(168,85,247,0.35) 0%, rgba(255,20,147,0.35) 100%)' }}
                      >
                        <Download className="size-4" />
                        Download
                      </a>
                    )}

                    {selectedMovie.trailerLink && selectedMovie.trailerLink !== '#' && (
                      <a
                        href={selectedMovie.trailerLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-10 flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-4 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/12 sm:h-11 sm:flex-none sm:rounded-full sm:px-5 sm:hover:scale-[1.03]"
                      >
                        Trailer
                      </a>
                    )}
                  </div>

                  {/* Row 3: Share + Favorite + Watchlist */}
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

        {/* ======================== SEASONS & EPISODES (Series Only) ======================== */}
        {isSeries && selectedMovie.seasons && (
          <SeriesEpisodePicker
            seasons={selectedMovie.seasons}
            selectedSeason={selectedSeason}
            onSelectSeason={setSelectedSeason}
            onPlayEpisode={handlePlayEpisode}
            watchedEpisodes={watchedEpisodes}
          />
        )}

        {/* ======================== CAST SECTION ======================== */}
        <div className="animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          <div className="mb-4 flex items-center gap-2 sm:mb-5">
            <Users className="size-4 text-[#A855F7] sm:size-5" />
            <h2 className="text-lg font-bold text-white sm:text-xl md:text-2xl">Cast</h2>
          </div>

          <div className="hide-scrollbar flex gap-2.5 overflow-x-auto pb-2 sm:gap-3">
            {(selectedMovie.actors ?? []).map((actor) => (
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
            <MovieCarousel title="Related Movies" movies={relatedMovies} />
          </div>
        )}

        {/* ======================== REVIEWS & COMMENTS SECTION ======================== */}
        <div className="animate-fade-in-up" style={{ animationDelay: '0.4s' }}>
          <div className="mb-4 flex items-center gap-2 sm:mb-5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFA500]/15 sm:h-8 sm:w-8">
              <MessageSquare className="size-3.5 text-[#FFA500] sm:size-4" />
            </div>
            <h2 className="text-lg font-bold text-white sm:text-xl md:text-2xl">Reviews</h2>
            <Badge className="ml-1 border-white/10 bg-white/5 text-[10px] text-gray-400 sm:text-xs">
              {comments.length}
            </Badge>
          </div>

          <div className="space-y-3 sm:space-y-4">
            {comments.slice(0, 3).map((comment, index) => (
              <div
                key={index}
                className={`glass rounded-xl p-3 sm:p-4 transition-colors hover:bg-white/[0.07] ${
                  comment.userEmail === user?.email ? 'border border-[#A855F7]/40 bg-[#A855F7]/5' : ''
                }`}
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 sm:gap-3">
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
                  {/* Star Rating Display */}
                  {(comment as any).rating && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`size-3 sm:size-3.5 ${
                            i < (comment as any).rating
                              ? 'text-[#FFA500] fill-[#FFA500]'
                              : 'text-white/20 fill-transparent'
                          }`}
                        />
                      ))}
                      <span className="ml-1 text-[10px] font-bold text-[#FFA500]">{(comment as any).rating}/8</span>
                    </div>
                  )}
                </div>
                <p className="pl-9 text-xs leading-relaxed text-gray-300 sm:pl-11 sm:text-sm">{comment.text}</p>
              </div>
            ))}
          </div>

          {/* See All Button */}
          {comments.length > 3 && (
            <div className="mt-4 flex justify-center">
              <Button
                variant="outline"
                className="rounded-full border-white/10 bg-white/5 px-6 text-xs text-white hover:bg-white/10"
                onClick={() => setShowAllReviews(true)}
              >
                See All Reviews ({comments.length})
              </Button>
            </div>
          )}

          {/* Add Review Input */}
          {user ? (
            <div className="glass mt-4 rounded-2xl p-4 sm:p-5 space-y-3">
              {/* Rating Stars Picker */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-white/50 shrink-0">Your Rating:</span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setNewRating(i + 1)}
                      onMouseEnter={() => setHoverRating(i + 1)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="transition-transform hover:scale-110"
                    >
                      <Star
                        className={`size-5 transition-colors ${
                          i < (hoverRating || newRating)
                            ? 'text-[#FFA500] fill-[#FFA500]'
                            : 'text-white/20 fill-transparent'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                {newRating > 0 && (
                  <span className="text-xs font-bold text-[#FFA500]">{newRating}/8</span>
                )}
              </div>

              {/* Comment Input Row */}
              <div className="flex items-center gap-2.5 sm:gap-3">
                <img
                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.email || 'You')}`}
                  alt="You"
                  className="h-7 w-7 shrink-0 rounded-full border border-white/10 sm:h-8 sm:w-8"
                  loading="lazy"
                />
                <input
                  type="text"
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newCommentText.trim()) {
                      const btn = document.getElementById('post-review-btn') as HTMLButtonElement;
                      btn?.click();
                    }
                  }}
                  placeholder="Write your review..."
                  className="flex-1 bg-transparent text-xs text-white placeholder:text-gray-500 outline-none sm:text-sm"
                />
                <Button
                  id="post-review-btn"
                  size="sm"
                  onClick={async () => {
                    if (!newCommentText.trim()) return;
                    const text = newCommentText.trim();
                    const rating = newRating > 0 ? newRating : null;
                    const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.email)}`;
                    const optimisticComment = {
                      id: Date.now(),
                      name: user.email.split('@')[0],
                      userEmail: user.email,
                      avatar: avatarUrl,
                      time: 'Just now',
                      text,
                      rating,
                    };
                    // Put current user comment at the top
                    setComments((prev) => [optimisticComment, ...prev]);
                    setNewCommentText('');
                    setNewRating(0);
                    // Save to DB
                    await fetch('/api/user/comments', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        movieId: selectedMovie.id,
                        userEmail: user.email,
                        userName: user.email.split('@')[0],
                        avatar: avatarUrl,
                        text,
                        rating,
                      }),
                    });
                  }}
                  className="shrink-0 rounded-full bg-gradient-to-r from-[#A855F7] to-[#FF1493] px-3 text-[10px] font-semibold text-white sm:px-4 sm:text-xs"
                >
                  Post
                </Button>
              </div>
            </div>
          ) : (
            <div className="glass mt-3 flex flex-col items-center gap-2 rounded-xl p-4 sm:mt-4 text-center">
              <p className="text-xs text-white/50 sm:text-sm">Please log in to share your review and rating.</p>
              <Button
                size="sm"
                onClick={() => setCurrentView('profile')}
                className="mt-1 rounded-full bg-gradient-to-r from-[#A855F7] to-[#FF1493] px-4 font-semibold text-white"
              >
                Log In / Sign Up
              </Button>
            </div>
          )}
        </div>

        {/* All Reviews Full-Screen Overlay Modal */}
        {showAllReviews && (
          <div className="fixed inset-0 z-[99999] flex flex-col bg-[#050505]/95 backdrop-blur-xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-white/10 p-4">
              <h2 className="text-xl font-bold text-white">All Reviews</h2>
              <button
                onClick={() => setShowAllReviews(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:px-8 space-y-4">
              {comments.map((comment, index) => (
                <div
                  key={index}
                  className={`glass rounded-xl p-4 transition-colors ${
                    comment.userEmail === user?.email ? 'border border-[#A855F7]/40 bg-[#A855F7]/5' : ''
                  }`}
                >
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <img
                        src={comment.avatar}
                        alt={comment.name}
                        className="h-10 w-10 rounded-full border border-white/10"
                        loading="lazy"
                      />
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-white">{comment.name}</span>
                        <span className="text-xs text-muted-foreground">{comment.time}</span>
                      </div>
                    </div>
                    {(comment as any).rating && (
                      <div className="flex items-center gap-1 shrink-0">
                        {Array.from({ length: 8 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`size-4 ${
                              i < (comment as any).rating
                                ? 'text-[#FFA500] fill-[#FFA500]'
                                : 'text-white/20 fill-transparent'
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-xs font-bold text-[#FFA500]">{(comment as any).rating}/8</span>
                      </div>
                    )}
                  </div>
                  <p className="pl-13 text-sm leading-relaxed text-gray-300">{comment.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ======================== RECOMMENDED MOVIES ======================== */}
        {recommendedMovies.length > 0 && (
          <div className="animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
            <MovieCarousel title="Recommended For You" movies={recommendedMovies} />
          </div>
        )}

        {/* Bottom Spacing */}
        <div className="h-6 sm:h-8" />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════════
   SERIES EPISODE PICKER COMPONENT
   ═══════════════════════════════════════════════════════════════════════════════ */
function SeriesEpisodePicker({
  seasons,
  selectedSeason,
  onSelectSeason,
  onPlayEpisode,
  watchedEpisodes,
}: {
  seasons: Season[];
  selectedSeason: number;
  onSelectSeason: (s: number) => void;
  onPlayEpisode: (ep: Episode) => void;
  watchedEpisodes: string[];
}) {
  const currentSeason = seasons.find((s) => s.seasonNumber === selectedSeason);
  if (!currentSeason) return null;

  const releasedCount = currentSeason.episodes.filter((ep) => ep.released).length;

  return (
    <div className="animate-fade-in-up">
      {/* Section Header */}
      <div className="mb-4 flex items-center gap-2 sm:mb-5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#A855F7]/15 sm:h-8 sm:w-8">
          <Tv className="size-3.5 text-[#A855F7] sm:size-4" />
        </div>
        <h2 className="text-lg font-bold text-white sm:text-xl md:text-2xl">Episodes</h2>
        <Badge className="ml-1 border-white/10 bg-white/5 text-[10px] text-gray-400 sm:text-xs">
          {releasedCount} of {currentSeason.episodes.length} available
        </Badge>
      </div>

      {/* Season Tabs */}
      {seasons.length > 1 && (
        <div className="hide-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1 sm:mb-5 sm:gap-3">
          {seasons.map((season) => {
            const isActive = season.seasonNumber === selectedSeason;
            const seasonReleasedCount = season.episodes.filter((ep) => ep.released).length;
            return (
              <button
                key={season.seasonNumber}
                onClick={() => onSelectSeason(season.seasonNumber)}
                className={`
                  group relative shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-300 sm:px-5 sm:py-3
                  ${isActive
                    ? 'bg-gradient-to-r from-[#A855F7] to-[#C084FC] text-white shadow-lg shadow-purple-500/25'
                    : 'glass text-gray-300 hover:bg-white/[0.07] hover:text-white'
                  }
                `}
              >
                <span>Season {season.seasonNumber}</span>
                <span className={`ml-2 text-[10px] ${isActive ? 'text-white/70' : 'text-gray-500'}`}>
                  {seasonReleasedCount}/{season.episodes.length}
                </span>
                {isActive && (
                  <div className="absolute bottom-0 left-1/2 h-0.5 w-8 -translate-x-1/2 rounded-full bg-white/50" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Season Title */}
      <p className="mb-3 text-sm font-medium text-gray-400 sm:mb-4 sm:text-base">
        {currentSeason.title}
      </p>

      {/* Episode List */}
      <div className="space-y-2.5 sm:space-y-3">
        {currentSeason.episodes.map((episode) => {
          const isWatched = watchedEpisodes.includes(episode.id);
          const isLocked = !episode.released;

          return (
            <div
              key={episode.id}
              className={`
                glass group relative flex items-stretch gap-3 rounded-xl p-3 transition-all duration-300 sm:gap-4 sm:p-4
                ${isLocked
                  ? 'opacity-50 cursor-not-allowed'
                  : 'cursor-pointer hover:bg-white/[0.07] hover:border-[#A855F7]/20'
                }
                ${isWatched ? 'border-l-2 border-l-[#A855F7]/40' : ''}
              `}
              onClick={() => !isLocked && onPlayEpisode(episode)}
            >
              {/* Episode Thumbnail */}
              <div className="relative h-20 w-36 shrink-0 overflow-hidden rounded-lg sm:h-24 sm:w-44">
                <img
                  src={episode.thumbnail}
                  alt={episode.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
                {/* Play Overlay */}
                {!isLocked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#A855F7]/90 shadow-lg shadow-purple-500/30">
                      <Play className="size-4 text-white ml-0.5" fill="white" />
                    </div>
                  </div>
                )}
                {/* Lock Overlay */}
                {isLocked && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                    <Lock className="size-5 text-white/60" />
                  </div>
                )}
                {/* Watched Badge */}
                {isWatched && (
                  <div className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#A855F7] shadow-md">
                    <CheckCircle2 className="size-3.5 text-white" fill="white" />
                  </div>
                )}
              </div>

              {/* Episode Info */}
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 sm:gap-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-gray-500 sm:text-xs">
                    E{String(episode.episodeNumber).padStart(2, '0')}
                  </span>
                  <h3 className={`truncate text-sm font-semibold sm:text-base ${isLocked ? 'text-gray-500' : 'text-white'}`}>
                    {episode.title}
                  </h3>
                </div>
                <p className={`line-clamp-2 text-[11px] leading-relaxed sm:text-xs ${isLocked ? 'text-gray-600' : 'text-gray-400'}`}>
                  {episode.description}
                </p>
                <div className="flex items-center gap-3 text-[10px] text-gray-500 sm:text-xs">
                  <span className="flex items-center gap-1">
                    <Clock className="size-3" />
                    {episode.duration}
                  </span>
                  {isWatched && (
                    <span className="flex items-center gap-1 text-[#A855F7]">
                      <CheckCircle2 className="size-3" />
                      Watched
                    </span>
                  )}
                  {isLocked && (
                    <span className="text-gray-600">Coming Soon</span>
                  )}
                </div>
              </div>

              {/* Right Arrow (released only) */}
              {!isLocked && (
                <div className="flex shrink-0 items-center">
                  <ChevronRight className="size-4 text-gray-600 transition-all duration-300 group-hover:text-[#A855F7] group-hover:translate-x-0.5" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}