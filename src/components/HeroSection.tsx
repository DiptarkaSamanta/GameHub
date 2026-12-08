import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Gamepad2,
  Gauge,
  Github,
  Images,
  Play,
  Sparkles,
} from 'lucide-react';
import type { GameItem } from '../types/game';
import { AnimatedCounter } from './AnimatedCounter';
import {
  AnimatedTextReveal,
  InteractiveImageFrame,
  Magnetic,
  TiltSpotlightCard,
} from './InteractivePrimitives';

interface HeroSectionProps {
  featuredGames: GameItem[];
  totalGames: number;
  totalScreenshots: number;
  syncedCount: number;
  favoritesCount: number;
  onPlayGame: (game: GameItem) => void;
  onOpenGallery: (gameId?: string) => void;
}

export function HeroSection({
  featuredGames,
  totalGames,
  totalScreenshots,
  syncedCount,
  favoritesCount,
  onPlayGame,
  onOpenGallery,
}: HeroSectionProps) {
  const prefersReduced = useReducedMotion();
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [isDeckHovered, setIsDeckHovered] = useState(false);

  const featuredCount = featuredGames.length;
  const safeIndex = featuredCount > 0 ? spotlightIndex % featuredCount : 0;
  const activeGame = featuredGames[safeIndex];

  useEffect(() => {
    if (prefersReduced || isDeckHovered || featuredCount <= 1) return;
    const timer = window.setTimeout(() => {
      setSpotlightIndex((prev) => (prev + 1) % featuredCount);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [prefersReduced, isDeckHovered, featuredCount, spotlightIndex]);

  const handlePrevSpotlight = () => {
    if (featuredCount <= 1) return;
    setSpotlightIndex((prev) => ((prev % featuredCount) - 1 + featuredCount) % featuredCount);
  };

  const handleNextSpotlight = () => {
    if (featuredCount <= 1) return;
    setSpotlightIndex((prev) => ((prev % featuredCount) + 1) % featuredCount);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="hero"
      className="relative min-h-[92vh] pt-28 pb-16 sm:pt-32 sm:pb-24 overflow-hidden bg-arcade-grid"
    >
      {/* Ambient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 left-1/4 w-[540px] h-[540px] rounded-full bg-cyan-500/12 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-24 w-[420px] h-[420px] rounded-full bg-[#FF5C39]/10 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#08090D] to-transparent"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 space-y-7">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-cyan-400/25 text-xs font-mono text-cyan-300"
            >
              <span className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
              <span>DIPTARKA SAMANTA • GITHUB PAGES ARCADE</span>
            </motion.div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.55rem] font-bold tracking-[-0.03em] leading-[1.06] text-white">
              <AnimatedTextReveal
                text="Every Game You Shipped on GitHub, Playable in One Portal."
                highlightWords={['GitHub,']}
              />
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16 }}
              className="text-base sm:text-lg text-slate-300/90 leading-relaxed max-w-xl"
            >
              Launch your deployed GitHub Pages builds directly in-browser, explore a high-resolution
              gallery of gameplay captures, and pull live repositories from any GitHub profile in seconds.
            </motion.p>

            {/* Magnetic Primary & Secondary CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24 }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <Magnetic strength={0.25}>
                <button
                  type="button"
                  data-cursor="button"
                  onClick={() => scrollToSection('games')}
                  className="magnetic-btn group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-sm transition-all shadow-[0_10px_35px_rgba(34,211,238,0.28)] cursor-pointer"
                >
                  <Gamepad2 className="w-4 h-4 group-hover:-rotate-6 transition-transform" />
                  <span>Explore Games</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
              </Magnetic>

              <Magnetic strength={0.22}>
                <button
                  type="button"
                  data-cursor="button"
                  onClick={() => scrollToSection('gallery')}
                  className="magnetic-btn group inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.12] text-white font-medium text-sm transition-all cursor-pointer"
                >
                  <Images className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                  <span>Game Image Gallery</span>
                </button>
              </Magnetic>

              <Magnetic strength={0.2}>
                <button
                  type="button"
                  data-cursor="link"
                  onClick={() => scrollToSection('github-sync')}
                  className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl text-slate-300 hover:text-cyan-300 font-medium text-sm transition-colors cursor-pointer group"
                >
                  <Github className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  <span className="nav-underline">Connect GitHub</span>
                </button>
              </Magnetic>
            </motion.div>

            {/* Live Counters with Subtle Spotlight */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.32 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/[0.08]"
            >
              <TiltSpotlightCard
                maxTilt={4}
                cursorMode="explore"
                className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-white/20"
              >
                <div className="font-display text-2xl font-bold text-white">
                  <AnimatedCounter value={totalGames} />
                </div>
                <div className="text-xs text-slate-400 mt-0.5">Total Games</div>
              </TiltSpotlightCard>
              <TiltSpotlightCard
                maxTilt={4}
                cursorMode="explore"
                className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-cyan-400/35"
              >
                <div className="font-display text-2xl font-bold text-cyan-400">
                  <AnimatedCounter value={totalScreenshots} />
                </div>
                <div className="text-xs text-slate-400 mt-0.5">Game Captures</div>
              </TiltSpotlightCard>
              <TiltSpotlightCard
                maxTilt={4}
                cursorMode="explore"
                className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-lime-400/35"
              >
                <div className="font-display text-2xl font-bold text-lime-400">
                  <AnimatedCounter value={syncedCount} />
                </div>
                <div className="text-xs text-slate-400 mt-0.5">GitHub Live</div>
              </TiltSpotlightCard>
              <TiltSpotlightCard
                maxTilt={4}
                cursorMode="explore"
                className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-[#FF5C39]/40"
              >
                <div className="font-display text-2xl font-bold text-[#FF5C39]">
                  <AnimatedCounter value={favoritesCount} />
                </div>
                <div className="text-xs text-slate-400 mt-0.5">Favorites</div>
              </TiltSpotlightCard>
            </motion.div>
          </div>

          {/* Right Column: Interactive 3D Spotlight Deck */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18 }}
            onMouseEnter={() => setIsDeckHovered(true)}
            onMouseLeave={() => setIsDeckHovered(false)}
            className="lg:col-span-6"
          >
            {activeGame && (
              <TiltSpotlightCard
                maxTilt={4.5}
                cursorMode="explore"
                className="rounded-2xl bg-[#0E121C] border border-white/[0.11] hover:border-cyan-400/40 p-3 shadow-[0_30px_90px_rgba(0,0,0,0.65)] hover:shadow-[0_36px_100px_rgba(34,211,238,0.14)]"
              >
                {/* Top spotlight header bar */}
                <div className="relative z-10 flex items-center justify-between px-2 pb-3 gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                    <span className="text-xs font-mono uppercase tracking-wider text-slate-300">
                      Featured Spotlight
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeGame.estimatedSession && (
                      <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/[0.04] text-slate-300 border border-white/[0.09]">
                        <Clock className="w-3 h-3 text-cyan-300" />
                        <span>{activeGame.estimatedSession}</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-lime-400/10 text-lime-300 border border-lime-400/25">
                      <span className="w-1.5 h-1.5 rounded-full bg-lime-400" />
                      {activeGame.isBuiltInDemo ? 'Instant Playable' : 'GitHub Pages Live'}
                    </span>
                  </div>
                </div>

                {/* Main Spotlight Visual with Parallax Zoom */}
                <div className="relative z-10 aspect-video rounded-xl overflow-hidden bg-slate-950 border border-white/[0.08] group">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeGame.id}
                      initial={prefersReduced ? false : { opacity: 0, scale: 1.015 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={prefersReduced ? undefined : { opacity: 0, scale: 0.99 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="relative w-full h-full"
                    >
                      <InteractiveImageFrame
                        src={activeGame.coverImage}
                        alt={`${activeGame.title} cover artwork`}
                        className="w-full h-full"
                      >
                        <div
                          onClick={() => onOpenGallery(activeGame.id)}
                          className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/25 to-transparent"
                        />
                      </InteractiveImageFrame>

                      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-2">
                            <span className="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-mono uppercase bg-cyan-400/15 text-cyan-300 border border-cyan-400/30">
                              {activeGame.genre}
                            </span>
                            {activeGame.difficulty && (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono uppercase border backdrop-blur-sm ${
                                  activeGame.difficulty === 'Hardcore'
                                    ? 'bg-[#FF5C39]/15 text-[#FF8A70] border-[#FF5C39]/35'
                                    : activeGame.difficulty === 'Arcade'
                                    ? 'bg-amber-400/15 text-amber-300 border-amber-400/30'
                                    : 'bg-lime-400/15 text-lime-300 border-lime-400/30'
                                }`}
                              >
                                <Gauge className="w-3 h-3" />
                                <span>{activeGame.difficulty}</span>
                              </span>
                            )}
                            {activeGame.estimatedSession && (
                              <span className="sm:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono bg-white/[0.08] text-slate-200 border border-white/15 backdrop-blur-sm">
                                <Clock className="w-3 h-3 text-cyan-300" />
                                <span>{activeGame.estimatedSession}</span>
                              </span>
                            )}
                          </div>
                          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                            {activeGame.title}
                          </h2>
                          <p className="text-sm text-slate-300 line-clamp-1 mt-0.5">
                            {activeGame.tagline}
                          </p>
                        </div>

                        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
                          <Magnetic strength={0.28}>
                            <button
                              type="button"
                              data-cursor="play"
                              onClick={() => onPlayGame(activeGame)}
                              className="magnetic-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs transition-all shadow-[0_8px_24px_rgba(34,211,238,0.35)] cursor-pointer group/play"
                            >
                              <Play className="w-3.5 h-3.5 fill-current group-hover/play:scale-110 transition-transform" />
                              <span>Play Now</span>
                            </button>
                          </Magnetic>

                          <Magnetic strength={0.25}>
                            <button
                              type="button"
                              data-cursor="view"
                              onClick={() => onOpenGallery(activeGame.id)}
                              title="View game images"
                              className="p-2.5 rounded-xl bg-black/65 hover:bg-black/90 border border-white/15 text-white backdrop-blur-md transition-colors cursor-pointer"
                            >
                              <Images className="w-4 h-4 text-cyan-300" />
                            </button>
                          </Magnetic>

                          {activeGame.repoUrl && (
                            <a
                              href={activeGame.repoUrl}
                              data-cursor="link"
                              target="_blank"
                              rel="noreferrer"
                              title="Open GitHub repository"
                              className="p-2.5 rounded-xl bg-black/65 hover:bg-black/90 border border-white/15 text-white backdrop-blur-md transition-colors"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Progress Indicator Dots + Prev/Next Controls */}
                {featuredCount > 1 && (
                  <div className="relative z-10 flex items-center justify-between gap-3 pt-3 px-1">
                    <div className="flex items-center gap-1.5">
                      {featuredGames.map((game, idx) => {
                        const isSelected = idx === safeIndex;
                        return (
                          <button
                            key={game.id}
                            type="button"
                            data-cursor="button"
                            onClick={() => setSpotlightIndex(idx)}
                            aria-label={`Select featured game ${idx + 1}: ${game.title}`}
                            aria-current={isSelected ? 'true' : undefined}
                            className={`relative h-1.5 rounded-full overflow-hidden transition-all duration-300 cursor-pointer ${
                              isSelected
                                ? 'w-9 bg-white/15'
                                : 'w-2.5 bg-white/15 hover:bg-white/35'
                            }`}
                          >
                            {isSelected && (
                              <motion.span
                                key={`progress-${safeIndex}-${isDeckHovered ? 'paused' : 'active'}-${prefersReduced ? 'reduced' : 'motion'}`}
                                initial={{ scaleX: prefersReduced || isDeckHovered ? 1 : 0 }}
                                animate={{ scaleX: 1 }}
                                transition={{
                                  duration: prefersReduced || isDeckHovered ? 0.15 : 5.5,
                                  ease: 'linear',
                                }}
                                className="absolute inset-0 origin-left rounded-full bg-gradient-to-r from-cyan-400 to-[#FF5C39]"
                              />
                            )}
                          </button>
                        );
                      })}
                      <span className="ml-1.5 font-mono text-[10px] text-slate-400 tabular-nums">
                        {String(safeIndex + 1).padStart(2, '0')} / {String(featuredCount).padStart(2, '0')}
                        {isDeckHovered && !prefersReduced ? ' • PAUSED' : ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        data-cursor="button"
                        onClick={handlePrevSpotlight}
                        aria-label="Previous featured game"
                        title="Previous featured game"
                        className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-cyan-400/15 border border-white/[0.08] hover:border-cyan-400/40 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        data-cursor="button"
                        onClick={handleNextSpotlight}
                        aria-label="Next featured game"
                        title="Next featured game"
                        className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-cyan-400/15 border border-white/[0.08] hover:border-cyan-400/40 text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Spotlight Switcher Thumbnails */}
                {featuredCount > 1 && (
                  <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2.5">
                    {featuredGames.slice(0, 4).map((game, idx) => {
                      const isSelected = idx === safeIndex;
                      return (
                        <button
                          key={game.id}
                          type="button"
                          data-cursor="explore"
                          onClick={() => setSpotlightIndex(idx)}
                          className={`group relative flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-cyan-400/12 border-cyan-400/50 shadow-[0_4px_18px_rgba(34,211,238,0.12)]'
                              : 'bg-white/[0.02] border-white/[0.06] hover:border-white/25 hover:bg-white/[0.04]'
                          }`}
                        >
                          <img
                            src={game.coverImage}
                            alt={game.title}
                            className="w-12 h-8 rounded-md object-cover shrink-0 border border-white/10 group-hover:scale-105 transition-transform"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {game.title}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 truncate">
                              {game.genre}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </TiltSpotlightCard>
            )}
          </motion.div>
        </div>

        {/* Scroll Cue */}
        <div className="mt-14 flex justify-center">
          <Magnetic strength={0.25}>
            <button
              type="button"
              data-cursor="button"
              onClick={() => scrollToSection('games')}
              aria-label="Scroll to games catalog"
              className="inline-flex flex-col items-center gap-1.5 text-xs font-mono text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer px-4 py-2"
            >
              <span>SCROLL TO ARCADE</span>
              <motion.span
                animate={prefersReduced ? undefined : { y: [0, 5, 0] }}
                transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
              >
                <ArrowDown className="w-4 h-4" />
              </motion.span>
            </button>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}
