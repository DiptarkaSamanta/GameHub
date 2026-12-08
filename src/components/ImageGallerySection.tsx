import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Film,
  Images,
  LayoutGrid,
  Play,
} from 'lucide-react';
import type { GameItem, GameScreenshot } from '../types/game';
import {
  DraggableHorizontalStrip,
  InteractiveImageFrame,
  Magnetic,
  TiltSpotlightCard,
} from './InteractivePrimitives';

export interface GalleryEntry {
  screenshot: GameScreenshot;
  game: GameItem;
}

type GalleryViewMode = 'bento' | 'filmstrip';

interface ImageGallerySectionProps {
  games: GameItem[];
  onInspectShot: (entries: GalleryEntry[], index: number) => void;
  onPlayGame: (game: GameItem) => void;
}

export function ImageGallerySection({
  games,
  onInspectShot,
  onPlayGame,
}: ImageGallerySectionProps) {
  const prefersReduced = useReducedMotion();
  const [selectedGameId, setSelectedGameId] = useState<string>('all');
  const [viewMode, setViewMode] = useState<GalleryViewMode>('bento');
  const [filmstripContainer, setFilmstripContainer] = useState<HTMLDivElement | null>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const allEntries = useMemo<GalleryEntry[]>(() => {
    const out: GalleryEntry[] = [];
    for (const game of games) {
      if (game.screenshots.length > 0) {
        for (const shot of game.screenshots) {
          out.push({ screenshot: shot, game });
        }
      } else if (game.coverImage) {
        out.push({
          screenshot: {
            id: `${game.id}-cover`,
            url: game.coverImage,
            caption: `${game.title} — Cover Artwork`,
            tag: 'Key Art',
          },
          game,
        });
      }
    }
    return out;
  }, [games]);

  const visibleEntries = useMemo(() => {
    if (selectedGameId === 'all') return allEntries;
    return allEntries.filter((item) => item.game.id === selectedGameId);
  }, [allEntries, selectedGameId]);

  const syncFilmstripScrollState = useCallback(() => {
    const scroller = filmstripContainer?.querySelector<HTMLElement>('[data-cursor="drag"]');
    if (!scroller) {
      setCanScrollPrev(false);
      setCanScrollNext(false);
      return;
    }
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    setCanScrollPrev(scroller.scrollLeft > 8);
    setCanScrollNext(maxScroll > 8 && scroller.scrollLeft < maxScroll - 8);
  }, [filmstripContainer]);

  useEffect(() => {
    if (viewMode !== 'filmstrip' || !filmstripContainer) return;
    const scroller = filmstripContainer.querySelector<HTMLElement>('[data-cursor="drag"]');
    if (!scroller) return;

    const frameId = window.requestAnimationFrame(syncFilmstripScrollState);
    scroller.addEventListener('scroll', syncFilmstripScrollState, { passive: true });
    window.addEventListener('resize', syncFilmstripScrollState);
    return () => {
      window.cancelAnimationFrame(frameId);
      scroller.removeEventListener('scroll', syncFilmstripScrollState);
      window.removeEventListener('resize', syncFilmstripScrollState);
    };
  }, [viewMode, filmstripContainer, visibleEntries.length, syncFilmstripScrollState]);

  useEffect(() => {
    if (viewMode !== 'filmstrip' || !filmstripContainer) return;
    const scroller = filmstripContainer.querySelector<HTMLElement>('[data-cursor="drag"]');
    if (!scroller) return;
    scroller.scrollTo({ left: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  }, [selectedGameId, viewMode, filmstripContainer, prefersReduced]);

  const scrollFilmstrip = (direction: -1 | 1) => {
    const scroller = filmstripContainer?.querySelector<HTMLElement>('[data-cursor="drag"]');
    if (!scroller) return;
    const step = Math.max(320, Math.round(scroller.clientWidth * 0.72));
    scroller.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      id="gallery"
      className="py-20 sm:py-24 relative border-t border-white/[0.06] bg-gradient-to-b from-[#08090D] via-[#0B0E17] to-[#08090D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10"
        >
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#FF5C39]">
              <Images className="w-4 h-4" />
              <span>Visual Showcase & Game Screenshots</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Game Artwork & Screen Gallery
            </h2>
            <p className="text-sm sm:text-base text-slate-400 max-w-2xl">
              Explore key art, in-game combat frames, and stage captures across every game. Click
              any visual to inspect full-screen in the lightbox or launch its build directly.
            </p>
          </div>

          {visibleEntries.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
              {/* View Mode Toggle */}
              <div
                role="group"
                aria-label="Gallery view mode"
                className="inline-flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/[0.09]"
              >
                {([
                  { id: 'bento', label: 'Bento Grid', Icon: LayoutGrid },
                  { id: 'filmstrip', label: 'Filmstrip Carousel', Icon: Film },
                ] as const).map(({ id, label, Icon }) => {
                  const active = viewMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-cursor="button"
                      aria-pressed={active}
                      onClick={() => setViewMode(id)}
                      className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="galleryViewModePill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-lg bg-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.28)]"
                        />
                      )}
                      <Icon className="relative z-10 w-3.5 h-3.5" />
                      <span className="relative z-10">{label}</span>
                    </button>
                  );
                })}
              </div>

              <Magnetic strength={0.22}>
                <button
                  type="button"
                  data-cursor="button"
                  onClick={() => onInspectShot(visibleEntries, 0)}
                  className="magnetic-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.12] text-xs font-semibold text-white transition-colors cursor-pointer group"
                >
                  <Expand className="w-4 h-4 text-cyan-400 group-hover:scale-110 transition-transform" />
                  <span>Open Lightbox ({visibleEntries.length})</span>
                </button>
              </Magnetic>
            </div>
          )}
        </motion.div>

        {/* Draggable Per-Game Filter Strip */}
        <DraggableHorizontalStrip className="pb-3 mb-8">
          <div className="flex items-center gap-2 w-max">
            <button
              type="button"
              data-cursor="button"
              onClick={() => setSelectedGameId('all')}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                selectedGameId === 'all'
                  ? 'bg-[#FF5C39] text-white border-[#FF5C39] shadow-[0_6px_20px_rgba(255,92,57,0.3)]'
                  : 'bg-white/[0.03] text-slate-300 border-white/[0.08] hover:border-white/25 hover:text-white'
              }`}
            >
              All Visuals ({allEntries.length})
            </button>

            {games.map((game) => {
              const count = Math.max(1, game.screenshots.length);
              const active = selectedGameId === game.id;
              return (
                <button
                  key={game.id}
                  type="button"
                  data-cursor="button"
                  onClick={() => setSelectedGameId(game.id)}
                  className={`shrink-0 px-4 py-2 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                    active
                      ? 'bg-cyan-400 text-slate-950 border-cyan-400 font-semibold'
                      : 'bg-white/[0.03] text-slate-300 border-white/[0.08] hover:border-white/25 hover:text-white'
                  }`}
                >
                  {game.title} ({count})
                </button>
              );
            })}
          </div>
        </DraggableHorizontalStrip>

        {/* Gallery View Content */}
        <AnimatePresence mode="wait" initial={false}>
          {viewMode === 'bento' ? (
            <motion.div
              key="bento-grid"
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 md:grid-cols-6 gap-5"
            >
              {visibleEntries.map((entry, idx) => {
                const isWide =
                  selectedGameId === 'all'
                    ? idx % 5 === 0 || idx % 5 === 3
                    : idx === 0;
                const colSpan = isWide ? 'md:col-span-4' : 'md:col-span-2';

                return (
                  <motion.figure
                    key={`${entry.game.id}-${entry.screenshot.id}`}
                    initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.4, delay: Math.min(idx * 0.04, 0.2) }}
                    className={colSpan}
                  >
                    <TiltSpotlightCard
                      maxTilt={3.5}
                      cursorMode="view"
                      className="group relative h-full rounded-2xl overflow-hidden bg-[#0E121C] border border-white/[0.09] hover:border-cyan-400/50 shadow-[0_14px_40px_rgba(0,0,0,0.45)] hover:shadow-[0_24px_65px_rgba(34,211,238,0.14)]"
                    >
                      <div
                        className={`relative z-10 w-full overflow-hidden bg-slate-950 ${
                          isWide ? 'aspect-[16/9]' : 'aspect-[16/10] md:h-full md:min-h-[260px]'
                        }`}
                      >
                        <InteractiveImageFrame
                          src={entry.screenshot.url}
                          alt={entry.screenshot.caption}
                          className="w-full h-full"
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-[#07090E] via-[#07090E]/20 to-black/25 opacity-85 group-hover:opacity-95 transition-opacity" />
                        </InteractiveImageFrame>

                        {/* Top Badges */}
                        <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-20">
                          <span className="px-2.5 py-1 rounded-md text-[10px] font-mono uppercase tracking-wider bg-black/75 backdrop-blur-md text-cyan-300 border border-white/10">
                            {entry.screenshot.tag}
                          </span>

                          <div className="pointer-events-auto flex items-center gap-1.5 opacity-90 sm:opacity-0 sm:translate-y-1 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 transition-all duration-200">
                            <Magnetic strength={0.28}>
                              <button
                                type="button"
                                data-cursor="play"
                                onClick={() => onPlayGame(entry.game)}
                                title={`Play ${entry.game.title}`}
                                className="magnetic-btn p-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 transition-colors cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                              </button>
                            </Magnetic>
                            <button
                              type="button"
                              data-cursor="view"
                              onClick={() => onInspectShot(visibleEntries, idx)}
                              title="Expand image in lightbox"
                              className="p-2 rounded-lg bg-black/75 hover:bg-black text-white border border-white/15 backdrop-blur-md transition-colors cursor-pointer"
                            >
                              <Expand className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Clickable backdrop trigger for lightbox */}
                        <button
                          type="button"
                          data-cursor="view"
                          onClick={() => onInspectShot(visibleEntries, idx)}
                          aria-label={`Inspect ${entry.game.title}: ${entry.screenshot.caption}`}
                          className="absolute inset-x-0 top-12 bottom-20 z-10 focus:outline-none"
                        />

                        {/* Animated Caption Overlay */}
                        <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3 z-20 translate-y-0.5 group-hover:translate-y-0 transition-transform">
                          <div className="min-w-0">
                            <div className="text-xs font-mono text-cyan-400 mb-0.5">
                              {entry.game.title} • {entry.game.genre}
                            </div>
                            <p className="text-sm font-medium text-white line-clamp-2">
                              {entry.screenshot.caption}
                            </p>
                          </div>
                        </figcaption>
                      </div>
                    </TiltSpotlightCard>
                  </motion.figure>
                );
              })}
            </motion.div>
          ) : (
            <motion.div
              key="filmstrip-carousel"
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              {/* Filmstrip Controls Bar */}
              <div className="flex items-center justify-between gap-4 px-1">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-slate-400">
                  <Film className="w-3.5 h-3.5 text-cyan-400" />
                  <span>
                    Widescreen Reel • {visibleEntries.length}{' '}
                    {visibleEntries.length === 1 ? 'Frame' : 'Frames'}
                  </span>
                  <span className="hidden sm:inline text-slate-500">• Drag or Use Arrows</span>
                </div>

                <div className="flex items-center gap-2">
                  <Magnetic strength={0.2}>
                    <button
                      type="button"
                      data-cursor="button"
                      onClick={() => scrollFilmstrip(-1)}
                      disabled={!canScrollPrev}
                      aria-label="Scroll filmstrip previous"
                      title="Scroll left"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-cyan-400/15 border border-white/[0.09] hover:border-cyan-400/40 text-xs font-medium text-slate-200 hover:text-cyan-300 disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span className="hidden sm:inline">Prev</span>
                    </button>
                  </Magnetic>
                  <Magnetic strength={0.2}>
                    <button
                      type="button"
                      data-cursor="button"
                      onClick={() => scrollFilmstrip(1)}
                      disabled={!canScrollNext}
                      aria-label="Scroll filmstrip next"
                      title="Scroll right"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-cyan-400/15 border border-white/[0.09] hover:border-cyan-400/40 text-xs font-medium text-slate-200 hover:text-cyan-300 disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer"
                    >
                      <span className="hidden sm:inline">Next</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </Magnetic>
                </div>
              </div>

              {/* Interactive Draggable Widescreen Strip */}
              <div ref={setFilmstripContainer} className="relative">
                <DraggableHorizontalStrip className="pb-4 pt-1">
                  <div className="flex items-stretch gap-5 w-max px-0.5">
                    {visibleEntries.map((entry, idx) => (
                      <figure
                        key={`filmstrip-${entry.game.id}-${entry.screenshot.id}`}
                        onDragStart={(e) => e.preventDefault()}
                        className="w-[84vw] sm:w-[460px] lg:w-[540px] shrink-0"
                      >
                        <TiltSpotlightCard
                          maxTilt={2.5}
                          cursorMode="view"
                          className="group relative h-full rounded-2xl overflow-hidden bg-[#0E121C] border border-white/[0.09] hover:border-cyan-400/50 shadow-[0_14px_40px_rgba(0,0,0,0.45)] hover:shadow-[0_24px_65px_rgba(34,211,238,0.14)] flex flex-col"
                        >
                          {/* Widescreen 16:9 Media Frame */}
                          <div className="relative z-10 w-full aspect-[16/9] overflow-hidden bg-slate-950">
                            <InteractiveImageFrame
                              src={entry.screenshot.url}
                              alt={entry.screenshot.caption}
                              className="w-full h-full"
                              imgClassName="select-none pointer-events-none"
                            >
                              <div className="absolute inset-0 bg-gradient-to-t from-[#08090D] via-[#08090D]/15 to-black/30 opacity-85 group-hover:opacity-95 transition-opacity" />
                            </InteractiveImageFrame>

                            {/* Top Frame Telemetry */}
                            <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-20">
                              <div className="flex items-center gap-1.5">
                                <span className="px-2.5 py-1 rounded-md text-[10px] font-mono uppercase tracking-wider bg-black/75 backdrop-blur-md text-cyan-300 border border-white/10">
                                  {entry.screenshot.tag}
                                </span>
                                <span className="px-2 py-1 rounded-md text-[10px] font-mono tabular-nums bg-black/65 backdrop-blur-md text-slate-300 border border-white/10">
                                  #{String(idx + 1).padStart(2, '0')}
                                </span>
                              </div>

                              <span className="px-2.5 py-1 rounded-md text-[10px] font-mono uppercase bg-[#FF5C39]/15 text-[#FF8A70] border border-[#FF5C39]/30 backdrop-blur-md">
                                {entry.game.genre}
                              </span>
                            </div>

                            {/* Clickable backdrop trigger for lightbox */}
                            <button
                              type="button"
                              data-cursor="view"
                              onClick={() => onInspectShot(visibleEntries, idx)}
                              aria-label={`Inspect ${entry.game.title}: ${entry.screenshot.caption}`}
                              className="absolute inset-x-0 top-12 bottom-3 z-10 focus:outline-none"
                            />
                          </div>

                          {/* Filmstrip Caption & Quick Play/Inspect Footer */}
                          <figcaption className="relative z-20 p-4 flex items-center justify-between gap-3 bg-[#0E121C] border-t border-white/[0.07] mt-auto">
                            <div className="min-w-0">
                              <div className="text-[11px] font-mono text-cyan-400 truncate">
                                {entry.game.title}
                              </div>
                              <p className="text-sm font-medium text-white truncate mt-0.5">
                                {entry.screenshot.caption}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <Magnetic strength={0.24}>
                                <button
                                  type="button"
                                  data-cursor="play"
                                  onClick={() => onPlayGame(entry.game)}
                                  title={`Play ${entry.game.title}`}
                                  className="magnetic-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                                >
                                  <Play className="w-3 h-3 fill-current" />
                                  <span>Play</span>
                                </button>
                              </Magnetic>
                              <button
                                type="button"
                                data-cursor="view"
                                onClick={() => onInspectShot(visibleEntries, idx)}
                                title="Inspect in lightbox"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.11] text-xs font-medium text-slate-200 hover:text-white transition-colors cursor-pointer"
                              >
                                <Expand className="w-3.5 h-3.5 text-cyan-300" />
                                <span className="hidden sm:inline">Inspect</span>
                              </button>
                            </div>
                          </figcaption>
                        </TiltSpotlightCard>
                      </figure>
                    ))}
                  </div>
                </DraggableHorizontalStrip>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
