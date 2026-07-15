'use client';

import { useState, useEffect } from 'react';
import {
  ChevronLeft,
  Heart,
  Clock,
  BookmarkPlus,
  Star,
  Play,
  Send,
  Eye,
  Trash2,
  Settings,
  Edit3,
  Film,
  TrendingUp,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/lib/store';
import type { Movie } from '@/lib/store';

type Tab = 'favorites' | 'watchlist' | 'history' | 'stats' | 'reviews';


function formatViews(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return n.toString();
}

/* ── Compact Horizontal Movie Row ── */
function MovieRow({
  movie,
  onRemove,
  showRemove,
}: {
  movie: Movie | undefined;
  onRemove?: () => void;
  showRemove?: boolean;
}) {
  const { selectMovie } = useAppStore();

  if (!movie) return null;

  return (
    <div className="group flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] p-2.5 transition-all duration-200 hover:border-white/[0.12] hover:bg-white/[0.04]">
      <div
        className="relative flex-shrink-0 cursor-pointer overflow-hidden rounded-lg"
        style={{ width: 48, height: 72 }}
        onClick={() => selectMovie(movie)}
      >
        <img
          src={movie.poster}
          alt={movie.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
          draggable={false}
        />
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/40">
          <Play
            size={16}
            className="text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100"
            fill="white"
          />
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <h4
          className="truncate text-sm font-semibold text-white cursor-pointer transition-colors hover:text-[#FF1493]"
          onClick={() => selectMovie(movie)}
        >
          {movie.title}
        </h4>
        <div className="mt-1 flex items-center gap-2 text-[11px] text-white/40">
          <span>{movie.year}</span>
          <span className="h-1 w-1 rounded-full bg-white/20" />
          <span>{movie.runtime}</span>
          <span className="h-1 w-1 rounded-full bg-white/20" />
          <span className="flex items-center gap-0.5 text-amber-400">
            <Star size={9} fill="currentColor" />
            {movie.rating.toFixed(1)}
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5">
          <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold text-white/50">
            {movie.quality}
          </span>
          {movie.genres.slice(0, 2).map((g) => (
            <span
              key={g}
              className="rounded bg-white/[0.04] px-1.5 py-0.5 text-[9px] text-white/35"
            >
              {g}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-shrink-0 items-center gap-1.5">
        <a
          href={movie.telegramLink || '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-8 w-8 items-center justify-center rounded-full text-white/40 transition-all hover:bg-[#0088cc]/20 hover:text-[#0088cc]"
        >
          <Send size={14} />
        </a>
        {showRemove && onRemove && (
          <button
            onClick={onRemove}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/30 transition-all hover:bg-red-500/20 hover:text-red-400"
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>
    </div>
  );
}

/* ── Stats Card ── */
function StatBox({
  icon,
  label,
  value,
  color,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
  sub?: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-4 transition-all duration-300 hover:border-white/[0.12]">
      <div className="flex items-center gap-3">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{ background: `${color}15` }}
        >
          <span style={{ color }}>{icon}</span>
        </div>
        <div>
          <p className="text-xs text-white/40">{label}</p>
          <p className="text-xl font-bold text-white">{value}</p>
        </div>
      </div>
      {sub && (
        <p className="mt-2 text-[10px] text-white/25">{sub}</p>
      )}
    </div>
  );
}

/* ══════════════════════════════════════
   MAIN PROFILE PAGE
   ══════════════════════════════════════ */
import { supabase } from '@/lib/supabase';
import { LogIn, UserPlus, LogOut, Loader2, KeyRound, Mail } from 'lucide-react';

export default function ProfilePage() {
  const {
    favorites,
    watchlist,
    recentlyWatched,
    toggleFavorite,
    toggleWatchlist,
    setCurrentView,
    user,
    setUser,
    movies,
  } = useAppStore();

  // Helper to look up a movie by id from the store
  const getMovieById = (id: string) => movies.find((m) => m.id === id);

  const [activeTab, setActiveTab] = useState<Tab>('favorites');
  const [editingName, setEditingName] = useState(false);
  const [userName, setUserName] = useState(user?.email?.split('@')[0] || 'Cinema Lover');
  const [userReviews, setUserReviews] = useState<any[]>([]);

  // Auth States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Sync userName when user changes
  useEffect(() => {
    if (user) {
      setUserName(user?.email?.split('@')[0] || 'Cinema Lover');
      // Fetch user's reviews
      fetch(`/api/user/comments?userEmail=${encodeURIComponent(user.email || '')}`)
        .then(r => r.json())
        .then(data => {
           if(data.success) {
             setUserReviews(data.data);
           }
        }).catch(() => {});
    }
  }, [user]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        setSuccessMsg('Verification email sent! Check your inbox.');
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        setUser(data.user);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  const TABS: { key: Tab; label: string; icon: React.ReactNode; count: number }[] = [
    { key: 'favorites', label: 'Favorites', icon: <Heart size={14} />, count: favorites.length },
    { key: 'watchlist', label: 'Watchlist', icon: <BookmarkPlus size={14} />, count: watchlist.length },
    { key: 'history', label: 'History', icon: <Clock size={14} />, count: recentlyWatched.length },
    { key: 'reviews', label: 'Reviews', icon: <Star size={14} />, count: userReviews.length },
    { key: 'stats', label: 'Stats', icon: <TrendingUp size={14} />, count: 0 },
  ];

  /* Compute stats */
  const totalWatched = recentlyWatched.length;
  const favGenres: Record<string, number> = {};
  recentlyWatched.concat(favorites).forEach((id) => {
    const m = getMovieById(id);
    m?.genres.forEach((g) => {
      favGenres[g] = (favGenres[g] || 0) + 1;
    });
  });
  const topGenres = Object.entries(favGenres)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const avgRating =
    recentlyWatched.length > 0
      ? (
          recentlyWatched
            .map(getMovieById)
            .filter(Boolean)
            .reduce((sum, m) => sum + (m?.rating || 0), 0) / recentlyWatched.filter((id) => getMovieById(id)).length
        ).toFixed(1)
      : '—';

  // --- RENDERING AUTH PORTAL ---
  if (!user) {
    return (
      <div className="flex min-h-[85vh] items-center justify-center bg-[#0D0D0D] px-4 py-12">
        <div className="w-full max-w-md space-y-6 rounded-3xl border border-white/[0.06] bg-[#121212]/60 p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden">
          <div className="absolute -left-12 -top-12 h-32 w-32 rounded-full bg-purple-500/10 blur-2xl" />
          <div className="absolute -right-12 -bottom-12 h-32 w-32 rounded-full bg-pink-500/10 blur-2xl" />

          {/* Logo/Header */}
          <div className="text-center">
            <h2 className="bg-gradient-to-r from-[#A855F7] via-[#FF1493] to-[#FF8C00] bg-clip-text text-3xl font-black tracking-tight text-transparent">
              FlickNest
            </h2>
            <p className="mt-2 text-sm text-white/50">
              {isSignUp ? 'Create your free account' : 'Sign in to sync your library'}
            </p>
          </div>

          <form onSubmit={handleAuth} className="space-y-4 pt-4">
            {errorMsg && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-center text-xs font-medium text-red-400">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-center text-xs font-medium text-emerald-400">
                {successMsg}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/40">Email Address</label>
              <div className="relative">
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] py-2.5 pl-10 pr-4 text-sm text-white placeholder-white/20 outline-none transition-all focus:border-[#A855F7] focus:bg-white/[0.06] focus:ring-1 focus:ring-[#A855F7]"
                />
                <Mail className="absolute left-3 top-3.5 size-4 text-white/25" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-white/40">Password</label>
              <div className="relative">
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] py-2.5 pl-10 pr-4 text-sm text-white placeholder-white/20 outline-none transition-all focus:border-[#A855F7] focus:bg-white/[0.06] focus:ring-1 focus:ring-[#A855F7]"
                />
                <KeyRound className="absolute left-3 top-3.5 size-4 text-white/25" />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="mt-2 w-full h-11 rounded-xl bg-gradient-to-r from-[#A855F7] via-[#FF1493] to-[#FF8C00] font-semibold text-white shadow-lg shadow-purple-500/20 hover:opacity-95"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isSignUp ? (
                <>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Sign Up
                </>
              ) : (
                <>
                  <LogIn className="mr-2 h-4 w-4" />
                  Sign In
                </>
              )}
            </Button>
          </form>

          <div className="text-center pt-2">
            <button
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className="text-xs font-medium text-[#A855F7] hover:underline"
            >
              {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- RENDERING PROFILE DASHBOARD (FOR AUTHENTICATED USER) ---
  return (
    <div className="min-h-screen bg-[#0D0D0D] px-4 pb-20 pt-20 md:pt-24 sm:px-6 lg:px-8">
      {/* ── Header ── */}
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentView('home')}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/60 transition-all hover:bg-white/[0.1] hover:text-white"
          >
            <ChevronLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-white sm:text-2xl">My Profile</h1>
            <p className="text-xs text-white/40">FlickNest · {user.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          title="Sign Out"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all"
        >
          <LogOut size={16} />
        </button>
      </div>

      {/* ── Profile Card ── */}
      <div className="mb-8 overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-sm">
        {/* Banner */}
        <div className="relative h-28 sm:h-36 overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(135deg, rgba(168,85,247,0.3) 0%, rgba(255,20,147,0.2) 50%, rgba(255,165,0,0.2) 100%)',
            }}
          />
          <div className="absolute inset-0 bg-[#0D0D0D]/40" />
        </div>

        {/* Avatar + Info */}
        <div className="relative px-5 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-10 sm:-mt-12">
            {/* Avatar */}
            <div className="relative">
              <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl border-4 border-[#0D0D0D] bg-gradient-to-br from-[#A855F7] via-[#7C3AED] to-[#FF1493] shadow-lg shadow-[#A855F7]/20">
                <span className="text-2xl sm:text-3xl font-black text-white">
                  {userName.charAt(0).toUpperCase()}
                </span>
              </div>
              <button className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#A855F7] text-white shadow-md transition-transform hover:scale-110">
                <Edit3 size={11} />
              </button>
            </div>

            {/* Name + Bio */}
            <div className="min-w-0 flex-1 pt-1 sm:pb-1">
              {editingName ? (
                <input
                  autoFocus
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  onBlur={() => setEditingName(false)}
                  onKeyDown={(e) => e.key === 'Enter' && setEditingName(false)}
                  className="bg-transparent text-lg sm:text-xl font-bold text-white outline-none border-b-2 border-[#A855F7] pb-0.5 w-full max-w-[240px]"
                />
              ) : (
                <h2
                  className="text-lg sm:text-xl font-bold text-white cursor-pointer hover:text-[#FF1493] transition-colors"
                  onClick={() => setEditingName(true)}
                >
                  {userName}
                </h2>
              )}
              <p className="mt-0.5 text-xs text-white/40 truncate">{user.email}</p>
            </div>

            {/* Quick stats (desktop) */}
            <div className="hidden sm:flex items-center gap-4 pb-1">
              <div className="text-center">
                <p className="text-lg font-bold text-white">{favorites.length}</p>
                <p className="text-[10px] text-white/35">Favorites</p>
              </div>
              <div className="h-8 w-px bg-white/10" />
              <div className="text-center">
                <p className="text-lg font-bold text-white">{watchlist.length}</p>
                <p className="text-[10px] text-white/35">Watchlist</p>
              </div>
              <div className="h-8 w-px bg-white/10" />
              <div className="text-center">
                <p className="text-lg font-bold text-white">{recentlyWatched.length}</p>
                <p className="text-[10px] text-white/35">Watched</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="mb-6 flex gap-1 overflow-x-auto hide-scrollbar rounded-xl bg-white/[0.03] p-1">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`
              relative flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-xs font-semibold transition-all duration-200
              ${activeTab === tab.key
                ? 'bg-[#A855F7] text-white shadow-md shadow-[#A855F7]/25'
                : 'text-white/50 hover:text-white/80 hover:bg-white/[0.04]'
              }
            `}
          >
            {tab.icon}
            {tab.label}
            {tab.count > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                  activeTab === tab.key
                    ? 'bg-white/20 text-white'
                    : 'bg-white/[0.06] text-white/40'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Tab Content ── */}
      <div className="animate-fade-in">
        {/* FAVORITES */}
        {activeTab === 'favorites' && (
          <div className="space-y-2">
            {favorites.length === 0 ? (
              <EmptyState
                icon={<Heart size={32} />}
                title="No favorites yet"
                desc="Heart movies you love to see them here"
              />
            ) : (
              favorites.map((id, i) => (
                <div
                  key={id}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${i * 0.03}s` }}
                >
                  <MovieRow
                    movie={getMovieById(id)}
                    showRemove
                    onRemove={() => toggleFavorite(id)}
                  />
                </div>
              ))
            )}
          </div>
        )}

        {/* WATCHLIST */}
        {activeTab === 'watchlist' && (
          <div className="space-y-2">
            {watchlist.length === 0 ? (
              <EmptyState
                icon={<BookmarkPlus size={32} />}
                title="Watchlist is empty"
                desc="Add movies to watch later"
              />
            ) : (
              watchlist.map((id, i) => (
                <div
                  key={id}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${i * 0.03}s` }}
                >
                  <MovieRow
                    movie={getMovieById(id)}
                    showRemove
                    onRemove={() => toggleWatchlist(id)}
                  />
                </div>
              ))
            )}
          </div>
        )}

        {/* HISTORY */}
        {activeTab === 'history' && (
          <div className="space-y-2">
            {recentlyWatched.length === 0 ? (
              <EmptyState
                icon={<Clock size={32} />}
                title="No watch history"
                desc="Movies you watch will appear here"
              />
            ) : (
              recentlyWatched.map((id, i) => (
                <div
                  key={id}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${i * 0.03}s` }}
                >
                  <MovieRow movie={getMovieById(id)} />
                </div>
              ))
            )}
          </div>
        )}

        {/* REVIEWS */}
        {activeTab === 'reviews' && (
          <div className="space-y-3">
            {userReviews.length === 0 ? (
              <EmptyState
                icon={<Star size={32} />}
                title="No reviews yet"
                desc="Share your thoughts on movies you've watched"
              />
            ) : (
              userReviews.map((review, i) => {
                const movie = getMovieById(review.movieId);
                return (
                  <div
                    key={review.id}
                    className="glass rounded-xl p-4 animate-fade-in-up"
                    style={{ animationDelay: `${i * 0.03}s` }}
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <div
                        className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => movie && selectMovie(movie)}
                      >
                        {movie && (
                          <img
                            src={movie.poster}
                            alt={movie.title}
                            className="h-8 w-6 rounded object-cover"
                          />
                        )}
                        <h4 className="text-sm font-semibold text-white">
                          {movie?.title || 'Unknown Movie'}
                        </h4>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-white/40">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </span>
                        {review.rating && (
                          <div className="ml-2 flex items-center gap-0.5 rounded bg-[#FFA500]/10 px-1.5 py-0.5">
                            <Star size={10} className="fill-[#FFA500] text-[#FFA500]" />
                            <span className="text-[10px] font-bold text-[#FFA500]">{review.rating}</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-gray-300">{review.text}</p>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* STATS */}
        {activeTab === 'stats' && (
          <div className="space-y-4 animate-fade-in">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatBox
                icon={<Eye size={18} />}
                label="Total Watched"
                value={totalWatched}
                color="#A855F7"
                sub="Movies completed"
              />
              <StatBox
                icon={<Heart size={18} />}
                label="Favorites"
                value={favorites.length}
                color="#F43F5E"
                sub="Movies you love"
              />
              <StatBox
                icon={<Star size={18} />}
                label="Avg Rating"
                value={avgRating}
                color="#FFA500"
                sub="Of watched movies"
              />
              <StatBox
                icon={<Film size={18} />}
                label="In Watchlist"
                value={watchlist.length}
                color="#FF1493"
                sub="Queued to watch"
              />
            </div>

            {/* Top Genres */}
            <Card className="overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.03] p-0">
              <div className="border-b border-white/[0.05] px-5 py-4">
                <h3 className="text-sm font-semibold text-white">Your Top Genres</h3>
                <p className="text-[11px] text-white/35 mt-0.5">Based on your activity</p>
              </div>
              <div className="divide-y divide-white/[0.04] p-0">
                {topGenres.length === 0 ? (
                  <div className="px-5 py-8 text-center text-xs text-white/30">
                    Watch some movies to see your genre stats
                  </div>
                ) : (
                  topGenres.map(([genre, count], i) => {
                    const maxCount = topGenres[0][1];
                    const pct = Math.round((count / maxCount) * 100);
                    return (
                      <div key={genre} className="flex items-center gap-3 px-5 py-3">
                        <span className="w-5 text-right text-[11px] font-bold text-white/30">{i + 1}</span>
                        <span className="w-20 text-xs font-medium text-white/70 truncate">{genre}</span>
                        <div className="flex-1 h-2 overflow-hidden rounded-full bg-white/[0.05]">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${pct}%`,
                              background: i % 2 === 0
                                ? 'linear-gradient(to right, #A855F7, #C084FC)'
                                : 'linear-gradient(to right, #FF1493, #FF69B4)',
                              opacity: 0.8,
                            }}
                          />
                        </div>
                        <span className="w-8 text-right text-[11px] text-white/40">{count}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}


/* ── Empty State ── */
function EmptyState({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  const { setCurrentView } = useAppStore();
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.04] text-white/20">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-white/60">{title}</h3>
      <p className="mt-1 text-xs text-white/30 max-w-[220px]">{desc}</p>
      <Button
        variant="ghost"
        onClick={() => setCurrentView('home')}
        className="mt-4 text-xs text-[#A855F7] hover:text-[#A855F7] hover:bg-[#A855F7]/10"
      >
        Browse Movies
      </Button>
    </div>
  );
}