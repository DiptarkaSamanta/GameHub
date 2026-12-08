import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { ArcadePlayerModal } from './components/ArcadePlayerModal';
import {
  CommandPaletteModal,
  type CommandPaletteSectionId,
} from './components/CommandPaletteModal';
import { CustomCursor } from './components/CustomCursor';
import { Footer } from './components/Footer';
import { GalleryLightbox } from './components/GalleryLightbox';
import { GamesLibrarySection } from './components/GamesLibrarySection';
import { GitHubSyncSection } from './components/GitHubSyncSection';
import { HeroSection } from './components/HeroSection';
import {
  ImageGallerySection,
  type GalleryEntry,
} from './components/ImageGallerySection';
import { Navbar, type NavSectionId } from './components/Navbar';
import { SwarmBackground } from './components/SwarmBackground';
import { SwarmBuildOverlay } from './components/SwarmBuildOverlay';
import { ToastContainer } from './components/ToastContainer';
import { DEFAULT_GITHUB_USERNAME, INITIAL_GAMES } from './data/games';
import type { GameItem, ToastMessage } from './types/game';

const STORAGE_KEYS = {
  customGames: 'gamehub_custom_games_v2',
  favorites: 'gamehub_favorites_v2',
  githubUser: 'gamehub_github_username_v1',
  recentlyPlayed: 'gamehub_recent_games_v2',
  fxEnabled: 'gamehub_fx_enabled_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [customGames, setCustomGames] = useState<GameItem[]>(() =>
    loadJson<GameItem[]>(STORAGE_KEYS.customGames, [])
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.favorites, ['mondrian-blocks', 'tank-shell'])
  );
  const [githubUsername, setGithubUsername] = useState<string>(() =>
    loadJson<string>(STORAGE_KEYS.githubUser, DEFAULT_GITHUB_USERNAME)
  );
  const [recentlyPlayedIds, setRecentlyPlayedIds] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.recentlyPlayed, [])
  );
  const [fxEnabled, setFxEnabled] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.fxEnabled, true)
  );

  const [activeSection, setActiveSection] = useState<NavSectionId>('hero');
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [playingGame, setPlayingGame] = useState<GameItem | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [swarmBuildActive, setSwarmBuildActive] = useState<boolean>(true);
  const [lightboxState, setLightboxState] = useState<{
    entries: GalleryEntry[];
    index: number | null;
  }>({ entries: [], index: null });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const games = useMemo(() => {
    const map = new Map<string, GameItem>();
    for (const g of INITIAL_GAMES) map.set(g.id, g);
    for (const g of customGames) map.set(g.id, g);
    return Array.from(map.values());
  }, [customGames]);

  const featuredGames = useMemo(
    () => games.filter((g) => g.featured).concat(games.filter((g) => !g.featured)).slice(0, 4),
    [games]
  );

  const totalScreenshots = useMemo(
    () => games.reduce((sum, g) => sum + Math.max(1, g.screenshots.length), 0),
    [games]
  );

  const syncedCount = useMemo(
    () => games.filter((g) => Boolean(g.repoUrl) || g.deployUrl.includes('github.io')).length,
    [games]
  );

  const genres = useMemo(() => {
    const unique = Array.from(new Set(games.map((g) => g.genre)));
    return ['All', ...unique, 'GitHub Pages', 'Favorites'];
  }, [games]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customGames, JSON.stringify(customGames));
    } catch {
      // Ignore quota errors
    }
  }, [customGames]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
    } catch {
      // Ignore quota errors
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.githubUser, JSON.stringify(githubUsername));
    } catch {
      // Ignore quota errors
    }
  }, [githubUsername]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.recentlyPlayed, JSON.stringify(recentlyPlayedIds));
    } catch {
      // Ignore quota errors
    }
  }, [recentlyPlayedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.fxEnabled, JSON.stringify(fxEnabled));
    } catch {
      // Ignore quota errors
    }
  }, [fxEnabled]);

  // Active nav indicator via IntersectionObserver
  useEffect(() => {
    const sectionIds: NavSectionId[] = ['hero', 'games', 'gallery', 'github-sync'];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id as NavSectionId);
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.01 }
    );

    for (const id of sectionIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const pushToast = useCallback(
    (type: ToastMessage['type'], message: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const handleToggleFx = useCallback(() => {
    setFxEnabled((prev) => {
      const next = !prev;
      pushToast('info', next ? 'Swarm Cursor & FX enabled.' : 'Swarm FX paused.');
      return next;
    });
  }, [pushToast]);

  const handleLaunchGame = useCallback((game: GameItem) => {
    setPlayingGame(game);
    setRecentlyPlayedIds((prev) => [game.id, ...prev.filter((id) => id !== game.id)].slice(0, 6));
  }, []);

  const handleToggleFavorite = useCallback(
    (gameId: string) => {
      setFavorites((prev) => {
        const exists = prev.includes(gameId);
        const next = exists ? prev.filter((id) => id !== gameId) : [...prev, gameId];
        pushToast(
          'info',
          exists ? 'Removed from favorites.' : 'Saved to your favorites!'
        );
        return next;
      });
    },
    [pushToast]
  );

  const handleOpenCommandPalette = useCallback(() => {
    setCommandPaletteOpen(true);
  }, []);

  const handleJumpToSection = useCallback((id: CommandPaletteSectionId) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleJumpToFavorites = useCallback(() => {
    setActiveFilter('Favorites');
    document.getElementById('games')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSelectGenre = useCallback((genre: string) => {
    setActiveFilter(genre);
    document.getElementById('games')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleOpenGalleryForGame = useCallback(
    (gameId?: string) => {
      if (!gameId) {
        document.getElementById('gallery')?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      const target = games.find((g) => g.id === gameId);
      if (!target) return;
      const entries: GalleryEntry[] =
        target.screenshots.length > 0
          ? target.screenshots.map((shot) => ({ screenshot: shot, game: target }))
          : [
              {
                screenshot: {
                  id: `${target.id}-cover`,
                  url: target.coverImage,
                  caption: `${target.title} — Cover Artwork`,
                  tag: 'Key Art',
                },
                game: target,
              },
            ];
      setLightboxState({ entries, index: 0 });
    },
    [games]
  );

  const handleCopyUrl = useCallback(
    async (game: GameItem) => {
      const urlToCopy = game.deployUrl.startsWith('./')
        ? new URL(game.deployUrl, window.location.href).href
        : game.deployUrl;
      try {
        await navigator.clipboard.writeText(urlToCopy);
        pushToast('success', `Copied ${game.title} link to clipboard.`);
      } catch {
        pushToast('info', `Link: ${urlToCopy}`);
      }
    },
    [pushToast]
  );

  const handleImportGames = useCallback((newGames: GameItem[]) => {
    setCustomGames((prev) => {
      const map = new Map(prev.map((g) => [g.id, g]));
      for (const g of newGames) map.set(g.id, g);
      return Array.from(map.values());
    });
  }, []);

  const handleRemoveCustomGame = useCallback(
    (gameId: string) => {
      setCustomGames((prev) => prev.filter((g) => g.id !== gameId));
      pushToast('info', 'Removed game from library.');
    },
    [pushToast]
  );

  const handleClearCustomGames = useCallback(() => {
    setCustomGames([]);
    pushToast('info', 'Cleared synced and custom games.');
  }, [pushToast]);

  const handleExportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(games, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gamehub-catalog.json';
    a.click();
    URL.revokeObjectURL(url);
    pushToast('success', 'Downloaded gamehub-catalog.json');
  }, [games, pushToast]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#08090D] text-[#F4F6FB] flex flex-col relative">
        <SwarmBackground enabled={fxEnabled} />
        <CustomCursor forceEnable={fxEnabled} />

        <Navbar
          activeSection={activeSection}
          favoritesCount={favorites.length}
          genres={genres}
          onSelectGenre={handleSelectGenre}
          onJumpToFavorites={handleJumpToFavorites}
          onFocusSearch={handleOpenCommandPalette}
          fxEnabled={fxEnabled}
          onToggleFx={handleToggleFx}
          swarmBuildActive={swarmBuildActive}
          onToggleSwarmBuild={() => setSwarmBuildActive((prev) => !prev)}
        />

        <main className="relative z-10 flex-1">
          <HeroSection
            featuredGames={featuredGames}
            totalGames={games.length}
            totalScreenshots={totalScreenshots}
            syncedCount={syncedCount}
            favoritesCount={favorites.length}
            onPlayGame={handleLaunchGame}
            onOpenGallery={handleOpenGalleryForGame}
          />

          <GamesLibrarySection
            games={games}
            favorites={favorites}
            recentlyPlayedIds={recentlyPlayedIds}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchInputRef={searchInputRef}
            onToggleFavorite={handleToggleFavorite}
            onPlayGame={handleLaunchGame}
            onOpenGallery={(id) => handleOpenGalleryForGame(id)}
            onCopyUrl={handleCopyUrl}
            onRemoveCustomGame={handleRemoveCustomGame}
            onOpenCommandPalette={handleOpenCommandPalette}
          />

          <ImageGallerySection
            games={games}
            onInspectShot={(entries, index) => setLightboxState({ entries, index })}
            onPlayGame={handleLaunchGame}
          />

          <GitHubSyncSection
            githubUsername={githubUsername}
            onChangeUsername={setGithubUsername}
            existingGames={games}
            onImportGames={handleImportGames}
            onClearCustomGames={handleClearCustomGames}
            onExportJson={handleExportJson}
            onToast={pushToast}
          />
        </main>

        <div className="relative z-10">
          <Footer
            githubUsername={githubUsername}
            totalGames={games.length}
            totalImages={totalScreenshots}
          />
        </div>

        <CommandPaletteModal
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          games={games}
          onPlayGame={handleLaunchGame}
          onOpenGallery={(id) => handleOpenGalleryForGame(id)}
          onSelectGenre={handleSelectGenre}
          onJumpToSection={handleJumpToSection}
        />

        <ArcadePlayerModal
          game={playingGame}
          isFavorite={playingGame ? favorites.includes(playingGame.id) : false}
          onClose={() => setPlayingGame(null)}
          onToggleFavorite={handleToggleFavorite}
        />

        <GalleryLightbox
          entries={lightboxState.entries}
          activeIndex={lightboxState.index}
          onClose={() => setLightboxState({ entries: [], index: null })}
          onChangeIndex={(nextIndex) =>
            setLightboxState((prev) => ({ ...prev, index: nextIndex }))
          }
          onPlayGame={handleLaunchGame}
        />

        <SwarmBuildOverlay
          active={swarmBuildActive}
          onClose={() => setSwarmBuildActive(false)}
        />

        <ToastContainer toasts={toasts} />
      </div>
    </MotionConfig>
  );
}

export default App;
