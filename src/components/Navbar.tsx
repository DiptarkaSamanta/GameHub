import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import {
  ChevronDown,
  Gamepad2,
  Github,
  Heart,
  Menu,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { Magnetic } from './InteractivePrimitives';

export type NavSectionId = 'hero' | 'games' | 'gallery' | 'github-sync';

interface NavbarProps {
  activeSection: NavSectionId;
  favoritesCount: number;
  genres: string[];
  onSelectGenre: (genre: string) => void;
  onJumpToFavorites: () => void;
  onFocusSearch: () => void;
  fxEnabled?: boolean;
  onToggleFx?: () => void;
  swarmBuildActive?: boolean;
  onToggleSwarmBuild?: () => void;
}

const NAV_LINKS: { id: NavSectionId; label: string }[] = [
  { id: 'hero', label: 'Overview' },
  { id: 'games', label: 'Games' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'github-sync', label: 'GitHub Sync' },
];

export function Navbar({
  activeSection,
  favoritesCount,
  genres,
  onSelectGenre,
  onJumpToFavorites,
  onFocusSearch,
  fxEnabled = true,
  onToggleFx,
  swarmBuildActive = false,
  onToggleSwarmBuild,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [genreMenuOpen, setGenreMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onFocusSearch();
      }
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setGenreMenuOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        e.target instanceof Node &&
        !dropdownRef.current.contains(e.target)
      ) {
        setGenreMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [onFocusSearch]);

  const scrollTo = (id: NavSectionId) => {
    setMobileOpen(false);
    setGenreMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-[#08090D]/85 backdrop-blur-xl border-b border-white/[0.08] shadow-[0_12px_40px_rgba(0,0,0,0.45)]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      {/* Top scroll progress indicator */}
      <motion.div
        style={{ scaleX }}
        className="h-[2px] origin-left bg-gradient-to-r from-cyan-400 via-sky-400 to-[#FF5C39]"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Magnetic strength={0.18}>
          <a
            href="#hero"
            data-cursor="link"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('hero');
            }}
            className="flex items-center gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-lg"
          >
            <span className="w-9 h-9 rounded-xl bg-[#111522] border border-cyan-400/30 flex items-center justify-center shadow-[0_0_20px_rgba(34,211,238,0.18)] group-hover:border-cyan-400/70 group-hover:scale-105 transition-all">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="2.5"
                  y="4.5"
                  width="19"
                  height="15"
                  rx="4.5"
                  stroke="#22D3EE"
                  strokeWidth="1.8"
                />
                <path
                  d="M8.5 9.5V14.5M6 12H11"
                  stroke="#22D3EE"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle cx="15.5" cy="10.5" r="1.3" fill="#FF5C39" />
                <circle cx="17.8" cy="13.5" r="1.3" fill="#A3E635" />
              </svg>
            </span>
            <span className="font-display font-bold text-lg tracking-tight text-white">
              Game<span className="text-cyan-400 group-hover:text-cyan-300 transition-colors">Hub</span>
            </span>
          </a>
        </Magnetic>

        {/* Desktop Nav Pills + Genres Dropdown */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 p-1 rounded-full bg-white/[0.03] border border-white/[0.07]"
        >
          {NAV_LINKS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-cursor="button"
                onClick={() => scrollTo(item.id)}
                className={`relative px-4 py-1.5 text-sm font-medium rounded-full transition-colors cursor-pointer group ${
                  active ? 'text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.35)]"
                  />
                )}
                <span
                  data-active={!active ? 'false' : undefined}
                  className={`relative z-10 ${!active ? 'nav-underline' : ''}`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}

          {/* Smooth Dropdown Menu */}
          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={() => setGenreMenuOpen(true)}
            onMouseLeave={() => setGenreMenuOpen(false)}
          >
            <button
              type="button"
              data-cursor="button"
              aria-expanded={genreMenuOpen}
              onClick={() => setGenreMenuOpen((o) => !o)}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 text-sm font-medium rounded-full text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <span className="nav-underline" data-active={genreMenuOpen ? 'true' : 'false'}>
                Genres
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  genreMenuOpen ? 'rotate-180 text-cyan-400' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {genreMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 top-full mt-2 w-52 rounded-2xl bg-[#0D111C]/95 backdrop-blur-2xl border border-white/[0.11] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.7)]"
                >
                  <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Gamepad2 className="w-3 h-3 text-cyan-400" />
                    <span>Jump to Category</span>
                  </div>
                  <div className="grid grid-cols-1 gap-0.5 mt-1">
                    {genres.map((g) => (
                      <button
                        key={g}
                        type="button"
                        data-cursor="button"
                        onClick={() => {
                          setGenreMenuOpen(false);
                          onSelectGenre(g);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:text-white hover:bg-cyan-400/15 hover:translate-x-1 transition-all flex items-center justify-between cursor-pointer"
                      >
                        <span>{g}</span>
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400/60" />
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Magnetic strength={0.22}>
            <button
              type="button"
              data-cursor="button"
              onClick={onFocusSearch}
              title="Search games (Ctrl+K)"
              className="magnetic-btn hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs text-slate-300 transition-colors cursor-pointer group"
            >
              <Search className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-110 transition-transform" />
              <span>Search</span>
              <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/40 border border-white/10 text-slate-400">
                Ctrl K
              </kbd>
            </button>
          </Magnetic>

          <Magnetic strength={0.25}>
            <button
              type="button"
              data-cursor="button"
              onClick={onJumpToFavorites}
              aria-label={`View ${favoritesCount} favorite games`}
              className="magnetic-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-medium text-slate-200 transition-colors cursor-pointer group"
            >
              <Heart
                className={`w-3.5 h-3.5 group-hover:scale-110 transition-transform ${
                  favoritesCount > 0 ? 'fill-[#FF5C39] text-[#FF5C39]' : 'text-slate-400'
                }`}
              />
              <span className="font-mono tabular-nums">{favoritesCount}</span>
            </button>
          </Magnetic>

          {onToggleFx && (
            <Magnetic strength={0.24}>
              <button
                type="button"
                data-cursor="button"
                onClick={onToggleFx}
                aria-pressed={fxEnabled}
                aria-label={fxEnabled ? 'Disable swarm cursor FX' : 'Enable swarm cursor FX'}
                title={fxEnabled ? 'Swarm Cursor FX: Active' : 'Swarm Cursor FX: Paused'}
                className={`magnetic-btn hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer group ${
                  fxEnabled
                    ? 'bg-cyan-400/12 hover:bg-cyan-400/20 border-cyan-400/45 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.28)]'
                    : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles
                  className={`w-3.5 h-3.5 transition-transform group-hover:scale-110 ${
                    fxEnabled
                      ? 'text-cyan-300 drop-shadow-[0_0_6px_rgba(34,211,238,0.85)]'
                      : 'text-slate-400'
                  }`}
                />
                <span className="font-mono tracking-wide">FX</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${
                    fxEnabled
                      ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]'
                      : 'bg-slate-600'
                  }`}
                />
              </button>
            </Magnetic>
          )}

          {onToggleSwarmBuild && (
            <Magnetic strength={0.22}>
              <button
                type="button"
                data-cursor="button"
                onClick={onToggleSwarmBuild}
                aria-pressed={swarmBuildActive}
                title="Watch 52-agent live Swarm Build reconstruction"
                className={`magnetic-btn hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                  swarmBuildActive
                    ? 'bg-sky-400/15 border-sky-400/50 text-sky-200 shadow-[0_0_18px_rgba(56,189,248,0.28)]'
                    : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/[0.08] text-slate-300 hover:text-white'
                }`}
              >
                <span className="flex items-center -space-x-1">
                  <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
                  <span className="w-2 h-2 rounded-full bg-[#FB923C]" />
                  <span className="w-2 h-2 rounded-full bg-[#4ADE80]" />
                </span>
                <span className="font-mono">Swarm Build</span>
              </button>
            </Magnetic>
          )}

          <Magnetic strength={0.24}>
            <button
              type="button"
              data-cursor="button"
              onClick={() => scrollTo('github-sync')}
              className="magnetic-btn hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-xs transition-all shadow-[0_0_24px_rgba(34,211,238,0.25)] cursor-pointer group"
            >
              <Github className="w-3.5 h-3.5 group-hover:rotate-6 transition-transform" />
              <span>Sync GitHub</span>
            </button>
          </Magnetic>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 rounded-lg bg-white/[0.05] border border-white/[0.08] text-slate-200 hover:text-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="md:hidden overflow-hidden bg-[#0D1018]/95 backdrop-blur-2xl border-b border-white/[0.08]"
          >
            <div className="px-4 py-4 flex flex-col gap-2">
              {NAV_LINKS.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollTo(item.id)}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center justify-between cursor-pointer ${
                      active
                        ? 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/30'
                        : 'text-slate-300 hover:bg-white/[0.05]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active && <Sparkles className="w-3.5 h-3.5 text-cyan-400" />}
                  </button>
                );
              })}
              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/[0.06]">
                {genres.slice(0, 6).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onSelectGenre(g);
                    }}
                    className="px-3 py-1 rounded-full text-xs bg-white/[0.04] border border-white/[0.08] text-slate-300"
                  >
                    {g}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onFocusSearch();
                }}
                className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/[0.05] flex items-center gap-2 cursor-pointer"
              >
                <Search className="w-4 h-4 text-cyan-400" />
                <span>Search Games</span>
              </button>

              {onToggleFx && (
                <button
                  type="button"
                  data-cursor="button"
                  aria-pressed={fxEnabled}
                  onClick={onToggleFx}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center justify-between cursor-pointer border ${
                    fxEnabled
                      ? 'bg-cyan-400/12 text-cyan-300 border-cyan-400/35 shadow-[0_0_16px_rgba(34,211,238,0.16)]'
                      : 'bg-white/[0.03] text-slate-300 border-white/[0.06] hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Sparkles
                      className={`w-4 h-4 ${
                        fxEnabled ? 'text-cyan-400' : 'text-slate-400'
                      }`}
                    />
                    <span>Swarm Cursor FX</span>
                  </span>
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      fxEnabled
                        ? 'bg-cyan-400/20 text-cyan-200 border-cyan-400/40'
                        : 'bg-white/[0.04] text-slate-400 border-white/10'
                    }`}
                  >
                    {fxEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              )}

              {onToggleSwarmBuild && (
                <button
                  type="button"
                  data-cursor="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onToggleSwarmBuild();
                  }}
                  className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium bg-sky-400/12 text-sky-200 border border-sky-400/30 flex items-center justify-between cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span className="flex items-center -space-x-1">
                      <span className="w-2 h-2 rounded-full bg-[#38BDF8]" />
                      <span className="w-2 h-2 rounded-full bg-[#FB923C]" />
                      <span className="w-2 h-2 rounded-full bg-[#4ADE80]" />
                    </span>
                    <span>Swarm Build Mode</span>
                  </span>
                  <span className="font-mono text-[10px] uppercase">
                    {swarmBuildActive ? 'ACTIVE' : 'RUN'}
                  </span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
