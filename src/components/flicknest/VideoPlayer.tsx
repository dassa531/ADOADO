'use client';
import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { useAppStore } from '@/lib/store';

/* ─── helpers ─── */
const TOTAL_SECONDS = 2 * 3600 + 28 * 60; // 2:28:00

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

/* ─── component ─── */
export default function VideoPlayer() {
  const { selectedMovie, setCurrentView, selectMovie } = useAppStore();

  /* state */
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [progress, setProgress] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isTheatreMode, setIsTheatreMode] = useState(false);
  const [subtitlesOn, setSubtitlesOn] = useState(false);

  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  /* ── loading simulation ── */
  useEffect(() => {
    const t = setTimeout(() => setIsLoading(false), 1500);
    return () => clearTimeout(t);
  }, []);

  /* ── simulated playback tick ── */
  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          setIsPlaying(false);
          return 100;
        }
        // increment ~0.055% per tick  → ~30 min real-time for a 2h28m movie
        return Math.min(p + 0.055, 100);
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isPlaying]);

  /* ── auto-hide controls ── */
  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  }, [isPlaying]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  /* ── derived values ── */
  const currentSeconds = (progress / 100) * TOTAL_SECONDS;

  /* ── handlers ── */
  const handleBack = () => {
    selectMovie(null);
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

  /* ──────────── loading screen ──────────── */
  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <Loader2 className="h-12 w-12 animate-spin text-[#9D4EDD]" />
          <p className="text-sm text-white/60 tracking-wide">Loading stream…</p>
        </motion.div>
      </div>
    );
  }

  /* ──────────── player ──────────── */
  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#080808] overflow-hidden"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        if (isPlaying) setShowControls(false);
      }}
    >
      {/* blurred backdrop */}
      {selectedMovie?.backdrop && (
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20 blur-3xl scale-110 transition-all duration-700"
          style={{ backgroundImage: `url(${selectedMovie.backdrop})` }}
        />
      )}

      {/* top overlay – title + back */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute top-0 left-0 right-0 z-20 flex items-center gap-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent px-6 py-5"
          >
            <Button
              variant="ghost"
              size="icon"
              className="text-white/80 hover:text-white hover:bg-white/10"
              onClick={handleBack}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex flex-col">
              <h1 className="text-lg font-bold text-white leading-tight">
                {selectedMovie?.title ?? 'Untitled Movie'}
              </h1>
              <p className="text-xs text-white/50 mt-0.5">
                {selectedMovie?.year} · {selectedMovie?.quality}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── player area ── */}
      <motion.div
        layout
        className={`
          relative flex items-center justify-center overflow-hidden
          ${isTheatreMode ? 'w-full h-full rounded-none' : 'w-full max-w-5xl aspect-video rounded-xl'}
          transition-all duration-500 ease-in-out
        `}
      >
        {/* dark placeholder with poster */}
        <div className="absolute inset-0 bg-[#0c0c0c]">
          {selectedMovie?.poster && (
            <div
              className="absolute inset-0 bg-cover bg-center opacity-20 blur-sm scale-105"
              style={{ backgroundImage: `url(${selectedMovie.poster})` }}
            />
          )}
        </div>

        {/* center play overlay (when paused) */}
        <AnimatePresence>
          {!isPlaying && (
            <motion.div
              key="play-overlay"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              transition={{ duration: 0.3 }}
              className="relative z-10 flex flex-col items-center gap-3 cursor-pointer select-none"
              onClick={togglePlay}
            >
              {/* glow ring */}
              <div className="absolute inset-0 rounded-full bg-[#9D4EDD]/40 animate-pulse-glow scale-150" />
              <div
                className="
                  relative z-10 flex items-center justify-center
                  h-20 w-20 rounded-full
                  bg-[#9D4EDD] shadow-[0_0_40px_rgba(157,78,221,0.6),0_0_80px_rgba(157,78,221,0.3)]
                  hover:shadow-[0_0_50px_rgba(157,78,221,0.8),0_0_100px_rgba(157,78,221,0.4)]
                  transition-shadow duration-300
                "
              >
                <Play className="h-9 w-9 text-white ml-1" fill="white" />
              </div>
              <span className="text-sm text-white/60 font-medium tracking-wide">
                Click to Play
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* subtitles indicator */}
        {subtitlesOn && isPlaying && (
          <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10 px-4 py-2 rounded-lg bg-black/70 backdrop-blur-sm">
            <p className="text-sm text-white/90 text-center">
              [ Subtitles would appear here ]
            </p>
          </div>
        )}

        {/* ── control bar ── */}
        <AnimatePresence>
          {showControls && (
            <motion.div
              key="controls"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="absolute bottom-0 left-0 right-0 z-20
                bg-black/60 backdrop-blur-xl border-t border-white/5
                px-4 pt-3 pb-2
                rounded-t-xl"
            >
              {/* progress bar */}
              <div className="relative w-full group mb-2">
                <Slider
                  min={0}
                  max={100}
                  step={0.1}
                  value={[progress]}
                  onValueChange={handleProgressChange}
                  className="w-full [&_[data-slot=slider-track]]:h-1 [&_[data-slot=slider-range]]:bg-gradient-to-r [&_[data-slot=slider-range]]:from-[#9D4EDD] [&_[data-slot=slider-range]]:to-[#00D4FF] [&_[data-slot=slider-track]]:bg-white/10 [&_[data-slot=slider-thumb]]:h-3.5 [&_[data-slot=slider-thumb]]:w-3.5 [&_[data-slot=slider-thumb]]:border-[#9D4EDD] [&_[data-slot=slider-thumb]]:shadow-[0_0_10px_rgba(157,78,221,0.6)] [&_[data-slot=slider-thumb]]:opacity-0 group-hover:[&_[data-slot=slider-thumb]]:opacity-100 [&_[data-slot=slider-track]]:group-hover:h-1.5 [&_[data-slot=slider-track]]:transition-all [&_[data-slot=slider-range]]:group-hover:h-1.5"
                />
              </div>

              {/* time + controls row */}
              <div className="flex items-center justify-between gap-3">
                {/* left: time */}
                <span className="text-xs text-white/60 font-mono tabular-nums min-w-[100px]">
                  {formatTime(currentSeconds)} / {formatTime(TOTAL_SECONDS)}
                </span>

                {/* center: playback controls */}
                <div className="flex items-center gap-1">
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
                      className="w-full [&_[data-slot=slider-track]]:h-1 [&_[data-slot=slider-range]]:bg-[#9D4EDD] [&_[data-slot=slider-track]]:bg-white/10 [&_[data-slot=slider-thumb]]:h-3 [&_[data-slot=slider-thumb]]:w-3 [&_[data-slot=slider-thumb]]:border-[#9D4EDD] [&_[data-slot=slider-thumb]]:opacity-0 group-hover/vol:[&_[data-slot=slider-thumb]]:opacity-100 [&_[data-slot=slider-track]]:group-hover/vol:h-1.5 [&_[data-slot=slider-range]]:group-hover/vol:h-1.5 [&_[data-slot=slider-track]]:transition-all"
                    />
                  </div>

                  {/* subtitles */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-8 w-8 hover:bg-white/10 ${subtitlesOn ? 'text-[#00D4FF]' : 'text-white/70 hover:text-white'}`}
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
                    className={`h-8 w-8 hover:bg-white/10 ${isTheatreMode ? 'text-[#FF9E45]' : 'text-white/70 hover:text-white'}`}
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
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* global key handler for space / esc */}
      <KeyboardHandler
        onTogglePlay={togglePlay}
        onBack={handleBack}
        resetHideTimer={resetHideTimer}
      />
    </div>
  );
}

/* ── keyboard shortcut component ── */
function KeyboardHandler({
  onTogglePlay,
  onBack,
  resetHideTimer,
}: {
  onTogglePlay: () => void;
  onBack: () => void;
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
        case 'ArrowLeft':
        case 'j':
          resetHideTimer();
          break;
        case 'ArrowRight':
        case 'l':
          resetHideTimer();
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onTogglePlay, onBack, resetHideTimer]);

  return null;
}