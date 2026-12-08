import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ExternalLink, Github, Play, X } from 'lucide-react';
import type { GalleryEntry } from './ImageGallerySection';
import type { GameItem } from '../types/game';
import { DraggableHorizontalStrip, Magnetic } from './InteractivePrimitives';

interface GalleryLightboxProps {
  entries: GalleryEntry[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
  onPlayGame: (game: GameItem) => void;
}

export function GalleryLightbox({
  entries,
  activeIndex,
  onClose,
  onChangeIndex,
  onPlayGame,
}: GalleryLightboxProps) {
  const isOpen = activeIndex !== null && entries[activeIndex] !== undefined;
  const activeEntry = isOpen ? entries[activeIndex] : null;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % entries.length);
      }
      if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + entries.length) % entries.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, activeIndex, entries.length, onClose, onChangeIndex]);

  return (
    <AnimatePresence>
      {isOpen && activeEntry && activeIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label="Game image gallery viewer"
          className="fixed inset-0 z-50 bg-[#05060A]/92 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-6"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4 max-w-6xl w-full mx-auto">
            <div className="flex items-center gap-3 min-w-0">
              <span className="px-2.5 py-1 rounded-md text-xs font-mono bg-cyan-400/15 text-cyan-300 border border-cyan-400/30">
                {activeEntry.screenshot.tag}
              </span>
              <div className="min-w-0">
                <h3 className="font-display font-bold text-white truncate">
                  {activeEntry.game.title}
                </h3>
                <p className="text-xs text-slate-400 truncate">
                  {activeEntry.screenshot.caption}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Magnetic strength={0.22}>
                <button
                  type="button"
                  data-cursor="play"
                  onClick={() => {
                    onClose();
                    onPlayGame(activeEntry.game);
                  }}
                  className="magnetic-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play Game</span>
                </button>
              </Magnetic>

              {activeEntry.game.repoUrl && (
                <a
                  href={activeEntry.game.repoUrl}
                  data-cursor="link"
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white"
                  title="GitHub repository"
                >
                  <Github className="w-4 h-4" />
                </a>
              )}

              {!activeEntry.game.isBuiltInDemo && (
                <a
                  href={activeEntry.game.deployUrl}
                  data-cursor="link"
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white"
                  title="Open deployment in new tab"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}

              <button
                type="button"
                data-cursor="button"
                onClick={onClose}
                aria-label="Close image viewer"
                className="p-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Center Image Stage */}
          <div className="relative flex-1 flex items-center justify-center my-4 max-w-6xl w-full mx-auto min-h-0">
            {entries.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  onChangeIndex((activeIndex - 1 + entries.length) % entries.length)
                }
                aria-label="Previous image"
                className="absolute left-2 sm:left-4 z-10 p-3 rounded-full bg-black/70 hover:bg-black border border-white/15 text-white backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <motion.img
              key={activeEntry.screenshot.id}
              initial={{ opacity: 0.4, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.22 }}
              src={activeEntry.screenshot.url}
              alt={activeEntry.screenshot.caption}
              className="max-h-full max-w-full rounded-2xl object-contain border border-white/10 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
            />

            {entries.length > 1 && (
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % entries.length)}
                aria-label="Next image"
                className="absolute right-2 sm:right-4 z-10 p-3 rounded-full bg-black/70 hover:bg-black border border-white/15 text-white backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Bottom Filmstrip */}
          {entries.length > 1 && (
            <DraggableHorizontalStrip className="max-w-4xl w-full mx-auto pb-1">
              <div className="flex items-center gap-2 w-max mx-auto">
                {entries.map((item, idx) => {
                  const selected = idx === activeIndex;
                  return (
                    <button
                      key={`${item.game.id}-${item.screenshot.id}-${idx}`}
                      type="button"
                      data-cursor="view"
                      onClick={() => onChangeIndex(idx)}
                      className={`relative shrink-0 w-20 h-12 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-cyan-400 scale-105 shadow-[0_0_16px_rgba(34,211,238,0.4)]'
                          : 'border-white/10 opacity-55 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={item.screenshot.url}
                        alt={item.game.title}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </DraggableHorizontalStrip>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
