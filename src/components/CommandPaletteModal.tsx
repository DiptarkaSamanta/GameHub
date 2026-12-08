import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Command,
  CornerDownLeft,
  Gamepad2,
  Github,
  Heart,
  Images,
  Play,
  Search,
  Timer,
  X,
} from 'lucide-react';
import type { GameDifficulty, GameItem } from '../types/game';
import { Magnetic } from './InteractivePrimitives';

export type CommandPaletteSectionId = 'hero' | 'games' | 'gallery' | 'github-sync';

export interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  games: GameItem[];
  onPlayGame: (game: GameItem) => void;
  onOpenGallery: (gameId: string) => void;
  onSelectGenre: (genre: string) => void;
  onJumpToSection: (sectionId: CommandPaletteSectionId) => void;
}

interface QuickActionItem {
  id: string;
  label: string;
  description: string;
  badge: string;
  keywords: string;
  icon: typeof Gamepad2;
  accentClass: string;
  run: () => void;
}

type PaletteEntry =
  | { type: 'action'; action: QuickActionItem }
  | { type: 'game'; game: GameItem };

function getDifficultyBadgeClass(difficulty: GameDifficulty): string {
  switch (difficulty) {
    case 'Casual':
      return 'bg-emerald-400/12 text-emerald-300 border-emerald-400/30';
    case 'Arcade':
      return 'bg-cyan-400/12 text-cyan-300 border-cyan-400/30';
    case 'Hardcore':
      return 'bg-[#FF5C39]/15 text-[#ffb4a2] border-[#FF5C39]/35';
  }
}

