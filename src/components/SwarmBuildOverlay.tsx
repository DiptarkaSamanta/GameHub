import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';

interface SwarmBuildOverlayProps {
  active: boolean;
  onClose: () => void;
}

type LayerKind = 'image' | 'text' | 'card' | 'control';
type CursorVariant = 'arrow' | 'crosshair' | 'ibeam';

interface ScannedLayer {
  id: number;
  el: HTMLElement;
  kind: LayerKind;
  left: number;
  top: number;
  width: number;
  height: number;
  hasText: boolean;
}

interface AgentSpec {
  id: number;
  initial: string;
  color: string;
  variant: CursorVariant;
}

const AGENT_COUNT = 52;
const ACTIVE_WINDOW = 7;
const AGENT_COLORS = [
  '#38BDF8',
  '#FB923C',
  '#4ADE80',
  '#F472B6',
  '#FACC15',
  '#C084FC',
  '#22D3EE',
];
const AGENT_INITIALS = ['B', 'T', 'K', 'E', 'J', 'A', 'M', 'R', 'S', 'D', 'V', 'N'];

const AGENTS: AgentSpec[] = Array.from({ length: AGENT_COUNT }, (_, i) => ({
  id: i,
  initial: AGENT_INITIALS[i % AGENT_INITIALS.length],
  color: AGENT_COLORS[i % AGENT_COLORS.length],
  variant: i % 5 === 0 ? 'crosshair' : i % 4 === 0 ? 'ibeam' : 'arrow',
}));

function classifyElement(el: HTMLElement): LayerKind {
  const tag = el.tagName;
  if (tag === 'IMG') return 'image';
  if (
    tag === 'BUTTON' ||
    tag === 'A' ||
    tag === 'INPUT' ||
    tag === 'SELECT' ||
    tag === 'TEXTAREA'
  ) {
    return 'control';
  }
  if (el.classList.contains('spotlight-card') || tag === 'FIGURE' || tag === 'ARTICLE') {
    return 'card';
  }
  return 'text';
}

