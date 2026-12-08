import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FolderGit2,
  Github,
  Globe,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import type { GameGenre, GameItem, GameScreenshot } from '../types/game';
import {
  fetchGitHubRepos,
  repoToGameItem,
  type DiscoveredGitHubRepo,
} from '../utils/github';
import { Magnetic, TiltSpotlightCard } from './InteractivePrimitives';

interface GitHubSyncSectionProps {
  githubUsername: string;
  onChangeUsername: (name: string) => void;
  existingGames: GameItem[];
  onImportGames: (newGames: GameItem[]) => void;
  onClearCustomGames: () => void;
  onExportJson: () => void;
  onToast: (type: 'success' | 'info' | 'error', message: string) => void;
}

const GENRES: GameGenre[] = [
  'Arcade',
  'Action',
  'Puzzle',
  'Platformer',
  'Rhythm',
  'Strategy',
  'Retro',
  'Indie',
];

const SAMPLE_HANDLES = [
  'DiptarkaSamanta',
  'gabrielecirulli',
  'phaserjs',
  'straker',
] as const;

export function GitHubSyncSection({
  githubUsername,
  onChangeUsername,
  existingGames,
  onImportGames,
  onClearCustomGames,
  onExportJson,
  onToast,
}: GitHubSyncSectionProps) {
  const [activeTab, setActiveTab] = useState<'sync' | 'manual'>('sync');

  // GitHub fetch state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [discovered, setDiscovered] = useState<DiscoveredGitHubRepo[]>([]);
  const [onlyLikelyGames, setOnlyLikelyGames] = useState(true);
  const [hasSearched, setHasSearched] = useState(false);

  // Manual form state
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState<GameGenre>('Arcade');
  const [deployUrl, setDeployUrl] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [controls, setControls] = useState('Keyboard / Mouse');
  const [techInput, setTechInput] = useState('HTML5, Canvas, GitHub Pages');
  const [coverImage, setCoverImage] = useState('');
  const [extraShotUrl, setExtraShotUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const existingIds = new Set(existingGames.map((g) => g.id));
  const customCount = existingGames.filter((g) => g.source !== 'curated').length;
  const trimmedUsername = githubUsername.trim();

  const handleFetchRepos = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const result = await fetchGitHubRepos(trimmedUsername);
      setDiscovered(result.repos);
      setAvatarUrl(result.avatarUrl);
      if (result.repos.length === 0) {
        onToast('info', `No public repositories found for @${trimmedUsername}.`);
      } else {
        onToast(
          'success',
          `Found ${result.repos.length} repositories on @${trimmedUsername}.`
        );
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach GitHub API.';
      setError(message);
      onToast('error', message);
    } finally {
      setLoading(false);
    }
  };

  const visibleRepos = onlyLikelyGames
    ? discovered.filter((r) => r.looksLikeGame || r.hasLiveDeployment)
    : discovered;

  const handleImportSingle = (repo: DiscoveredGitHubRepo) => {
    const item = repoToGameItem(repo);
    onImportGames([item]);
    onToast('success', `Added "${item.title}" to GameHub!`);
  };

  const handleImportAllVisible = () => {
    const candidates = visibleRepos
      .filter((r) => !existingIds.has(`gh-${r.id}`))
      .map(repoToGameItem);
    if (candidates.length === 0) {
      onToast('info', 'All shown repositories are already in your catalog.');
      return;
    }
    onImportGames(candidates);
    onToast('success', `Imported ${candidates.length} games from GitHub!`);
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverImage(reader.result);
        setFormError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanTitle = title.trim();
    const cleanDeploy = deployUrl.trim();
    const cleanRepo = repoUrl.trim();

    if (!cleanTitle) {
      setFormError('Game title is required.');
      return;
    }
    if (!cleanDeploy || (!/^https?:\/\//i.test(cleanDeploy) && !cleanDeploy.startsWith('./'))) {
      setFormError('Enter a valid live deployment URL starting with https:// or ./');
      return;
    }
    if (cleanRepo && !/^https?:\/\//i.test(cleanRepo)) {
      setFormError('GitHub repository URL must start with https://');
      return;
    }

    const fallbackCover = './images/games/tank-shell-cover.jpg';
    const finalCover = coverImage.trim() || fallbackCover;
    const id = `custom-${Date.now()}`;
    const shots: GameScreenshot[] = [
      {
        id: `${id}-shot-1`,
        url: finalCover,
        caption: `${cleanTitle} — Cover Artwork`,
        tag: 'Key Art',
      },
    ];
    if (extraShotUrl.trim()) {
      shots.push({
        id: `${id}-shot-2`,
        url: extraShotUrl.trim(),
        caption: `${cleanTitle} — Gameplay Capture`,
        tag: 'Gameplay',
      });
    }

    const newGame: GameItem = {
      id,
      slug: cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      title: cleanTitle,
      tagline: tagline.trim() || 'Deployed web game on GitHub',
      description:
        description.trim() ||
        'Playable web game linked into GameHub with live deployment and visual showcase.',
      genre,
      techStack: techInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      deployUrl: cleanDeploy,
      repoUrl: cleanRepo,
      coverImage: finalCover,
      screenshots: shots,
      featured: false,
      isBuiltInDemo: false,
      updatedAt: new Date().toISOString().slice(0, 10),
      controls: controls.trim() || 'Keyboard / Mouse',
      accentColor: '#22D3EE',
      source: 'custom',
    };

    onImportGames([newGame]);
    onToast('success', `Added "${cleanTitle}" and its image(s) to GameHub!`);

    // Reset fields
    setTitle('');
    setDeployUrl('');
    setRepoUrl('');
    setTagline('');
    setDescription('');
    setCoverImage('');
    setExtraShotUrl('');
  };

  return (
    <section id="github-sync" className="py-20 sm:py-24 relative border-t border-white/[0.06]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="rounded-3xl bg-[#0D111B] border border-white/[0.1] p-6 sm:p-10 shadow-[0_24px_80px_rgba(0,0,0,0.5)]"
        >
          {/* Section Header + Tab Switcher */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-white/[0.08]">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
                <Github className="w-4 h-4" />
                <span>GitHub Account Integration & Manager</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Import Your Deployed GitHub Games
              </h2>
              <p className="text-sm text-slate-400 max-w-2xl">
                Connect any GitHub username to auto-discover repositories with GitHub Pages
                deployments, or add custom game links and screenshots directly.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 p-1 rounded-xl bg-black/40 border border-white/[0.08] self-start">
              <button
                type="button"
                data-cursor="button"
                onClick={() => setActiveTab('sync')}
                className={`relative px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'sync' ? 'text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {activeTab === 'sync' && (
                  <motion.span
                    layoutId="syncTabIndicator"
                    className="absolute inset-0 rounded-lg bg-cyan-400"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" />
                  Sync GitHub Account
                </span>
              </button>

              <button
                type="button"
                data-cursor="button"
                onClick={() => setActiveTab('manual')}
                className={`relative px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'manual' ? 'text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {activeTab === 'manual' && (
                  <motion.span
                    layoutId="syncTabIndicator"
                    className="absolute inset-0 rounded-lg bg-cyan-400"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <ImagePlus className="w-3.5 h-3.5" />
                  Add Game & Images
                </span>
              </button>
            </div>
          </div>

          {/* Tab 1: GitHub API Sync */}
          {activeTab === 'sync' ? (
            <div className="pt-8 space-y-6">
              <div className="space-y-3">
                <form
                  onSubmit={handleFetchRepos}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
                >
                  <div className="relative flex-1">
                    <Github className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={githubUsername}
                      onChange={(e) => onChangeUsername(e.target.value)}
                      placeholder="Enter your GitHub username (e.g. DiptarkaSamanta)"
                      aria-label="GitHub username"
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-[#080B12] border border-white/[0.12] focus:border-cyan-400/60 focus:outline-none text-sm text-white placeholder:text-slate-500 font-mono"
                    />
                  </div>

                  <Magnetic strength={0.22}>
                    <button
                      type="submit"
                      data-cursor="button"
                      disabled={loading}
                      className="magnetic-btn inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-60 text-slate-950 font-bold text-sm transition-all cursor-pointer"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                      <span>{loading ? 'Scanning Repos...' : 'Fetch Deployed Games'}</span>
                    </button>
                  </Magnetic>
                </form>

                {/* Quick Fill Tips Strip */}
                <div className="rounded-xl bg-[#080B12]/80 border border-white/[0.08] px-4 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-cyan-400/10 border border-cyan-400/25 text-[10px] font-mono uppercase tracking-wider text-cyan-300 shrink-0">
                      <Sparkles className="w-3 h-3" />
                      <span>Quick Fill Tips</span>
                    </span>
                    <span className="text-slate-400">
                      Auto-detects Pages &amp; live builds at{' '}
                      <code className="px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] text-cyan-300 font-mono text-[11px]">
                        https://{trimmedUsername || '<username>'}.github.io/&lt;repo&gt;/
                      </code>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-mono text-slate-500 mr-1">
                      Sample handles:
                    </span>
                    {SAMPLE_HANDLES.map((handle) => {
                      const isCurrent =
                        trimmedUsername.toLowerCase() === handle.toLowerCase();
                      return (
                        <button
                          key={handle}
                          type="button"
                          data-cursor="button"
                          onClick={() => {
                            onChangeUsername(handle);
                            setError(null);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors cursor-pointer ${
                            isCurrent
                              ? 'bg-cyan-400/15 text-cyan-300 border-cyan-400/45'
                              : 'bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 hover:text-white border-white/[0.08]'
                          }`}
                        >
                          @{handle}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Toolbar Controls */}
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyLikelyGames}
                    onChange={(e) => setOnlyLikelyGames(e.target.checked)}
                    className="rounded border-white/20 bg-slate-900 accent-cyan-400"
                  />
                  <span>Prioritize GitHub Pages &amp; game repositories</span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-cursor="button"
                    onClick={onExportJson}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-slate-200 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Export Catalog JSON</span>
                  </button>

                  {customCount > 0 && (
                    <button
                      type="button"
                      data-cursor="button"
                      onClick={onClearCustomGames}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-400/30 text-red-300 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Synced ({customCount})</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Error banner */}
              {error && (
                <div className="p-4 rounded-xl bg-[#FF5C39]/10 border border-[#FF5C39]/30 text-sm text-[#ffc2b5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span>{error}</span>
                  <button
                    type="button"
                    data-cursor="button"
                    onClick={() => setActiveTab('manual')}
                    className="px-3 py-1.5 rounded-lg bg-[#FF5C39] hover:bg-[#ff7254] text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                  >
                    Add Manually Instead
                  </button>
                </div>
              )}

              {/* Loading Skeleton */}
              {loading && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2.5 text-xs font-mono text-cyan-300 px-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>
                      Scanning public repositories for @{trimmedUsername || 'username'}...
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[0, 1, 2].map((s) => (
                      <div
                        key={s}
                        className="rounded-2xl bg-[#080B12] border border-white/[0.07] p-4 space-y-4 animate-pulse"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 flex-1">
                              <div className="w-4 h-4 rounded bg-cyan-400/20 shrink-0" />
                              <div className="h-4 w-2/3 rounded bg-white/10" />
                            </div>
                            <div className="h-3.5 w-10 rounded bg-amber-300/15" />
                          </div>
                          <div className="h-3 w-full rounded bg-white/[0.06]" />
                          <div className="h-3 w-4/5 rounded bg-white/[0.05]" />
                          <div className="flex items-center gap-1.5 pt-1">
                            <div className="h-4 w-24 rounded bg-lime-400/10" />
                            <div className="h-4 w-14 rounded bg-white/[0.06]" />
                          </div>
                        </div>
                        <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06]">
                          <div className="h-8 flex-1 rounded-lg bg-cyan-400/15" />
                          <div className="h-8 w-8 rounded-lg bg-white/[0.06]" />
                          <div className="h-8 w-8 rounded-lg bg-white/[0.06]" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Ready-to-Scan Pre-Search Empty State */}
              {!loading && !hasSearched && !error && (
                <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#080B12]/65 p-8 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-400/10 border border-cyan-400/25 flex items-center justify-center mx-auto">
                    <Search className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div className="space-y-1.5 max-w-lg mx-auto">
                    <h3 className="font-display text-base sm:text-lg font-semibold text-white">
                      Ready to scan public GitHub builds
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                      Click <strong className="text-slate-200">Fetch Deployed Games</strong> to
                      inspect public repositories, detect GitHub Pages &amp; custom homepage URLs,
                      and import playable entries straight into your catalog.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                    <Magnetic strength={0.18}>
                      <button
                        type="button"
                        data-cursor="button"
                        onClick={() => void handleFetchRepos()}
                        className="magnetic-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Scan @{trimmedUsername || 'GitHub'}</span>
                      </button>
                    </Magnetic>
                    <button
                      type="button"
                      data-cursor="button"
                      onClick={() => setActiveTab('manual')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-slate-200 text-xs font-medium transition-colors cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Add Game Manually</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Discovered Repos Grid */}
              {!loading && visibleRepos.length > 0 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {avatarUrl && (
                        <img
                          src={avatarUrl}
                          alt={trimmedUsername}
                          className="w-8 h-8 rounded-full border border-cyan-400/40"
                        />
                      )}
                      <span className="text-sm text-slate-300">
                        Showing <strong className="text-white">{visibleRepos.length}</strong>{' '}
                        repositories from{' '}
                        <span className="font-mono text-cyan-400">@{trimmedUsername}</span>
                      </span>
                    </div>

                    <button
                      type="button"
                      data-cursor="button"
                      onClick={handleImportAllVisible}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Import All Shown</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {visibleRepos.map((repo) => {
                      const alreadyAdded = existingIds.has(`gh-${repo.id}`);
                      return (
                        <TiltSpotlightCard
                          key={repo.id}
                          maxTilt={4}
                          cursorMode="explore"
                          className="rounded-2xl bg-[#080B12] border border-white/[0.08] p-4 flex flex-col justify-between gap-4 hover:border-cyan-400/45"
                        >
                          <div className="relative z-10 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <FolderGit2 className="w-4 h-4 text-cyan-400 shrink-0" />
                                <h3 className="font-display font-semibold text-white text-sm truncate">
                                  {repo.name}
                                </h3>
                              </div>
                              <span className="inline-flex items-center gap-1 text-xs font-mono text-amber-300 shrink-0">
                                <Star className="w-3 h-3 fill-amber-300" />
                                {repo.stars}
                              </span>
                            </div>

                            <p className="text-xs text-slate-400 line-clamp-2">
                              {repo.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                                  repo.hasLiveDeployment
                                    ? 'bg-lime-400/15 text-lime-300 border border-lime-400/30'
                                    : 'bg-white/[0.05] text-slate-400 border border-white/10'
                                }`}
                              >
                                {repo.hasLiveDeployment ? 'Pages / Live URL' : 'GitHub Repo'}
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/[0.04] text-slate-300">
                                {repo.language}
                              </span>
                            </div>
                          </div>

                          <div className="relative z-10 flex items-center gap-2 pt-2 border-t border-white/[0.06]">
                            <button
                              type="button"
                              data-cursor="button"
                              disabled={alreadyAdded}
                              onClick={() => handleImportSingle(repo)}
                              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                alreadyAdded
                                  ? 'bg-lime-400/15 text-lime-300 border border-lime-400/25 cursor-default'
                                  : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                              }`}
                            >
                              {alreadyAdded ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>In GameHub</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Add Game</span>
                                </>
                              )}
                            </button>

                            <a
                              href={repo.deployUrl}
                              data-cursor="link"
                              target="_blank"
                              rel="noreferrer"
                              title="Open live URL"
                              className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-slate-300 hover:text-cyan-300 transition-colors"
                            >
                              <Globe className="w-3.5 h-3.5" />
                            </a>

                            <a
                              href={repo.repoUrl}
                              data-cursor="link"
                              target="_blank"
                              rel="noreferrer"
                              title="Open GitHub repo"
                              className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-slate-300 hover:text-cyan-300 transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>
                        </TiltSpotlightCard>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Post-Search Empty State */}
              {!loading && hasSearched && visibleRepos.length === 0 && !error && (
                <div className="p-8 rounded-2xl border border-dashed border-white/[0.12] bg-[#080B12]/70 text-center space-y-4">
                  <FolderGit2 className="w-9 h-9 text-slate-500 mx-auto" />
                  {discovered.length > 0 && onlyLikelyGames ? (
                    <>
                      <div className="space-y-1 max-w-lg mx-auto">
                        <h3 className="font-display text-base font-semibold text-white">
                          No game-tagged or GitHub Pages repos matched
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-400">
                          Found{' '}
                          <strong className="text-slate-200">{discovered.length}</strong>{' '}
                          public repositories on{' '}
                          <span className="font-mono text-cyan-400">@{trimmedUsername}</span>,
                          but none matched the priority filter.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          data-cursor="button"
                          onClick={() => setOnlyLikelyGames(false)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                        >
                          <span>Show All {discovered.length} Repositories</span>
                        </button>
                        <button
                          type="button"
                          data-cursor="button"
                          onClick={() => setActiveTab('manual')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-slate-200 text-xs font-medium transition-colors cursor-pointer"
                        >
                          <ImagePlus className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Add Game &amp; Images</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="space-y-1 max-w-lg mx-auto">
                        <h3 className="font-display text-base font-semibold text-white">
                          No public repositories found for @{trimmedUsername}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-400">
                          Try one of the sample handles above or add a custom game deployment URL
                          directly.
                        </p>
                      </div>
                      <button
                        type="button"
                        data-cursor="button"
                        onClick={() => setActiveTab('manual')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>Add Game &amp; Images</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ) : (
            /* Tab 2: Manual Custom Game + Screenshot Form */
            <form onSubmit={handleManualSubmit} className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">
                    Game Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Neon Space Blaster"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B12] border border-white/[0.12] focus:border-cyan-400/60 focus:outline-none text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">
                    Genre
                  </label>
                  <select
                    value={genre}
                    onChange={(e) => setGenre(e.target.value as GameGenre)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B12] border border-white/[0.12] focus:border-cyan-400/60 focus:outline-none text-sm text-white"
                  >
                    {GENRES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">
                    Deployed Game URL (GitHub Pages) *
                  </label>
                  <input
                    type="text"
                    required
                    value={deployUrl}
                    onChange={(e) => setDeployUrl(e.target.value)}
                    placeholder="https://username.github.io/my-game/"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B12] border border-white/[0.12] focus:border-cyan-400/60 focus:outline-none text-sm text-white font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">
                    GitHub Repository URL
                  </label>
                  <input
                    type="text"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/username/my-game"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B12] border border-white/[0.12] focus:border-cyan-400/60 focus:outline-none text-sm text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">
                    Short Tagline
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Retro arcade wave shooter"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B12] border border-white/[0.12] focus:border-cyan-400/60 focus:outline-none text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">
                    Controls
                  </label>
                  <input
                    type="text"
                    value={controls}
                    onChange={(e) => setControls(e.target.value)}
                    placeholder="WASD + Space"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B12] border border-white/[0.12] focus:border-cyan-400/60 focus:outline-none text-sm text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe gameplay, rules, or highlights..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B12] border border-white/[0.12] focus:border-cyan-400/60 focus:outline-none text-sm text-white resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">
                    Tech Stack (comma separated)
                  </label>
                  <input
                    type="text"
                    value={techInput}
                    onChange={(e) => setTechInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B12] border border-white/[0.12] focus:border-cyan-400/60 focus:outline-none text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-slate-300 mb-1.5">
                    Extra Gameplay Screenshot URL (optional)
                  </label>
                  <input
                    type="text"
                    value={extraShotUrl}
                    onChange={(e) => setExtraShotUrl(e.target.value)}
                    placeholder="https://.../screenshot-2.png"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B12] border border-white/[0.12] focus:border-cyan-400/60 focus:outline-none text-sm text-white"
                  />
                </div>
              </div>

              {/* Cover Image Upload / Preview Panel */}
              <div className="lg:col-span-4 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <label className="block text-xs font-mono text-slate-300">
                    Cover / Screenshot Image URL or Upload
                  </label>
                  <input
                    type="text"
                    value={coverImage}
                    onChange={(e) => setCoverImage(e.target.value)}
                    placeholder="Paste image URL or upload below..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#080B12] border border-white/[0.12] focus:border-cyan-400/60 focus:outline-none text-xs text-white"
                  />

                  <label
                    data-cursor="button"
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-dashed border-cyan-400/40 text-xs font-medium text-cyan-300 cursor-pointer transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Local Game Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileUpload}
                      className="sr-only"
                    />
                  </label>

                  <div
                    data-cursor="view"
                    className="aspect-video rounded-xl overflow-hidden bg-[#080B12] border border-white/[0.1] flex items-center justify-center"
                  >
                    <img
                      src={coverImage.trim() || './images/games/tank-shell-cover.jpg'}
                      alt="Game preview"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                </div>

                {formError && (
                  <p className="text-xs text-[#FF5C39] font-medium">{formError}</p>
                )}

                <Magnetic strength={0.18} className="w-full">
                  <button
                    type="submit"
                    data-cursor="button"
                    className="magnetic-btn w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Game to Arcade & Gallery</span>
                  </button>
                </Magnetic>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </section>
  );
}
