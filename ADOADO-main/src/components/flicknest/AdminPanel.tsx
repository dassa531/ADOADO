'use client';
import { useState } from 'react';
import { BarChart3, Users, Film, TrendingUp, Activity, Database, Settings, Bell, RefreshCw, Eye, Clock, ArrowUpRight, Wifi, WifiOff, ChevronLeft, Zap, Download, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/lib/store';
import { movies } from '@/lib/mock-data';

const VIEWS_DATA = [
  { day: 'Mon', value: 72 },
  { day: 'Tue', value: 58 },
  { day: 'Wed', value: 85 },
  { day: 'Thu', value: 44 },
  { day: 'Fri', value: 96 },
  { day: 'Sat', value: 100 },
  { day: 'Sun', value: 80 },
];

const GENRE_DIST = [
  { name: 'Action', count: 8, pct: 80 },
  { name: 'Sci-Fi', count: 6, pct: 65 },
  { name: 'Drama', count: 10, pct: 95 },
  { name: 'Thriller', count: 5, pct: 52 },
  { name: 'Horror', count: 4, pct: 40 },
  { name: 'Comedy', count: 4, pct: 38 },
];

const LOGS = [
  { id: 1, type: 'success' as const, message: 'Telegram channel synced — 24 new movies added', time: '2 min ago' },
  { id: 2, type: 'sync' as const, message: 'Updating poster metadata for "Dune: Part Two"', time: '15 min ago' },
  { id: 3, type: 'success' as const, message: 'Quality upgrade completed for 12 movies to 4K', time: '1 hr ago' },
  { id: 4, type: 'sync' as const, message: 'Fetching latest trending data from TMDB', time: '2 hrs ago' },
  { id: 5, type: 'success' as const, message: 'Database backup completed successfully', time: '6 hrs ago' },
];

function formatViews(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return n.toString();
}

export default function AdminPanel() {
  const { setCurrentView } = useAppStore();
  const [telegramConnected, setTelegramConnected] = useState(true);

  const totalViews = movies.reduce((sum, m) => sum + m.views, 0);
  const recentUploads = [...movies]
    .sort((a, b) => b.year - a.year || b.views - a.views)
    .slice(0, 8);

  const glassCard =
    'rounded-xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-md transition-all duration-300 hover:border-[#E11D48]/30 hover:shadow-[0_0_30px_rgba(225,29,72,0.1)]';

  return (
    <div className="min-h-screen bg-[#080808] px-4 pb-16 pt-20 md:pt-24 sm:px-6 lg:px-8 stagger-children">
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
            <h1 className="text-xl font-bold text-white sm:text-2xl">Admin Dashboard</h1>
            <p className="text-xs text-white/40">FlickNest · Premium Streaming Platform</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/60 transition-all hover:bg-white/[0.1] hover:text-white">
            <Bell size={16} />
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-[#FBBF24] ring-2 ring-[#080808]" />
          </button>
          <button className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/60 transition-all hover:bg-white/[0.1] hover:text-white">
            <Settings size={16} />
          </button>
        </div>
      </div>

      {/* ── Stats Grid ── */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* Total Movies */}
        <Card className={`${glassCard} p-0 overflow-hidden`}>
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-white/40">Total Movies</p>
                <p className="mt-2 text-3xl font-bold text-white">{movies.length}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E11D48]/10">
                <Film size={18} className="text-[#E11D48]" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              <Badge className="border-0 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                <ArrowUpRight size={10} className="mr-0.5" /> +12%
              </Badge>
              <span className="text-[10px] text-white/30">vs last month</span>
            </div>
          </CardContent>
        </Card>

        {/* Total Views */}
        <Card className={`${glassCard} p-0 overflow-hidden`}>
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-white/40">Total Views</p>
                <p className="mt-2 text-3xl font-bold text-white">{formatViews(totalViews)}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#38BDF8]/10">
                <Eye size={18} className="text-[#38BDF8]" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              <Badge className="border-0 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                <ArrowUpRight size={10} className="mr-0.5" /> +8%
              </Badge>
              <span className="text-[10px] text-white/30">vs last month</span>
            </div>
          </CardContent>
        </Card>

        {/* Active Users */}
        <Card className={`${glassCard} p-0 overflow-hidden`}>
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-white/40">Active Users</p>
                <p className="mt-2 text-3xl font-bold text-white">45.2K</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FBBF24]/10">
                <Users size={18} className="text-[#FBBF24]" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              <Badge className="border-0 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                <ArrowUpRight size={10} className="mr-0.5" /> +23%
              </Badge>
              <span className="text-[10px] text-white/30">vs last month</span>
            </div>
          </CardContent>
        </Card>

        {/* Telegram Sync */}
        <Card className={`${glassCard} p-0 overflow-hidden`}>
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium text-white/40">Telegram Sync</p>
                <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-white">
                  {telegramConnected ? (
                    <Wifi size={22} className="text-emerald-400" />
                  ) : (
                    <WifiOff size={22} className="text-red-400" />
                  )}
                </p>
              </div>
              <button
                onClick={() => setTelegramConnected(!telegramConnected)}
                className={`mt-1 rounded-full px-2.5 py-1 text-[10px] font-semibold transition-all ${
                  telegramConnected
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'bg-red-500/15 text-red-400'
                }`}
              >
                {telegramConnected ? 'Connected' : 'Disconnected'}
              </button>
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              <span className="flex items-center gap-1 text-[10px] text-white/30">
                <Clock size={10} /> Last sync: 2 min ago
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Charts Section ── */}
      <div className="mb-8 grid gap-4 md:grid-cols-2">
        {/* Views Over Time */}
        <Card className={`${glassCard} p-0 overflow-hidden`}>
          <CardHeader className="border-b border-white/[0.05] pb-4 pt-5 px-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 size={16} className="text-[#E11D48]" />
                <CardTitle className="text-sm font-semibold text-white">
                  Views Over Time
                </CardTitle>
              </div>
              <Badge className="border-0 bg-[#E11D48]/10 text-[10px] text-[#E11D48]">
                Last 7 days
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <div className="flex h-48 items-end justify-between gap-3">
              {VIEWS_DATA.map((d, i) => (
                <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
                  {/* Bar */}
                  <div className="relative w-full overflow-hidden rounded-t-md" style={{ height: '100%' }}>
                    <div
                      className="absolute bottom-0 w-full rounded-t-md animate-bar-grow"
                      style={{
                        height: `${d.value}%`,
                        background: `linear-gradient(to top, #E11D48, #38BDF8)`,
                        opacity: 0.85,
                        animationDelay: `${i * 0.08}s`,
                      }}
                    />
                  </div>
                  {/* Label */}
                  <span className="text-[10px] font-medium text-white/40">{d.day}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Genre Distribution */}
        <Card className={`${glassCard} p-0 overflow-hidden`}>
          <CardHeader className="border-b border-white/[0.05] pb-4 pt-5 px-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity size={16} className="text-[#38BDF8]" />
                <CardTitle className="text-sm font-semibold text-white">
                  Genre Distribution
                </CardTitle>
              </div>
              <Badge className="border-0 bg-[#38BDF8]/10 text-[10px] text-[#38BDF8]">
                All time
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 p-5">
            {GENRE_DIST.map((g, i) => (
              <div key={g.name}>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-medium text-white/70">{g.name}</span>
                  <span className="text-xs text-white/40">{g.count} movies</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.05]">
                  <div
                    className="h-full rounded-full animate-width-grow"
                    style={{
                      width: `${g.pct}%`,
                      background:
                        i % 2 === 0
                          ? 'linear-gradient(to right, #E11D48, #F43F5E)'
                          : 'linear-gradient(to right, #38BDF8, #7DD3FC)',
                      opacity: 0.8,
                      animationDelay: `${i * 0.1}s`,
                    }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* ── Recent Uploads ── */}
      <Card className={`${glassCard} p-0 overflow-hidden mb-8`}>
        <CardHeader className="border-b border-white/[0.05] pb-4 pt-5 px-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Film size={16} className="text-[#FBBF24]" />
              <CardTitle className="text-sm font-semibold text-white">
                Recent Uploads
              </CardTitle>
            </div>
            <Badge className="border-0 bg-[#FBBF24]/10 text-[10px] text-[#FBBF24]">
              {movies.length} total
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.05]">
                  <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-white/30">
                    Movie
                  </th>
                  <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-white/30">
                    Genre
                  </th>
                  <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-white/30">
                    Quality
                  </th>
                  <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-white/30">
                    Views
                  </th>
                  <th className="px-5 py-3 text-left text-[10px] font-semibold uppercase tracking-wider text-white/30">
                    Year
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentUploads.map((movie, i) => (
                  <tr
                    key={movie.id}
                    className="group cursor-pointer border-b border-white/[0.03] transition-colors last:border-0 hover:bg-white/[0.03] animate-row-slide-in"
                    style={{ animationDelay: `${i * 0.04}s` }}
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={movie.poster}
                          alt={movie.title}
                          className="h-10 w-7 flex-shrink-0 rounded-md object-cover"
                          loading="lazy"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white group-hover:text-[#E11D48] transition-colors">
                            {movie.title}
                          </p>
                          <p className="truncate text-[11px] text-white/30">{movie.director}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1">
                        {movie.genres.slice(0, 2).map((g) => (
                          <span
                            key={g}
                            className="rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-white/50"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center rounded-md bg-[#38BDF8]/10 px-2 py-0.5 text-[10px] font-semibold text-[#38BDF8]">
                        {movie.quality}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-sm text-white/70">{formatViews(movie.views)}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-sm text-white/50">{movie.year}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-2 p-4 sm:hidden">
            {recentUploads.map((movie) => (
              <div
                key={movie.id}
                className="flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] p-3"
              >
                <img
                  src={movie.poster}
                  alt={movie.title}
                  className="h-14 w-10 flex-shrink-0 rounded-lg object-cover"
                  loading="lazy"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">{movie.title}</p>
                  <p className="mt-0.5 text-[11px] text-white/40">
                    {movie.genres[0]} · {movie.quality} · {movie.year}
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/30">{formatViews(movie.views)} views</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ── Automation Logs ── */}
      <Card className={`${glassCard} p-0 overflow-hidden mb-8`}>
        <CardHeader className="border-b border-white/[0.05] pb-4 pt-5 px-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database size={16} className="text-[#E11D48]" />
              <CardTitle className="text-sm font-semibold text-white">
                Automation Logs
              </CardTitle>
            </div>
            <Badge className="border-0 bg-emerald-500/10 text-[10px] text-emerald-400">
              <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-white/[0.04] p-0">
          {LOGS.map((log) => (
            <div
              key={log.id}
              className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-white/[0.02]"
            >
              <div
                className={`mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${
                  log.type === 'success' ? 'bg-emerald-500/10' : 'bg-[#FBBF24]/10'
                }`}
              >
                {log.type === 'success' ? (
                  <Zap size={12} className="text-emerald-400" />
                ) : (
                  <RefreshCw size={12} className="text-[#FBBF24]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-white/70">{log.message}</p>
                <p className="mt-0.5 text-[11px] text-white/30">{log.time}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* ── Quick Actions ── */}
      <Card className={`${glassCard} p-0 overflow-hidden`}>
        <CardHeader className="border-b border-white/[0.05] pb-4 pt-5 px-5">
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-[#FBBF24]" />
            <CardTitle className="text-sm font-semibold text-white">
              Quick Actions
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
          {/* Sync Telegram */}
          <Button
            className="h-12 w-full rounded-xl border-0 bg-gradient-to-r from-[#E11D48] to-[#BE123C] text-sm font-semibold text-white shadow-[0_0_24px_rgba(225,29,72,0.3)] transition-all hover:shadow-[0_0_36px_rgba(225,29,72,0.5)] hover:brightness-110"
          >
            <RefreshCw size={14} className="mr-2" />
            Sync Telegram
          </Button>

          {/* Add Movie */}
          <Button
            variant="outline"
            className="h-12 w-full rounded-xl border-white/10 bg-white/[0.04] text-sm font-medium text-white/80 backdrop-blur-sm transition-all hover:border-[#E11D48]/30 hover:bg-white/[0.08] hover:text-white"
          >
            <Plus size={14} className="mr-2" />
            Add Movie
          </Button>

          {/* Export Data */}
          <Button
            variant="outline"
            className="h-12 w-full rounded-xl border-white/10 bg-white/[0.04] text-sm font-medium text-white/80 backdrop-blur-sm transition-all hover:border-[#38BDF8]/30 hover:bg-white/[0.08] hover:text-white"
          >
            <Download size={14} className="mr-2" />
            Export Data
          </Button>

          {/* Settings */}
          <Button
            variant="outline"
            className="h-12 w-full rounded-xl border-white/10 bg-white/[0.04] text-sm font-medium text-white/80 backdrop-blur-sm transition-all hover:border-[#FBBF24]/30 hover:bg-white/[0.08] hover:text-white"
          >
            <Settings size={14} className="mr-2" />
            Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}