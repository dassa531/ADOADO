'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  SkipBack,
  SkipForward,
  Settings,
  PictureInPicture2,
  ArrowLeft,
  Subtitles,
  Loader2,
  Monitor,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { useAppStore } from '@/lib/store';

/* ─── helpers ─── */
const MOVIE_SECONDS = 2 * 3600 + 28 * 60; // 2:28:00
const EPISODE_SECONDS_BASE = 52 * 60; // 52 min default

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

function parseDurationToSeconds(duration: string): number {
  // Parse "52m", "1h 5m", "1:05:00" formats
  if (!duration || duration === '—') return EPISODE_SECONDS_BASE;
  const hMatch = duration.match(/(\d+)h/);
  const mMatch = duration.match(/(\d+)m/);
  const h = hMatch ? parseInt(hMatch[1]) : 0;
  const m = mMatch ? parseInt(mMatch[1]) : 0;
  return (h * 3600) + (m * 60) || EPISODE_SECONDS_BASE;
}

/* ─── component ─── */
export default function VideoPlayer() {
  const { selectedMovie, selectedEpisode, selectMovie, setSelectedEpisode, markEpisodeWatched, selectedSeason } = useAppStore();

  const isSeriesEpisode = !!selectedEpisode && !!selectedMovie?.seasons;

  /* Derive episode navigation info */
  const currentSeasonData = isSeriesEpisode
    ? selectedMovie?.seasons?.find((s) => s.seasonNumber === selectedSeason)
    : undefined;
  const currentEpisodeIndex = currentSeasonData?.episodes.findIndex(
    (ep) => ep.id === selectedEpisode?.id
  ) ?? -1;
  const prevEpisode = currentEpisodeIndex > 0
    ? currentSeasonData?.episodes[currentEpisodeIndex - 1]
    : undefined;
  const nextEpisode = currentEpisodeIndex >= 0 && currentEpisodeIndex < (currentSeasonData?.episodes.length ?? 0) - 1
    ? currentSeasonData?.episodes[currentEpisodeIndex + 1]
    : undefined;
  const hasPlayableNext = nextEpisode && nextEpisode.released;

  const totalSeconds = isSeriesEpisode && selectedEpisode
    ? parseDurationToSeconds(selectedEpisode.duration)
    : MOVIE_SECONDS;

  /* state */
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [progress, setProgress] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isTheatreMode, setIsTheatreMode] = useState(false);
  const [subtitlesOn, setSubtitlesOn] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [showEpisodeEnd, setShowEpisodeEnd] = useState(false);

  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  /* ── loading simulation ── */
  useEffect(() => {
    setIsLoading(true);
    setShowEpisodeEnd(false);
    const t = setTimeout(() => setIsLoading(false), 1500);
    return () => clearTimeout(t);
  }, [selectedEpisode?.id, selectedMovie?.id]);

  /* ── simulated playback tick ── */
  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setIsPlaying(false);
          // If series episode, show end card
          if (isSeriesEpisode && hasPlayableNext) {
            setShowEpisodeEnd(true);
          }
          return 100;
        }
        return Math.min(p + 0.055, 100);
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isPlaying, isSeriesEpisode, hasPlayableNext]);

  /* ── auto-hide controls ── */
  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    setControlsVisible(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
        setControlsVisible(false);
      }
    }, 3000);
  }, [isPlaying]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  /* ── derived values ── */
  const currentSeconds = (progress / 100) * totalSeconds;

  /* ── handlers ── */
  const handleBack = () => {
    if (isSeriesEpisode) {
      // Go back to series details (movie view) instead of home
      selectMovie(selectedMovie);
    } else {
      selectMovie(null);
    }
  };

  const togglePlay = () => {
    setIsPlaying((v) => !v);
    resetHideTimer();
  };

  const toggleMute = () => {
    if (isMuted && volume === 0) {
      setVolume(50);
    }
    setIsMuted((v) => !v);
  };

  const skipBack = () => {
    setProgress((p) => Math.max(p - 2, 0));
    resetHideTimer();
  };

  const skipForward = () => {
    setProgress((p) => Math.min(p + 2, 100));
    resetHideTimer();
  };

  const handleProgressChange = (value: number[]) => {
    setProgress(value[0]);
    resetHideTimer();
  };

  const handleVolumeChange = (value: number[]) => {
    const v = value[0];
    setVolume(v);
    if (v === 0) setIsMuted(true);
    else setIsMuted(false);
  };

  const toggleTheatreMode = () => setIsTheatreMode((v) => !v);

  const handleMouseMove = () => resetHideTimer();

  const playNextEpisode = () => {
    if (hasPlayableNext) {
      markEpisodeWatched(selectedEpisode!.id);
      setSelectedEpisode(nextEpisode!);
    }
  };

  const playPrevEpisode = () => {
    if (prevEpisode && prevEpisode.released) {
      setSelectedEpisode(prevEpisode);
    }
  };

  const displayTitle = isSeriesEpisode
    ? selectedEpisode?.title
    : selectedMovie?.title ?? 'Untitled Movie';
  const displaySubtitle = isSeriesEpisode
    ? `${selectedMovie?.title} · S${selectedSeason}E${selectedEpisode?.episodeNumber ?? ''}`
    : `${selectedMovie?.year} · ${selectedMovie?.quality}`;

  /* ──────────── loading screen ──────────── */
  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0D]">
        <div className="flex flex-col items-center gap-4 animate-fade-in-scale">
          <Loader2 className="h-12 w-12 animate-spin text-[#A855F7]" />
          <p className="text-sm text-white/60 tracking-wide">Loading stream...</p>
          {isSeriesEpisode && (
            <p className="text-xs text-white/30">
              S{selectedSeason}E{selectedEpisode?.episodeNumber} · {selectedEpisode?.title}
            </p>
          )}
        </div>
      </div>
    );
  }

  /* ──────────── player ──────────── */
  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0D0D0D] overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        if (isPlaying) {
          setShowControls(false);
          setControlsVisible(false);
        }
      }}
    >
      {/* blurred backdrop */}
      {selectedEpisode?.thumbnail && (
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20 blur-3xl scale-110 transition-all duration-700"
          style={{ backgroundImage: `url(${selectedEpisode.thumbnail})` }}
        />
      )}
      {!selectedEpisode && selectedMovie?.backdrop && (
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20 blur-3xl scale-110 transition-all duration-700"
          style={{ backgroundImage: `url(${selectedMovie.backdrop})` }}
        />
      )}

      {/* ── Episode End Card Overlay ── */}
      {showEpisodeEnd && hasPlayableNext && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="glass mx-4 max-w-md rounded-2xl p-6 text-center sm:p-8 animate-fade-in-scale">
            <p className="mb-1 text-sm font-medium text-gray-400">Up Next</p>
            <h3 className="mb-1 text-xl font-bold text-white sm:text-2xl">
              S{selectedSeason}E{nextEpisode!.episodeNumber}
            </h3>
            <p className="mb-4 text-base text-[#A855F7] sm:text-lg">{nextEpisode!.title}</p>
            <p className="mb-6 line-clamp-2 text-xs text-gray-400 sm:text-sm">{nextEpisode!.description}</p>
            <div className="flex items-center justify-center gap-3">
              <Button
                onClick={handleBack}
                variant="ghost"
                className="rounded-full text-gray-300 hover:text-white hover:bg-white/10"
              >
                Back to Episodes
              </Button>
              <Button
                onClick={playNextEpisode}
                className="rounded-full bg-gradient-to-r from-[#A855F7] to-[#C084FC] px-6 font-semibold text-white shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:brightness-110"
              >
                <Play className="mr-2 size-4 fill-white" />
                Next Episode
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* top overlay – title + back */}
      {controlsVisible && (
        <div
          className="absolute top-0 left-0 right-0 z-20 flex items-center gap-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent px-6 py-5 animate-top-bar-in"
        >
          <Button
            variant="ghost"
            size="icon"
            className="text-white/80 hover:text-white hover:bg-white/10"
            onClick={handleBack}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex flex-col min-w-0">
            <h1 className="text-lg font-bold text-white leading-tight truncate">
              {displayTitle}
            </h1>
            <p className="text-xs text-white/50 mt-0.5 truncate">
              {displaySubtitle}
            </p>
          </div>

          {/* Episode skip buttons (top right, series only) */}
          {isSeriesEpisode && (
            <div className="ml-auto flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className={`h-8 w-8 ${prevEpisode ? 'text-white/70 hover:text-white hover:bg-white/10' : 'text-white/20 cursor-not-allowed'}`}
                onClick={playPrevEpisode}
                disabled={!prevEpisode || !prevEpisode.released}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="px-2 text-xs text-white/40">
                {currentEpisodeIndex + 1} / {currentSeasonData?.episodes.length ?? 0}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className={`h-8 w-8 ${hasPlayableNext ? 'text-white/70 hover:text-white hover:bg-white/10' : 'text-white/20 cursor-not-allowed'}`}
                onClick={playNextEpisode}
                disabled={!hasPlayableNext}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ── player area ── */}
      <div
        className={`
          relative flex items-center justify-center overflow-hidden
          ${isTheatreMode ? 'w-full h-full rounded-none' : 'w-full max-w-5xl aspect-video rounded-xl'}
          transition-all duration-500 ease-in-out
        `}
      >
        {/* dark placeholder with poster */}
        <div className="absolute inset-0 bg-[#0c0c0c]">
          {selectedEpisode?.thumbnail && (
            <div
              className="absolute inset-0 bg-cover bg-center opacity-20 blur-sm scale-105"
              style={{ backgroundImage: `url(${selectedEpisode.thumbnail})` }}
            />
          )}
          {!selectedEpisode && selectedMovie?.poster && (
            <div
              className="absolute inset-0 bg-cover bg-center opacity-20 blur-sm scale-105"
              style={{ backgroundImage: `url(${selectedMovie.poster})` }}
            />
          )}
        </div>

        {/* center play overlay (when paused) */}
        {!isPlaying && !showEpisodeEnd && (
          <div
            className="relative z-10 flex flex-col items-center gap-3 cursor-pointer select-none animate-play-overlay-in"
            onClick={togglePlay}
          >
            {/* glow ring */}
            <div className="absolute inset-0 rounded-full bg-[#A855F7]/40 animate-pulse-glow scale-150" />
            <div
              className="
                relative z-10 flex items-center justify-center
                h-20 w-20 rounded-full
                bg-[#A855F7] shadow-[0_0_40px_rgba(168,85,247,0.6),0_0_80px_rgba(168,85,247,0.3)]
                hover:shadow-[0_0_50px_rgba(168,85,247,0.8),0_0_100px_rgba(168,85,247,0.4)]
                transition-shadow duration-300
              "
            >
              <Play className="h-9 w-9 text-white ml-1" fill="white" />
            </div>
            <span className="text-sm text-white/60 font-medium tracking-wide">
              Click to Play
            </span>
          </div>
        )}

        {/* subtitles indicator */}
        {subtitlesOn && isPlaying && (
          <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10 px-4 py-2 rounded-lg bg-black/70 backdrop-blur-sm">
            <p className="text-sm text-white/90 text-center">
              [ Subtitles would appear here ]
            </p>
          </div>
        )}

        {/* ── control bar ── */}
        {controlsVisible && (
          <div
            className="absolute bottom-0 left-0 right-0 z-20
              bg-black/60 backdrop-blur-xl border-t border-white/5
              px-4 pt-3 pb-2
              rounded-t-xl animate-controls-in"
          >
            {/* progress bar */}
            <div className="relative w-full group mb-2">
              <Slider
                min={0}
                max={100}
                step={0.1}
                value={[progress]}
                onValueChange={handleProgressChange}
                className="w-full [&_[data-slot=slider-track]]:h-1 [&_[data-slot=slider-range]]:bg-gradient-to-r [&_[data-slot=slider-range]]:from-[#A855F7] [&_[data-slot=slider-range]]:to-[#FF1493] [&_[data-slot=slider-track]]:bg-white/10 [&_[data-slot=slider-thumb]]:h-3.5 [&_[data-slot=slider-thumb]]:w-3.5 [&_[data-slot=slider-thumb]]:border-[#A855F7] [&_[data-slot=slider-thumb]]:shadow-[0_0_10px_rgba(168,85,247,0.6)] [&_[data-slot=slider-thumb]]:opacity-0 group-hover:[&_[data-slot=slider-thumb]]:opacity-100 [&_[data-slot=slider-track]]:group-hover:h-1.5 [&_[data-slot=slider-track]]:transition-all [&_[data-slot=slider-range]]:group-hover:h-1.5"
              />
            </div>

            {/* time + controls row */}
            <div className="flex items-center justify-between gap-3">
              {/* left: time */}
              <span className="text-xs text-white/60 font-mono tabular-nums min-w-[100px]">
                {formatTime(currentSeconds)} / {formatTime(totalSeconds)}
              </span>

              {/* center: playback controls */}
              <div className="flex items-center gap-1">
                {isSeriesEpisode ? (
                  <>
                    {/* Prev Episode */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`h-8 w-8 ${prevEpisode && prevEpisode.released ? 'text-white/70 hover:text-white hover:bg-white/10' : 'text-white/20 cursor-not-allowed'}`}
                      onClick={playPrevEpisode}
                      disabled={!prevEpisode || !prevEpisode.released}
                    >
                      <SkipBack className="h-4 w-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-10 w-10 rounded-full text-white hover:bg-white/10"
                      onClick={togglePlay}
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5" fill="white" />
                      ) : (
                        <Play className="h-5 w-5 ml-0.5" fill="white" />
                      )}
                    </Button>

                    {/* Next Episode */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className={`h-8 w-8 ${hasPlayableNext ? 'text-white/70 hover:text-white hover:bg-white/10' : 'text-white/20 cursor-not-allowed'}`}
                      onClick={playNextEpisode}
                      disabled={!hasPlayableNext}
                    >
                      <SkipForward className="h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10"
                      onClick={skipBack}
                    >
                      <SkipBack className="h-4 w-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-10 w-10 rounded-full text-white hover:bg-white/10"
                      onClick={togglePlay}
                    >
                      {isPlaying ? (
                        <Pause className="h-5 w-5" fill="white" />
                      ) : (
                        <Play className="h-5 w-5 ml-0.5" fill="white" />
                      )}
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10"
                      onClick={skipForward}
                    >
                      <SkipForward className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>

              {/* right: volume + extras */}
              <div className="flex items-center gap-1">
                {/* volume */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10"
                  onClick={toggleMute}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </Button>
                <div className="hidden sm:block w-20 group/vol">
                  <Slider
                    min={0}
                    max={100}
                    step={1}
                    value={[isMuted ? 0 : volume]}
                    onValueChange={handleVolumeChange}
                    className="w-full [&_[data-slot=slider-track]]:h-1 [&_[data-slot=slider-range]]:bg-[#A855F7] [&_[data-slot=slider-track]]:bg-white/10 [&_[data-slot=slider-thumb]]:h-3 [&_[data-slot=slider-thumb]]:w-3 [&_[data-slot=slider-thumb]]:border-[#A855F7] [&_[data-slot=slider-thumb]]:opacity-0 group-hover/vol:[&_[data-slot=slider-thumb]]:opacity-100 [&_[data-slot=slider-track]]:group-hover/vol:h-1.5 [&_[data-slot=slider-range]]:group-hover/vol:h-1.5 [&_[data-slot=slider-track]]:transition-all"
                  />
                </div>

                {/* subtitles */}
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 hover:bg-white/10 ${subtitlesOn ? 'text-[#FF1493]' : 'text-white/70 hover:text-white'}`}
                  onClick={() => setSubtitlesOn((v) => !v)}
                >
                  <Subtitles className="h-4 w-4" />
                </Button>

                {/* settings */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10"
                >
                  <Settings className="h-4 w-4" />
                </Button>

                {/* theatre mode */}
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 hover:bg-white/10 ${isTheatreMode ? 'text-[#FFA500]' : 'text-white/70 hover:text-white'}`}
                  onClick={toggleTheatreMode}
                  title="Theatre Mode"
                >
                  <Monitor className="h-4 w-4" />
                </Button>

                {/* pip */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10"
                >
                  <PictureInPicture2 className="h-4 w-4" />
                </Button>

                {/* fullscreen */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-white/70 hover:text-white hover:bg-white/10"
                  onClick={() => {
                    if (!document.fullscreenElement) {
                      containerRef.current?.requestFullscreen?.();
                    } else {
                      document.exitFullscreen?.();
                    }
                  }}
                >
                  {document.fullscreenElement ? (
                    <Minimize className="h-4 w-4" />
                  ) : (
                    <Maximize className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* global key handler for space / esc */}
      <KeyboardHandler
        onTogglePlay={togglePlay}
        onBack={handleBack}
        onNextEpisode={isSeriesEpisode ? playNextEpisode : undefined}
        onPrevEpisode={isSeriesEpisode ? playPrevEpisode : undefined}
        resetHideTimer={resetHideTimer}
      />
    </div>
  );
}

/* ── keyboard shortcut component ── */
function KeyboardHandler({
  onTogglePlay,
  onBack,
  onNextEpisode,
  onPrevEpisode,
  resetHideTimer,
}: {
  onTogglePlay: () => void;
  onBack: () => void;
  onNextEpisode?: () => void;
  onPrevEpisode?: () => void;
  resetHideTimer: () => void;
}) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      switch (e.key) {
        case ' ':
        case 'k':
          e.preventDefault();
          onTogglePlay();
          resetHideTimer();
          break;
        case 'Escape':
          onBack();
          break;
        case 'ArrowRight':
        case 'l':
          if (e.shiftKey && onNextEpisode) {
            e.preventDefault();
            onNextEpisode();
          }
          resetHideTimer();
          break;
        case 'ArrowLeft':
        case 'j':
          if (e.shiftKey && onPrevEpisode) {
            e.preventDefault();
            onPrevEpisode();
          }
          resetHideTimer();
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onTogglePlay, onBack, onNextEpisode, onPrevEpisode, resetHideTimer]);

  return null;
}