function scanDomLayers(): ScannedLayer[] {
  const root = document.querySelector('main');
  if (!root) return [];

  const selector = [
    'h1',
    'h2',
    'h3',
    'p',
    'figcaption',
    'img',
    'button',
    'a',
    'input',
    'select',
    'textarea',
    '.spotlight-card',
  ].join(',');

  const nodes = Array.from(root.querySelectorAll<HTMLElement>(selector));
  const seenKeys = new Set<string>();
  const layers: ScannedLayer[] = [];

  for (const el of nodes) {
    if (el.closest('[role="dialog"]')) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) continue;

    const top = Math.round(rect.top + window.scrollY);
    const left = Math.round(rect.left + window.scrollX);
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);

    const key = `${Math.round(left / 8)}:${Math.round(top / 8)}:${Math.round(
      width / 12
    )}:${Math.round(height / 12)}:${el.tagName}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const kind = classifyElement(el);
    const hasText = kind === 'text' && (el.textContent?.trim().length || 0) > 0;

    layers.push({
      id: layers.length,
      el,
      kind,
      left,
      top,
      width,
      height,
      hasText,
    });
  }

  layers.sort((a, b) => a.top - b.top || a.left - b.left);
  layers.forEach((l, idx) => {
    l.id = idx;
  });

  return layers;
}

export function SwarmBuildOverlay({ active, onClose }: SwarmBuildOverlayProps) {
  const [layers, setLayers] = useState<ScannedLayer[]>([]);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState<1 | 2 | 4>(1);
  const [paused, setPaused] = useState(false);
  const [tour, setTour] = useState(true);
  const [soundOn, setSoundOn] = useState(false);

  const agentRefs = useRef<(HTMLDivElement | null)[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastTickLayerRef = useRef<number>(-1);
  const lastScrollTimeRef = useRef<number>(0);

  // Refs synced for smooth 60fps cursor loop without restarting on progress updates
  const layersRef = useRef<ScannedLayer[]>([]);
  const progressRef = useRef(0);
  const speedRef = useRef<1 | 2 | 4>(1);
  layersRef.current = layers;
  progressRef.current = progress;
  speedRef.current = speed;

  const playSoftTick = useCallback(
    (kind: LayerKind) => {
      if (!soundOn) return;
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new Ctx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') void ctx.resume();

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = kind === 'image' ? 'triangle' : 'sine';
        osc.frequency.value =
          kind === 'image'
            ? 520
            : kind === 'card'
            ? 380
            : kind === 'control'
            ? 660
            : 440;
        gain.gain.setValueAtTime(0.025, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.045);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
      } catch {
        // Ignore browser audio restrictions
      }
    },
    [soundOn]
  );

  const resetLayerStyles = useCallback((list: ScannedLayer[]) => {
    for (const layer of list) {
      layer.el.style.opacity = '';
      layer.el.style.clipPath = '';
      layer.el.style.transition = '';
    }
  }, []);

  // Scan DOM when activated
  useEffect(() => {
    if (!active) return;

    window.scrollTo({ top: 0, behavior: 'auto' });

    const timer = window.setTimeout(() => {
      const scanned = scanDomLayers();
      setLayers(scanned);
      setProgress(0);
      setPaused(false);
      lastTickLayerRef.current = -1;
    }, 90);

    return () => {
      window.clearTimeout(timer);
    };
  }, [active]);

  // Cleanup inline styles when deactivated/unmounted
  useEffect(() => {
    if (!active && layers.length > 0) {
      resetLayerStyles(layers);
      setLayers([]);
    }
    return () => {
      if (layers.length > 0) resetLayerStyles(layers);
    };
  }, [active, layers, resetLayerStyles]);

  // Re-measure on resize
  useEffect(() => {
    if (!active || layers.length === 0) return;

    const handleResize = () => {
      setLayers((prev) =>
        prev.map((layer) => {
          const rect = layer.el.getBoundingClientRect();
          return {
            ...layer,
            left: Math.round(rect.left + window.scrollX),
            top: Math.round(rect.top + window.scrollY),
            width: Math.round(rect.width),
            height: Math.round(rect.height),
          };
        })
      );
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [active, layers.length]);

  // Advance timeline smoothly past layers.length + ACTIVE_WINDOW so final layers finish cleanly
  useEffect(() => {
    if (!active || layers.length === 0 || paused) return;

    const maxProgress = layers.length + ACTIVE_WINDOW;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      setProgress((prev) => {
        if (prev >= maxProgress) return prev;
        const rate = 13 * speedRef.current;
        return Math.min(maxProgress, prev + rate * dt);
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [active, layers.length, paused]);

  // Apply live reveal styles + Tour auto-scroll
  useEffect(() => {
    if (!active || layers.length === 0) return;

    const head = Math.floor(progress);
    if (head !== lastTickLayerRef.current && head >= 0 && head < layers.length) {
      lastTickLayerRef.current = head;
      if (layers[head]) playSoftTick(layers[head].kind);
    }

    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];
      const delta = progress - i;

      if (delta <= 0) {
        layer.el.style.opacity = layer.kind === 'card' ? '0.25' : '0';
        layer.el.style.clipPath = '';
      } else if (delta < ACTIVE_WINDOW) {
        const pct = Math.min(1, delta / (ACTIVE_WINDOW * 0.72));
        if (layer.kind === 'text' && layer.hasText) {
          layer.el.style.opacity = '1';
          layer.el.style.clipPath = `inset(0 ${(100 - pct * 100).toFixed(1)}% 0 0)`;
        } else if (layer.kind === 'image') {
          layer.el.style.opacity = pct > 0.7 ? String((pct - 0.7) / 0.3) : '0';
          layer.el.style.clipPath = '';
        } else {
          layer.el.style.opacity = String(0.28 + pct * 0.72);
          layer.el.style.clipPath = '';
        }
      } else {
        layer.el.style.opacity = '';
        layer.el.style.clipPath = '';
      }
    }

    if (tour && !paused && head < layers.length) {
      const now = performance.now();
      if (now - lastScrollTimeRef.current > 240) {
        const targetLayer = layers[Math.min(layers.length - 1, head + 2)];
        const desiredY = Math.max(0, targetLayer.top - window.innerHeight * 0.36);
        if (Math.abs(window.scrollY - desiredY) > 95) {
          lastScrollTimeRef.current = now;
          window.scrollTo({ top: desiredY, behavior: 'smooth' });
        }
      }
    }
  }, [active, layers, progress, tour, paused, playSoftTick]);

  // Continuous 60fps multiplayer swarm cursor simulation (no reset on progress change)
  useEffect(() => {
    if (!active || layers.length === 0) return;

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    const state = AGENTS.map((_, idx) => ({
      x: (idx * 97) % vw,
      y: (idx * 61) % vh,
      vx: 0,
      vy: 0,
      seed: idx * 1.37,
    }));

    const onResize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let time = 0;

    const animateCursors = () => {
      time += 0.016 * speedRef.current;
      const curLayers = layersRef.current;
      const curProgress = progressRef.current;
      const scrollY = window.scrollY;
      const scrollX = window.scrollX;
      const head = Math.floor(curProgress);

      const activeBatch: ScannedLayer[] = [];
      for (
        let i = Math.max(0, head - 6);
        i < Math.min(curLayers.length, head + 18);
        i++
      ) {
        activeBatch.push(curLayers[i]);
      }

      for (let i = 0; i < AGENTS.length; i++) {
        const agent = AGENTS[i];
        const s = state[i];

        let goalX = vw * 0.5;
        let goalY = vh * 0.5;

        if (activeBatch.length > 0 && i < 28) {
          const target = activeBatch[i % activeBatch.length];
          const localTop = target.top - scrollY;
          const localLeft = target.left - scrollX;

          if (agent.variant === 'ibeam' && target.hasText) {
            const pct = Math.max(
              0.08,
              Math.min(0.95, (curProgress - target.id) / (ACTIVE_WINDOW * 0.72))
            );
            goalX = localLeft + target.width * pct;
            goalY = localTop + target.height * 0.5;
          } else if (agent.variant === 'crosshair') {
            goalX = localLeft + target.width;
            goalY = localTop + target.height;
          } else {
            goalX =
              localLeft +
              (Math.sin(time * 2.1 + s.seed) * 0.5 + 0.5) * target.width;
            goalY =
              localTop +
              (Math.cos(time * 1.8 + s.seed) * 0.5 + 0.5) * target.height;
          }
        } else {
          goalX =
            vw * (0.1 + 0.8 * (0.5 + 0.5 * Math.sin(time * 0.72 + s.seed)));
          goalY =
            vh *
            (0.12 + 0.74 * (0.5 + 0.5 * Math.cos(time * 0.58 + s.seed * 1.4)));
        }

        goalX = Math.max(16, Math.min(vw - 24, goalX));
        goalY = Math.max(16, Math.min(vh - 78, goalY));

        const spring = i < 16 ? 0.14 : 0.075;
        s.vx = (s.vx + (goalX - s.x) * spring) * 0.74;
        s.vy = (s.vy + (goalY - s.y) * spring) * 0.74;
        s.x += s.vx;
        s.y += s.vy;

        const node = agentRefs.current[i];
        if (node) {
          node.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(
            1
          )}px, 0)`;
        }
      }

      rafId = requestAnimationFrame(animateCursors);
    };

    rafId = requestAnimationFrame(animateCursors);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [active, layers.length]);

  const activeBoxes = useMemo(() => {
    if (!active || layers.length === 0) return [];
    const out: { layer: ScannedLayer; pct: number; isPlaceholder: boolean }[] = [];

    for (let i = 0; i < layers.length; i++) {
      const layer = layers[i];
      const delta = progress - i;
      if (delta >= -2 && delta < ACTIVE_WINDOW) {
        const pct = Math.max(0, Math.min(1, delta / (ACTIVE_WINDOW * 0.72)));
        const isPlaceholder = layer.kind === 'image' && pct < 0.7;
        out.push({ layer, pct, isPlaceholder });
      }
    }
    return out;
  }, [active, layers, progress]);

  if (!active) return null;

  const builtCount = Math.min(layers.length, Math.floor(progress));
  const isComplete = layers.length > 0 && progress >= layers.length + ACTIVE_WINDOW - 0.2;

  const handleClose = () => {
    resetLayerStyles(layers);
    onClose();
  };

  const handleReplay = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setProgress(0);
    setPaused(false);
    lastTickLayerRef.current = -1;
  };

  const cycleSpeed = () => {
    setSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1));
  };

  return (
    <>
      {/* Layer Bounding Boxes & Wireframes Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-[9000]"
      >
        {activeBoxes.map(({ layer, pct, isPlaceholder }) => {
          const w =
            layer.kind === 'image' && pct < 0.35
              ? Math.max(36, Math.round(layer.width * (0.25 + pct * 2)))
              : layer.width;
          const h =
            layer.kind === 'image' && pct < 0.35
              ? Math.max(28, Math.round(layer.height * (0.25 + pct * 2)))
              : layer.height;

          return (
            <div
              key={layer.id}
              style={{
                left: layer.left,
                top: layer.top,
                width: w,
                height: h,
              }}
              className={`absolute border ${
                isPlaceholder
                  ? 'bg-[#2a2f3d]/90 border-[#38BDF8] shadow-[0_0_24px_rgba(56,189,248,0.25)]'
                  : 'border-[#38BDF8]/90 bg-[#38BDF8]/[0.03]'
              }`}
            >
              {/* Figma-style corner handles */}
              <span className="absolute -top-1 -left-1 w-2 h-2 bg-white border border-[#38BDF8]" />
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-white border border-[#38BDF8]" />
              <span className="absolute -bottom-1 -left-1 w-2 h-2 bg-white border border-[#38BDF8]" />
              <span className="absolute -bottom-1 -right-1 w-2 h-2 bg-white border border-[#38BDF8]" />

              {/* Grey wireframe image placeholder icon */}
              {isPlaceholder && (
                <div className="absolute inset-0 flex items-center justify-center text-slate-400/75">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="3" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <path d="M21 15l-5-5L5 21" />
                  </svg>
                </div>
              )}

              {/* Live typing caret */}
              {layer.kind === 'text' && layer.hasText && pct > 0 && pct < 0.96 && (
                <span
                  style={{ left: `${Math.round(pct * 100)}%` }}
                  className="absolute top-0 bottom-0 w-[2px] bg-[#FACC15] shadow-[0_0_10px_#FACC15]"
                />
              )}

              {/* Blue dimension pill */}
              <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#0284C7] text-white font-mono text-[10px] leading-none whitespace-nowrap shadow">
                {w} × {h}
              </span>
            </div>
          );
        })}
      </div>

      {/* 52 Colored Multiplayer Agent Cursors */}
      {!isComplete && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[9400] overflow-hidden"
        >
          {AGENTS.map((agent, i) => (
            <div
              key={agent.id}
              ref={(el) => {
                agentRefs.current[i] = el;
              }}
              className="fixed top-0 left-0 will-change-transform"
            >
              {agent.variant === 'crosshair' ? (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M8 1V15M1 8H15"
                    stroke={agent.color}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <circle cx="8" cy="8" r="2" fill="#fff" />
                </svg>
              ) : agent.variant === 'ibeam' ? (
                <svg width="12" height="18" viewBox="0 0 12 18" fill="none">
                  <path
                    d="M3 2H9M3 16H9M6 2V16"
                    stroke={agent.color}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 18 18"
                  fill="none"
                  className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
                >
                  <path
                    d="M2.5 2L14.5 7.5L8.8 9.6L6.8 15.2L2.5 2Z"
                    fill={agent.color}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Floating Bottom Control Dock */}
      <div className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-[9600] max-w-[95vw]">
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-2.5 sm:gap-3 px-3.5 py-2 rounded-2xl bg-[#141721]/95 backdrop-blur-2xl border border-white/[0.14] shadow-[0_20px_60px_rgba(0,0,0,0.8)] text-xs text-slate-200">
          {/* Overlapping colored agent avatars */}
          <div className="flex items-center -space-x-1.5 shrink-0">
            {AGENTS.slice(0, 5).map((a) => (
              <span
                key={a.id}
                style={{ backgroundColor: a.color }}
                className="w-5 h-5 rounded-full border border-[#141721] text-[10px] font-bold text-slate-950 flex items-center justify-center"
              >
                {a.initial}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px] whitespace-nowrap">
            <span className="font-semibold text-white">{AGENT_COUNT} agents</span>
            <span className="text-slate-500">·</span>
            <span className="tabular-nums text-slate-300">
              <strong className="text-cyan-300">{builtCount}</strong> / {layers.length}{' '}
              layers
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={Math.max(1, layers.length + ACTIVE_WINDOW)}
            value={Math.min(layers.length + ACTIVE_WINDOW, Math.round(progress))}
            aria-label="Scrub swarm build progress"
            onChange={(e) => {
              setPaused(true);
              setProgress(Number(e.target.value));
            }}
            className="w-24 sm:w-28 h-1.5 accent-sky-400 cursor-pointer"
          />

          <button
            type="button"
            data-cursor="button"
            onClick={() => setTour((t) => !t)}
            className={`px-2.5 py-1 rounded-lg font-medium text-[11px] transition-colors cursor-pointer ${
              tour
                ? 'bg-sky-400/20 text-sky-300 border border-sky-400/40'
                : 'bg-white/[0.06] text-slate-300 hover:text-white'
            }`}
          >
            Tour
          </button>

          {isComplete ? (
            <button
              type="button"
              data-cursor="button"
              onClick={handleReplay}
              title="Replay swarm build"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-400 text-slate-950 font-bold text-[11px] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Replay</span>
            </button>
          ) : (
            <button
              type="button"
              data-cursor="button"
              onClick={() => setPaused((p) => !p)}
              title={paused ? 'Resume build' : 'Pause build'}
              className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 cursor-pointer"
            >
              {paused ? (
                <Play className="w-3 h-3 fill-current" />
              ) : (
                <Pause className="w-3 h-3" />
              )}
            </button>
          )}

          <button
            type="button"
            data-cursor="button"
            onClick={cycleSpeed}
            title="Change build speed"
            className="px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] font-mono text-[11px] text-slate-200 cursor-pointer"
          >
            {speed}x
          </button>

          <button
            type="button"
            data-cursor="button"
            onClick={() => setSoundOn((s) => !s)}
            aria-label={soundOn ? 'Mute build sound' : 'Enable build sound'}
            title={soundOn ? 'Build SFX On' : 'Build SFX Off'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              soundOn
                ? 'bg-cyan-400/20 text-cyan-300'
                : 'bg-white/[0.06] hover:bg-white/[0.12] text-slate-400'
            }`}
          >
            {soundOn ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            data-cursor="button"
            onClick={handleClose}
            aria-label="Finish and close Swarm Build overlay"
            title="Finish & close Swarm Build"
            className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.16] text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </>
  );
}