export function CommandPaletteModal({
  isOpen,
  onClose,
  games,
  onPlayGame,
  onOpenGallery,
  onSelectGenre,
  onJumpToSection,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  const inputRef = useRef<HTMLInputElement | null>(null);
  const clearButtonRef = useRef<HTMLButtonElement | null>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  const quickActions = useMemo<QuickActionItem[]>(
    () => [
      {
        id: 'jump-games',
        label: 'Jump to Games',
        description: 'Scroll to the playable arcade library and filter grid',
        badge: 'Section',
        keywords: 'jump games library arcade browse catalog section',
        icon: Gamepad2,
        accentClass: 'text-cyan-400 bg-cyan-400/12 border-cyan-400/25',
        run: () => {
          onJumpToSection('games');
          onClose();
        },
      },
      {
        id: 'jump-gallery',
        label: 'Jump to Gallery',
        description: 'Inspect full-resolution gameplay and key art captures',
        badge: 'Section',
        keywords: 'jump gallery images screenshots showcase visual section',
        icon: Images,
        accentClass: 'text-sky-300 bg-sky-400/12 border-sky-400/25',
        run: () => {
          onJumpToSection('gallery');
          onClose();
        },
      },
      {
        id: 'sync-github',
        label: 'Sync GitHub',
        description: 'Scan repositories for GitHub Pages builds or add custom games',
        badge: 'GitHub',
        keywords: 'sync github import repositories pages deploy integration',
        icon: Github,
        accentClass: 'text-lime-300 bg-lime-400/12 border-lime-400/25',
        run: () => {
          onJumpToSection('github-sync');
          onClose();
        },
      },
      {
        id: 'filter-favorites',
        label: 'Filter Favorites',
        description: 'Show only your starred games in the library',
        badge: 'Filter',
        keywords: 'filter favorites starred heart saved collection',
        icon: Heart,
        accentClass: 'text-[#FF5C39] bg-[#FF5C39]/12 border-[#FF5C39]/30',
        run: () => {
          onSelectGenre('Favorites');
          onClose();
        },
      },
    ],
    [onClose, onJumpToSection, onSelectGenre]
  );

  const { filteredActions, filteredGames, flatEntries } = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matchedActions = q
      ? quickActions.filter(
          (a) =>
            a.label.toLowerCase().includes(q) ||
            a.description.toLowerCase().includes(q) ||
            a.badge.toLowerCase().includes(q) ||
            a.keywords.toLowerCase().includes(q)
        )
      : quickActions;

    const matchedGames = q
      ? games.filter((g) => {
          const haystack = [
            g.title,
            g.tagline,
            g.description,
            g.genre,
            g.difficulty ?? '',
            g.estimatedSession ?? '',
            g.githubRepo ?? '',
            ...g.techStack,
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(q);
        })
      : games;

    const entries: PaletteEntry[] = [
      ...matchedActions.map((action): PaletteEntry => ({ type: 'action', action })),
      ...matchedGames.map((game): PaletteEntry => ({ type: 'game', game })),
    ];

    return {
      filteredActions: matchedActions,
      filteredGames: matchedGames,
      flatEntries: entries,
    };
  }, [games, query, quickActions]);

  const safeActiveIndex =
    flatEntries.length > 0 ? Math.min(activeIndex, flatEntries.length - 1) : -1;

  // Reset state and auto-focus search input whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIndex(0);
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [isOpen]);

  // Reset selection to first match when search query changes
  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // Keep active item visible when navigating with arrow keys
  useEffect(() => {
    if (!isOpen || safeActiveIndex < 0) return;
    itemRefs.current[safeActiveIndex]?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, safeActiveIndex]);

  // Keyboard navigation: ArrowDown, ArrowUp, Enter, Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (flatEntries.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % flatEntries.length);
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + flatEntries.length) % flatEntries.length);
        return;
      }

      if (e.key === 'Enter') {
        const focused = document.activeElement;
        if (
          focused instanceof HTMLButtonElement &&
          focused !== clearButtonRef.current
        ) {
          return;
        }
        e.preventDefault();
        const selected = flatEntries[safeActiveIndex];
        if (!selected) return;
        if (selected.type === 'action') {
          selected.action.run();
        } else {
          onPlayGame(selected.game);
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [flatEntries, isOpen, onClose, onPlayGame, safeActiveIndex]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-label="GameHub command palette"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 z-50 bg-[#05060A]/80 backdrop-blur-xl flex items-start justify-center px-4 pt-[10vh] pb-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-2xl rounded-2xl bg-[#0B0E17]/95 border border-white/[0.12] shadow-[0_32px_120px_rgba(0,0,0,0.9),0_0_50px_rgba(34,211,238,0.08)] overflow-hidden flex flex-col max-h-[78vh]"
          >
            {/* Subtle top hairline accent */}
            <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />

            {/* Search Input Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-white/[0.08] bg-[#0E121C] flex items-center gap-3">
              <Search className="w-4 h-4 text-cyan-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search games, genres, difficulty, or quick actions..."
                aria-label="Search command palette"
                className="flex-1 bg-transparent text-sm sm:text-base text-white placeholder:text-slate-500 focus:outline-none"
              />

              {query && (
                <button
                  ref={clearButtonRef}
                  type="button"
                  data-cursor="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search query"
                  className="p-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                data-cursor="button"
                onClick={onClose}
                aria-label="Close command palette"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-[10px] font-mono text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              >
                <span>ESC</span>
              </button>
            </div>

            {/* Results List */}
            <div
              role="listbox"
              aria-label="Command palette results"
              className="flex-1 overflow-y-auto px-3 py-3 space-y-4"
            >
              {flatEntries.length === 0 ? (
                <div className="py-12 px-4 text-center space-y-3">
                  <div className="w-11 h-11 rounded-2xl bg-white/[0.04] border border-white/[0.09] flex items-center justify-center mx-auto">
                    <Search className="w-5 h-5 text-slate-500" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-base font-semibold text-white">
                      No matching games or commands
                    </p>
                    <p className="text-xs text-slate-400">
                      Try searching another title, genre, difficulty, or clear your query.
                    </p>
                  </div>
                  <button
                    type="button"
                    data-cursor="button"
                    onClick={() => {
                      setQuery('');
                      inputRef.current?.focus();
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
                <>
                  {/* Quick Actions Group */}
                  {filteredActions.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="px-2.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-500">
                        <span>Quick Actions</span>
                        <span>{filteredActions.length}</span>
                      </div>

                      <div className="space-y-1">
                        {filteredActions.map((action, idx) => {
                          const flatIdx = idx;
                          const isActive = flatIdx === safeActiveIndex;
                          const Icon = action.icon;

                          return (
                            <div
                              key={action.id}
                              ref={(el) => {
                                itemRefs.current[flatIdx] = el;
                              }}
                              role="option"
                              aria-selected={isActive}
                              onMouseEnter={() => setActiveIndex(flatIdx)}
                              className={`rounded-xl border transition-all ${
                                isActive
                                  ? 'bg-white/[0.06] border-cyan-400/45 shadow-[0_0_24px_rgba(34,211,238,0.08)]'
                                  : 'bg-transparent border-transparent hover:bg-white/[0.03]'
                              }`}
                            >
                              <button
                                type="button"
                                data-cursor="button"
                                onClick={action.run}
                                className="w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <span
                                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${action.accentClass}`}
                                  >
                                    <Icon className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0">
                                    <div className="text-sm font-medium text-white truncate">
                                      {action.label}
                                    </div>
                                    <div className="text-xs text-slate-400 truncate">
                                      {action.description}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-white/[0.04] border border-white/[0.08] text-slate-300">
                                    {action.badge}
                                  </span>
                                  <ArrowRight
                                    className={`w-3.5 h-3.5 transition-transform ${
                                      isActive
                                        ? 'text-cyan-400 translate-x-0.5'
                                        : 'text-slate-500'
                                    }`}
                                  />
                                </div>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Games Group */}
                  {filteredGames.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="px-2.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-500">
                        <span>Games Library</span>
                        <span>{filteredGames.length}</span>
                      </div>

                      <div className="space-y-1.5">
                        {filteredGames.map((game, idx) => {
                          const flatIdx = filteredActions.length + idx;
                          const isActive = flatIdx === safeActiveIndex;
                          const thumbBroken = brokenThumbs[game.id];

                          return (
                            <div
                              key={game.id}
                              ref={(el) => {
                                itemRefs.current[flatIdx] = el;
                              }}
                              role="option"
                              aria-selected={isActive}
                              onMouseEnter={() => setActiveIndex(flatIdx)}
                              className={`rounded-xl border px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                                isActive
                                  ? 'bg-[#121827] border-cyan-400/50 shadow-[0_8px_28px_rgba(34,211,238,0.1)]'
                                  : 'bg-[#0E121C]/60 border-white/[0.06] hover:border-white/[0.14]'
                              }`}
                            >
                              {/* Game thumb + metadata (click launches game) */}
                              <div
                                data-cursor="play"
                                onClick={() => {
                                  onPlayGame(game);
                                  onClose();
                                }}
                                className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                              >
                                <div className="w-16 h-10 rounded-lg overflow-hidden bg-slate-950 border border-white/[0.1] shrink-0 flex items-center justify-center">
                                  {!thumbBroken ? (
                                    <img
                                      src={game.coverImage}
                                      alt={`${game.title} thumbnail`}
                                      onError={() =>
                                        setBrokenThumbs((prev) => ({
                                          ...prev,
                                          [game.id]: true,
                                        }))
                                      }
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Gamepad2 className="w-4 h-4 text-cyan-400" />
                                  )}
                                </div>

                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-display font-semibold text-sm text-white truncate">
                                      {game.title}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider bg-cyan-400/12 text-cyan-300 border border-cyan-400/25">
                                      {game.genre}
                                    </span>
                                    {game.difficulty && (
                                      <span
                                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono border ${getDifficultyBadgeClass(
                                          game.difficulty
                                        )}`}
                                      >
                                        {game.difficulty}
                                      </span>
                                    )}
                                    {game.estimatedSession && (
                                      <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono bg-white/[0.04] text-slate-300 border border-white/[0.08]">
                                        <Timer className="w-2.5 h-2.5 text-cyan-400" />
                                        {game.estimatedSession}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-400 truncate">
                                    {game.tagline}
                                  </p>
                                </div>
                              </div>

                              {/* Direct Play & View Images buttons */}
                              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                <button
                                  type="button"
                                  data-cursor="view"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenGallery(game.id);
                                    onClose();
                                  }}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-[11px] font-medium text-slate-200 hover:text-white transition-colors cursor-pointer"
                                >
                                  <Images className="w-3.5 h-3.5 text-cyan-400" />
                                  <span>View Images</span>
                                </button>

                                <Magnetic strength={0.18}>
                                  <button
                                    type="button"
                                    data-cursor="play"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onPlayGame(game);
                                      onClose();
                                    }}
                                    className="magnetic-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-[11px] transition-colors cursor-pointer"
                                  >
                                    <Play className="w-3 h-3 fill-current" />
                                    <span>Play</span>
                                  </button>
                                </Magnetic>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer Shortcuts Legend */}
            <div className="px-4 sm:px-5 py-2.5 border-t border-white/[0.08] bg-[#080A11] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/[0.1] text-slate-300">
                    ↑↓
                  </kbd>
                  <span>Navigate</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/[0.1] text-slate-300">
                    <CornerDownLeft className="w-2.5 h-2.5" />
                  </kbd>
                  <span>Run / Play</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/[0.1] text-slate-300">
                    ESC
                  </kbd>
                  <span>Close</span>
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 text-slate-500">
                <Command className="w-3 h-3 text-cyan-400" />
                <span>
                  {filteredGames.length} game{filteredGames.length === 1 ? '' : 's'} ·{' '}
                  {filteredActions.length} action{filteredActions.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
