import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Github, Heart, RotateCcw, X } from 'lucide-react';
import type { GameItem } from '../types/game';
import { Magnetic } from './InteractivePrimitives';

interface ArcadePlayerModalProps {
  game: GameItem | null;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (gameId: string) => void;
}

export function ArcadePlayerModal({
  game,
  isFavorite,
  onClose,
  onToggleFavorite,
}: ArcadePlayerModalProps) {
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!game) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game, onClose]);

  return (
    <AnimatePresence>
      {game && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={`Playing ${game.title}`}
          className="fixed inset-0 z-50 bg-[#05060A]/90 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            className="w-full max-w-6xl h-[86vh] rounded-2xl bg-[#0B0E17] border border-white/[0.12] shadow-[0_30px_100px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden"
          >
            {/* Arcade Top Bar */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#0E121E]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-lime-400 animate-pulse shrink-0" />
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-white text-base sm:text-lg truncate">
                    {game.title}
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400 truncate">
                    Controls: {game.controls}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Magnetic strength={0.22}>
                  <button
                    type="button"
                    data-cursor="button"
                    onClick={() => onToggleFavorite(game.id)}
                    className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-slate-200 cursor-pointer"
                    title="Toggle favorite"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isFavorite ? 'fill-[#FF5C39] text-[#FF5C39]' : 'text-slate-300'
                      }`}
                    />
                  </button>
                </Magnetic>

                <Magnetic strength={0.22}>
                  <button
                    type="button"
                    data-cursor="button"
                    onClick={() => setReloadKey((k) => k + 1)}
                    className="magnetic-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-xs font-medium text-slate-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Restart</span>
                  </button>
                </Magnetic>

                <a
                  href={game.deployUrl}
                  data-cursor="link"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-400/35 text-xs font-medium text-cyan-300"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in New Tab</span>
                </a>

                {game.repoUrl && (
                  <a
                    href={game.repoUrl}
                    data-cursor="link"
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-slate-200"
                    title="View GitHub repository"
                  >
                    <Github className="w-4 h-4" />
                  </a>
                )}

                <button
                  type="button"
                  data-cursor="button"
                  onClick={onClose}
                  aria-label="Close arcade frame"
                  className="p-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] border border-white/[0.12] text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Game Iframe */}
            <div className="relative flex-1 bg-black">
              <iframe
                key={`${game.id}-${reloadKey}`}
                src={game.deployUrl}
                title={game.title}
                className="w-full h-full border-0"
                allow="autoplay; fullscreen; gamepad"
              />
            </div>

            {!game.isBuiltInDemo && (
              <div className="px-4 py-2 bg-[#090C12] border-t border-white/[0.06] text-[11px] font-mono text-slate-400 flex items-center justify-between gap-2">
                <span className="truncate">Source: {game.deployUrl}</span>
                <span className="shrink-0 text-slate-500">
                  If an external site blocks embedding, use &ldquo;Open in New Tab&rdquo; above.
                </span>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
