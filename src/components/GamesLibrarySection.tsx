import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Gamepad2,
  Github,
  Heart,
  Images,
  LayoutGrid,
  List,
  Play,
  Search,
  Shuffle,
  Star,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type { GameDifficulty, GameItem } from '../types/game';
import {
  DraggableHorizontalStrip,
  InteractiveImageFrame,
  Magnetic,
  TiltSpotlightCard,
} from './InteractivePrimitives';

export type SortMode = 'featured' | 'title' | 'newest' | 'stars';

export interface GamesLibrarySectionProps {
  games: GameItem[];
  favorites: string[];
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onToggleFavorite: (gameId: string) => void;
  onPlayGame: (game: GameItem) => void;
  onOpenGallery: (gameId: string) => void;
  onCopyUrl: (game: GameItem) => void;
  onRemoveCustomGame: (gameId: string) => void;
  recentlyPlayedIds?: string[];
  onOpenCommandPalette?: () => void;
}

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

export function GamesLibrarySection({
  games,
  favorites,
  activeFilter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  searchInputRef,
  onToggleFavorite,
  onPlayGame,
  onOpenGallery,
  onCopyUrl,
  onRemoveCustomGame,
  recentlyPlayedIds,
  onOpenCommandPalette,
}: GamesLibrarySectionProps) {
  const [sortBy, setSortBy] = useState<SortMode>('featured');
  const [viewMode, setViewMode] = useState<'grid' | 'compact'>('grid');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const lastSurpriseIdRef = useRef<string | null>(null);

  const genres = useMemo(() => {
    const unique = Array.from(new Set(games.map((g) => g.genre)));
    return ['All', ...unique, 'GitHub Pages', 'Favorites'];
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = games.filter((game) => {
      if (activeFilter === 'Favorites' && !favorites.includes(game.id)) return false;
      if (
        activeFilter === 'GitHub Pages' &&
        !(game.source === 'github-sync' || Boolean(game.repoUrl))
      ) {
        return false;
      }
      if (
        activeFilter !== 'All' &&
        activeFilter !== 'Favorites' &&
        activeFilter !== 'GitHub Pages' &&
        game.genre !== activeFilter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        game.title.toLowerCase().includes(q) ||
        game.tagline.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q) ||
        game.genre.toLowerCase().includes(q) ||
        (game.difficulty || '').toLowerCase().includes(q) ||
        game.techStack.some((t) => t.toLowerCase().includes(q)) ||
        (game.githubRepo || '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'newest') return b.updatedAt.localeCompare(a.updatedAt);
      if (sortBy === 'stars') return (b.githubStars || 0) - (a.githubStars || 0);
      if (Boolean(b.featured) !== Boolean(a.featured)) return b.featured ? 1 : -1;
      return (b.githubStars || 0) - (a.githubStars || 0);
    });
  }, [games, favorites, activeFilter, searchQuery, sortBy]);

  const handleCopy = (game: GameItem) => {
    onCopyUrl(game);
    setCopiedId(game.id);
    setTimeout(() => setCopiedId((prev) => (prev === game.id ? null : prev)), 1800);
  };

  const handleSurpriseMe = () => {
    const pool = filteredGames.length > 0 ? filteredGames : games;
    if (pool.length === 0) return;
    const candidates =
      pool.length > 1 && lastSurpriseIdRef.current
        ? pool.filter((g) => g.id !== lastSurpriseIdRef.current)
        : pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    if (!picked) return;
    lastSurpriseIdRef.current = picked.id;
    onPlayGame(picked);
  };

  return (
    <section id="games" className="py-20 sm:py-24 relative border-t border-white/[0.06]">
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
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
              <Gamepad2 className="w-4 h-4" />
              <span>Playable Library & GitHub Deployments</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Browse & Launch Games
            </h2>
            <p className="text-sm sm:text-base text-slate-400 max-w-2xl">
              Filter by genre, search repositories, launch interactive demos directly in the arcade
              frame, or open deployed GitHub Pages builds in a new tab.
            </p>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search games, tags, repos..."
                aria-label="Search games"
                className={`w-full pl-10 py-2.5 rounded-xl bg-[#0F131E] border border-white/[0.1] focus:border-cyan-400/60 focus:outline-none text-sm text-white placeholder:text-slate-500 transition-colors ${
                  !searchQuery && onOpenCommandPalette ? 'pr-14' : 'pr-9'
                }`}
              />
              {searchQuery ? (
                <button
                  type="button"
                  data-cursor="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : (
                onOpenCommandPalette && (
                  <button
                    type="button"
                    data-cursor="button"
                    onClick={onOpenCommandPalette}
                    aria-label="Open command palette"
                    title="Open Command Palette (Ctrl+K / ⌘K)"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-md bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] text-[10px] font-mono text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    ⌘K
                  </button>
                )
              )}
            </div>

            <select
              aria-label="Sort games"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="px-3.5 py-2.5 rounded-xl bg-[#0F131E] border border-white/[0.1] text-sm text-slate-200 focus:border-cyan-400/60 focus:outline-none cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="title">Sort: Title A–Z</option>
              <option value="newest">Sort: Updated</option>
              <option value="stars">Sort: GitHub Stars</option>
            </select>

            <div className="flex items-center p-1 rounded-xl bg-[#0F131E] border border-white/[0.1]">
              <button
                type="button"
                data-cursor="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-cursor="button"
                onClick={() => setViewMode('compact')}
                aria-label="Compact view"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  viewMode === 'compact'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            <Magnetic strength={0.22}>
              <button
                type="button"
                data-cursor="play"
                disabled={games.length === 0}
                onClick={handleSurpriseMe}
                title="Pick a random game to play right now"
                className="magnetic-btn inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#FF5C39]/15 hover:bg-[#FF5C39]/25 disabled:opacity-50 border border-[#FF5C39]/40 text-xs font-semibold text-[#ffd1c7] hover:text-white transition-colors cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5 text-[#FF5C39]" />
                <span>Surprise Me</span>
              </button>
            </Magnetic>
          </div>
        </motion.div>

        {/* Draggable Genre Filter Strip */}
        <DraggableHorizontalStrip className="pb-3 mb-8">
          <div className="flex items-center gap-2 w-max">
            {genres.map((genre) => {
              const active = activeFilter === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  data-cursor="button"
                  onClick={() => onFilterChange(genre)}
                  className={`relative shrink-0 px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer border ${
                    active
                      ? 'text-slate-950 border-cyan-400'
                      : 'text-slate-300 border-white/[0.08] bg-white/[0.02] hover:border-white/25 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="genreFilterPill"
                      transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                      className="absolute inset-0 rounded-full bg-cyan-400"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {genre === 'Favorites' && (
                      <Heart className="w-3 h-3 fill-current" />
                    )}
                    {genre === 'GitHub Pages' && <Github className="w-3 h-3" />}
                    {genre}
                  </span>
                </button>
              );
            })}
          </div>
        </DraggableHorizontalStrip>

        {/* Empty State */}
        {filteredGames.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/[0.14] bg-white/[0.02] p-12 text-center">
            <Gamepad2 className="w-10 h-10 text-slate-500 mx-auto mb-3" />
            <h3 className="font-display text-lg font-semibold text-white mb-1">
              No matching games found
            </h3>
            <p className="text-sm text-slate-400 mb-5">
              Try clearing your search filter or sync games from your GitHub account below.
            </p>
            <Magnetic>
              <button
                type="button"
                data-cursor="button"
                onClick={() => {
                  onFilterChange('All');
                  onSearchChange('');
                }}
                className="magnetic-btn px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                Reset Filters
              </button>
            </Magnetic>
          </div>
        ) : (
          <motion.div
            layout
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
                : 'grid grid-cols-1 md:grid-cols-2 gap-4'
            }
          >
            <AnimatePresence mode="popLayout">
              {filteredGames.map((game, idx) => {
                const isFav = favorites.includes(game.id);
                const imgBroken = brokenImages[game.id];
                const isRecentlyPlayed = Boolean(recentlyPlayedIds?.includes(game.id));

                return (
                  <motion.div
                    key={game.id}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.24) }}
                    className="h-full"
                  >
                    <TiltSpotlightCard
                      maxTilt={5}
                      cursorMode="explore"
                      className={`group h-full rounded-2xl bg-[#0E121C] border border-white/[0.09] hover:border-cyan-400/50 overflow-hidden shadow-[0_14px_40px_rgba(0,0,0,0.4)] hover:shadow-[0_24px_64px_rgba(34,211,238,0.12)] flex ${
                        viewMode === 'compact' ? 'flex-row items-stretch' : 'flex-col'
                      }`}
                    >
                      {/* Thumbnail with cursor-parallax zoom */}
                      <div
                        className={`relative z-10 overflow-hidden bg-slate-950 shrink-0 ${
                          viewMode === 'compact' ? 'w-40 sm:w-48' : 'aspect-video w-full'
                        }`}
                      >
                        {!imgBroken ? (
                          <InteractiveImageFrame
                            src={game.coverImage}
                            alt={`${game.title} cover image`}
                            onError={() =>
                              setBrokenImages((prev) => ({ ...prev, [game.id]: true }))
                            }
                            className="w-full h-full"
                          >
                            <div
                              onClick={() => onOpenGallery(game.id)}
                              className="absolute inset-0 bg-gradient-to-t from-[#0E121C] via-transparent to-black/30 opacity-85"
                            />
                          </InteractiveImageFrame>
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-slate-900 via-[#101829] to-cyan-950 flex flex-col items-center justify-center p-4 text-center">
                            <Gamepad2 className="w-8 h-8 text-cyan-400 mb-2" />
                            <span className="font-display font-bold text-sm text-white">
                              {game.title}
                            </span>
                          </div>
                        )}

                        {/* Top left badge */}
                        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
                          <span className="px-2.5 py-1 rounded-md text-[10px] font-mono uppercase tracking-wider bg-black/75 backdrop-blur-md text-cyan-300 border border-white/10">
                            {game.genre}
                          </span>
                          {(game.source === 'github-sync' || Boolean(game.repoUrl)) && (
                            <span className="px-2 py-1 rounded-md text-[10px] font-mono bg-lime-400/15 text-lime-300 border border-lime-400/30 backdrop-blur-md">
                              GitHub Pages
                            </span>
                          )}
                        </div>

                        {/* Bottom left recently played badge */}
                        {isRecentlyPlayed && (
                          <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider bg-[#08090D]/85 text-[#ffb4a2] border border-[#FF5C39]/45 backdrop-blur-md">
                              <Clock className="w-2.5 h-2.5 text-[#FF5C39]" />
                              <span>Recently Played</span>
                            </span>
                          </div>
                        )}

                        {/* Top right actions */}
                        <div className="absolute top-3 right-3 flex items-center gap-1.5">
                          {game.screenshots.length > 0 && (
                            <button
                              type="button"
                              data-cursor="view"
                              onClick={() => onOpenGallery(game.id)}
                              title={`Open ${game.screenshots.length} game image(s)`}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-black/70 hover:bg-black/90 border border-white/15 text-[11px] font-mono text-slate-200 backdrop-blur-md transition-colors cursor-pointer"
                            >
                              <Images className="w-3 h-3 text-cyan-400" />
                              <span>{game.screenshots.length}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            data-cursor="button"
                            onClick={() => onToggleFavorite(game.id)}
                            aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
                            className="p-1.5 rounded-lg bg-black/70 hover:bg-black/90 border border-white/15 backdrop-blur-md transition-transform hover:scale-110 cursor-pointer"
                          >
                            <Heart
                              className={`w-3.5 h-3.5 transition-colors ${
                                isFav ? 'fill-[#FF5C39] text-[#FF5C39]' : 'text-slate-300'
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {/* Card Content */}
                      <div className="relative z-10 p-5 flex-1 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-xl font-bold text-white tracking-tight group-hover:text-cyan-300 transition-colors">
                              {game.title}
                            </h3>
                            {typeof game.githubStars === 'number' && (
                              <span className="inline-flex items-center gap-1 text-xs font-mono text-amber-300 shrink-0">
                                <Star className="w-3.5 h-3.5 fill-amber-300" />
                                {game.githubStars}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono text-cyan-400/90 mt-0.5">
                            {game.tagline}
                          </p>
                          <p
                            className={`text-sm text-slate-400 mt-2.5 leading-relaxed ${
                              viewMode === 'compact' ? 'line-clamp-2' : 'line-clamp-3'
                            }`}
                          >
                            {game.description}
                          </p>
                        </div>

                        <div className="space-y-3">
                          {(game.difficulty || game.estimatedSession) && (
                            <div className="flex flex-wrap items-center gap-1.5">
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
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono bg-white/[0.04] border border-white/[0.08] text-slate-300">
                                  <Timer className="w-2.5 h-2.5 text-cyan-400" />
                                  <span>{game.estimatedSession}</span>
                                </span>
                              )}
                            </div>
                          )}

                          {/* Reveal controls detail cleanly on hover */}
                          <div className="text-[11px] font-mono text-slate-400/80 group-hover:text-cyan-200/90 transition-colors truncate">
                            Controls: <span className="text-slate-300">{game.controls}</span>
                          </div>

                          {/* Tech chips */}
                          <div className="flex flex-wrap gap-1.5">
                            {game.techStack.slice(0, 3).map((tech) => (
                              <span
                                key={tech}
                                className="px-2 py-0.5 rounded-md text-[11px] font-mono bg-white/[0.04] border border-white/[0.07] text-slate-300 group-hover:border-cyan-400/25 transition-colors"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>

                          {/* Actions */}
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.07]">
                            <Magnetic strength={0.22} className="flex-1 min-w-[120px]">
                              <button
                                type="button"
                                data-cursor="play"
                                onClick={() => onPlayGame(game)}
                                className="magnetic-btn w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs transition-all cursor-pointer group/btn"
                              >
                                <Play className="w-3.5 h-3.5 fill-current group-hover/btn:scale-110 transition-transform" />
                                <span>{game.isBuiltInDemo ? 'Play Game' : 'Launch Live'}</span>
                              </button>
                            </Magnetic>

                            {!game.isBuiltInDemo && (
                              <a
                                href={game.deployUrl}
                                data-cursor="link"
                                target="_blank"
                                rel="noreferrer"
                                title="Open live GitHub Pages deployment in new tab"
                                className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-slate-200 hover:text-cyan-300 transition-colors"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            )}

                            {game.repoUrl && (
                              <a
                                href={game.repoUrl}
                                data-cursor="link"
                                target="_blank"
                                rel="noreferrer"
                                title="View GitHub repository"
                                className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-slate-200 hover:text-cyan-300 transition-colors"
                              >
                                <Github className="w-4 h-4" />
                              </a>
                            )}

                            <button
                              type="button"
                              data-cursor="button"
                              onClick={() => handleCopy(game)}
                              title="Copy game link"
                              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-slate-300 hover:text-white transition-colors cursor-pointer"
                            >
                              {copiedId === game.id ? (
                                <Check className="w-4 h-4 text-lime-400" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>

                            {game.source !== 'curated' && (
                              <button
                                type="button"
                                data-cursor="button"
                                onClick={() => onRemoveCustomGame(game.id)}
                                title="Remove imported/custom game"
                                className="p-2 rounded-xl bg-white/[0.04] hover:bg-red-500/20 border border-white/[0.08] hover:border-red-400/40 text-slate-400 hover:text-red-300 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </TiltSpotlightCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </section>
  );
}
