'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Users, Film, TrendingUp, Activity, Database, Settings, Bell, RefreshCw, Eye, Clock, ArrowUpRight, ArrowDownRight, Wifi, WifiOff, ChevronLeft, Zap, Download, Plus } from 'lucide-react';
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

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
};

export default function AdminPanel() {
  const { setCurrentView } = useAppStore();
  const [telegramConnected, setTelegramConnected] = useState(true);

  const totalViews = movies.reduce((sum, m) => sum + m.views, 0);
  const recentUploads = [...movies]
    .sort((a, b) => b.year - a.year || b.views - a.views)
    .slice(0, 8);

  const glassCard =
    'rounded-xl border border-white/[0.06] bg-white/[0.03] backdrop-blur-md transition-all duration-300 hover:border-[#9D4EDD]/30 hover:shadow-[0_0_30px_rgba(157,78,221,0.1)]';

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="min-h-screen bg-[#080808] px-4 pb-16 pt-6 sm:px-6 lg:px-8"
    >
      {/* ── Header ── */}
      <motion.div
        variants={item}
        className="mb-8 flex items-center justify-between"
      >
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
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-[#FF9E45] ring-2 ring-[#080808]" />
          </button>
          <button className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-white/60 transition-all hover:bg-white/[0.1] hover:text-white">
            <Settings size={16} />
          </button>
        </div>
      </motion.div>

      {/* ── Stats Grid ── */}
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {/* Total Movies */}
        <motion.div variants={item}>
          <Card className={`${glassCard} p-0 overflow-hidden`}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-white/40">Total Movies</p>
                  <p className="mt-2 text-3xl font-bold text-white">{movies.length}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#9D4EDD]/10">
                  <Film size={18} className="text-[#9D4EDD]" />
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
        </motion.div>

        {/* Total Views */}
        <motion.div variants={item}>
          <Card className={`${glassCard} p-0 overflow-hidden`}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-white/40">Total Views</p>
                  <p className="mt-2 text-3xl font-bold text-white">{formatViews(totalViews)}</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00D4FF]/10">
                  <Eye size={18} className="text-[#00D4FF]" />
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
        </motion.div>

        {/* Active Users */}
        <motion.div variants={item}>
          <Card className={`${glassCard} p-0 overflow-hidden`}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-white/40">Active Users</p>
                  <p className="mt-2 text-3xl font-bold text-white">45.2K</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF9E45]/10">
                  <Users size={18} className="text-[#FF9E45]" />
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
        </motion.div>

        {/* Telegram Sync */}
        <motion.div variants={item}>
          <Card className={`${glassCard} p-0 overflow-hidden`}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-white/40">Telegram Sync</p>
                  <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-white">
                    {telegramConnected ? (
                      <>
                        <Wifi size={22} className="text-emerald-400" />
                      </>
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
        </motion.div>
      </div>

      {/* ── Charts Section ── */}
      <div className="mb-8 grid gap-4 md:grid-cols-2">
        {/* Views Over Time */}
        <motion.div variants={item}>
          <Card className={`${glassCard} p-0 overflow-hidden`}>
            <CardHeader className="border-b border-white/[0.05] pb-4 pt-5 px-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 size={16} className="text-[#9D4EDD]" />
                  <CardTitle className="text-sm font-semibold text-white">
                    Views Over Time
                  </CardTitle>
                </div>
                <Badge className="border-0 bg-[#9D4EDD]/10 text-[10px] text-[#9D4EDD]">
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
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${d.value}%` }}
                        transition={{ duration: 0.6, delay: i * 0.08, ease: 'easeOut' }}
                        className="absolute bottom-0 w-full rounded-t-md"
                        style={{
                          background: `linear-gradient(to top, #9D4EDD, #00D4FF)`,
                          opacity: 0.85,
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
        </motion.div>

        {/* Genre Distribution */}
        <motion.div variants={item}>
          <Card className={`${glassCard} p-0 overflow-hidden`}>
            <CardHeader className="border-b border-white/[0.05] pb-4 pt-5 px-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity size={16} className="text-[#00D4FF]" />
                  <CardTitle className="text-sm font-semibold text-white">
                    Genre Distribution
                  </CardTitle>
                </div>
                <Badge className="border-0 bg-[#00D4FF]/10 text-[10px] text-[#00D4FF]">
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
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${g.pct}%` }}
                      transition={{ duration: 0.7, delay: i * 0.1, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{
                        background:
                          i % 2 === 0
                            ? 'linear-gradient(to right, #9D4EDD, #b06ee6)'
                            : 'linear-gradient(to right, #00D4FF, #4de0ff)',
                        opacity: 0.8,
                      }}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ── Recent Uploads ── */}
      <motion.div variants={item} className="mb-8">
        <Card className={`${glassCard} p-0 overflow-hidden`}>
          <CardHeader className="border-b border-white/[0.05] pb-4 pt-5 px-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Film size={16} className="text-[#FF9E45]" />
                <CardTitle className="text-sm font-semibold text-white">
                  Recent Uploads
                </CardTitle>
              </div>
              <Badge className="border-0 bg-[#FF9E45]/10 text-[10px] text-[#FF9E45]">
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
                    <motion.tr
                      key={movie.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="group cursor-pointer border-b border-white/[0.03] transition-colors last:border-0 hover:bg-white/[0.03]"
                    >
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={movie.poster}
                            alt={movie.title}
                            className="h-10 w-7 flex-shrink-0 rounded-md object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-white group-hover:text-[#9D4EDD] transition-colors">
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
                        <span className="inline-flex items-center rounded-md bg-[#00D4FF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#00D4FF]">
                          {movie.quality}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-sm text-white/70">{formatViews(movie.views)}</span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-sm text-white/50">{movie.year}</span>
                      </td>
                    </motion.tr>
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
      </motion.div>

      {/* ── Automation Logs ── */}
      <motion.div variants={item} className="mb-8">
        <Card className={`${glassCard} p-0 overflow-hidden`}>
          <CardHeader className="border-b border-white/[0.05] pb-4 pt-5 px-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database size={16} className="text-[#9D4EDD]" />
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
                    log.type === 'success' ? 'bg-emerald-500/10' : 'bg-[#FF9E45]/10'
                  }`}
                >
                  {log.type === 'success' ? (
                    <Zap size={12} className="text-emerald-400" />
                  ) : (
                    <RefreshCw size={12} className="text-[#FF9E45]" />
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
      </motion.div>

      {/* ── Quick Actions ── */}
      <motion.div variants={item}>
        <Card className={`${glassCard} p-0 overflow-hidden`}>
          <CardHeader className="border-b border-white/[0.05] pb-4 pt-5 px-5">
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-[#FF9E45]" />
              <CardTitle className="text-sm font-semibold text-white">
                Quick Actions
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
            {/* Sync Telegram */}
            <Button
              className="h-12 w-full rounded-xl border-0 bg-gradient-to-r from-[#9D4EDD] to-[#7B2FBE] text-sm font-semibold text-white shadow-[0_0_24px_rgba(157,78,221,0.3)] transition-all hover:shadow-[0_0_36px_rgba(157,78,221,0.5)] hover:brightness-110"
            >
              <RefreshCw size={14} className="mr-2" />
              Sync Telegram
            </Button>

            {/* Add Movie */}
            <Button
              variant="outline"
              className="h-12 w-full rounded-xl border-white/10 bg-white/[0.04] text-sm font-medium text-white/80 backdrop-blur-sm transition-all hover:border-[#9D4EDD]/30 hover:bg-white/[0.08] hover:text-white"
            >
              <Plus size={14} className="mr-2" />
              Add Movie
            </Button>

            {/* Export Data */}
            <Button
              variant="outline"
              className="h-12 w-full rounded-xl border-white/10 bg-white/[0.04] text-sm font-medium text-white/80 backdrop-blur-sm transition-all hover:border-[#00D4FF]/30 hover:bg-white/[0.08] hover:text-white"
            >
              <Download size={14} className="mr-2" />
              Export Data
            </Button>

            {/* Settings */}
            <Button
              variant="outline"
              className="h-12 w-full rounded-xl border-white/10 bg-white/[0.04] text-sm font-medium text-white/80 backdrop-blur-sm transition-all hover:border-[#FF9E45]/30 hover:bg-white/[0.08] hover:text-white"
            >
              <Settings size={14} className="mr-2" />
              Settings
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}