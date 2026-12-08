import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';

export type CursorMode =
  | 'default'
  | 'button'
  | 'link'
  | 'view'
  | 'drag'
  | 'play'
  | 'explore'
  | 'text'
  | 'hidden';

const SWARM_COUNT = 14;

interface SwarmParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  orbitRadius: number;
  orbitSpeed: number;
  spring: number;
  damping: number;
}

function createSwarm(startX: number, startY: number): SwarmParticle[] {
  return Array.from({ length: SWARM_COUNT }, (_, i) => ({
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    angle: (Math.PI * 2 * i) / SWARM_COUNT,
    orbitRadius: 20 + (i % 3) * 8,
    orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.016 + (i % 4) * 0.005),
    spring: 0.09 + (i % 5) * 0.018,
    damping: 0.74 + (i % 3) * 0.04,
  }));
}

function resolveCursorMode(target: EventTarget | null): CursorMode {
  if (!(target instanceof Element)) return 'default';

  if (target.tagName === 'IFRAME') return 'hidden';

  const explicit = target.closest('[data-cursor]');
  if (explicit) {
    const val = explicit.getAttribute('data-cursor') as CursorMode | null;
    if (val) return val;
  }

  if (target.closest('input, textarea, select, [contenteditable="true"]')) {
    return 'text';
  }
  if (target.closest('button, [role="button"]')) {
    return 'button';
  }
  if (target.closest('a[href]')) {
    return 'link';
  }
  if (target.closest('img')) {
    return 'view';
  }

  return 'default';
}

export function CustomCursor({ forceEnable }: { forceEnable?: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const [mode, setMode] = useState<CursorMode>('default');
  const [pressed, setPressed] = useState(false);

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const ambientRef = useRef<HTMLDivElement>(null);
  const rippleRef = useRef<HTMLDivElement>(null);
  const swarmRefs = useRef<(HTMLDivElement | null)[]>([]);

  const modeRef = useRef<CursorMode>('default');
  const visibleRef = useRef(false);

  useEffect(() => {
    if (forceEnable === false) {
      setEnabled(false);
      document.documentElement.classList.remove('custom-cursor-active');
      return;
    }

    const pointerQuery = window.matchMedia('(any-pointer: fine) and (any-hover: hover)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      const ok =
        forceEnable === true
          ? pointerQuery.matches
          : pointerQuery.matches && !motionQuery.matches;
      setEnabled(ok);
      document.documentElement.classList.toggle('custom-cursor-active', ok);
    };

    evaluate();
    pointerQuery.addEventListener('change', evaluate);
    motionQuery.addEventListener('change', evaluate);

    return () => {
      pointerQuery.removeEventListener('change', evaluate);
      motionQuery.removeEventListener('change', evaluate);
      document.documentElement.classList.remove('custom-cursor-active');
    };
  }, [forceEnable]);

  useEffect(() => {
    if (!enabled) {
      visibleRef.current = false;
      if (modeRef.current !== 'default') {
        modeRef.current = 'default';
        setMode('default');
      }
      setPressed(false);
      return;
    }

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const prevTarget = { x: target.x, y: target.y };
    const dotPos = { x: target.x, y: target.y };
    const ringPos = { x: target.x, y: target.y };
    const ambientPos = { x: target.x, y: target.y };
    const swarm = createSwarm(target.x, target.y);

    let rafId = 0;
    let rippleTimeout = 0;

    const updateVisibility = (show: boolean) => {
      visibleRef.current = show;
      const opacity = show ? '1' : '0';
      if (dotRef.current) dotRef.current.style.opacity = opacity;
      if (ringRef.current) ringRef.current.style.opacity = opacity;
      if (ambientRef.current) ambientRef.current.style.opacity = opacity;
      swarmRefs.current.forEach((node, idx) => {
        if (node) {
          node.style.opacity = show ? String(0.85 - (idx % 4) * 0.14) : '0';
        }
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') {
        updateVisibility(false);
        return;
      }

      target.x = e.clientX;
      target.y = e.clientY;

      const nextMode = resolveCursorMode(e.target);
      if (nextMode !== modeRef.current) {
        modeRef.current = nextMode;
        setMode(nextMode);
      }

      if (nextMode === 'hidden') {
        updateVisibility(false);
      } else if (!visibleRef.current) {
        updateVisibility(true);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      setPressed(true);

      // Radial swarm scatter burst on click
      swarm.forEach((p, idx) => {
        const burstAngle = (Math.PI * 2 * idx) / SWARM_COUNT + Math.random() * 0.3;
        const impulse = 10 + Math.random() * 9;
        p.vx += Math.cos(burstAngle) * impulse;
        p.vy += Math.sin(burstAngle) * impulse;
      });

      if (rippleRef.current && modeRef.current !== 'hidden') {
        const el = rippleRef.current;
        el.style.transition = 'none';
        el.style.opacity = '0.8';
        el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%) scale(0.4)`;
        void el.offsetWidth;
        el.style.transition =
          'transform 420ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease';
        el.style.opacity = '0';
        el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%) scale(2.6)`;
        window.clearTimeout(rippleTimeout);
        rippleTimeout = window.setTimeout(() => {
          if (rippleRef.current) rippleRef.current.style.opacity = '0';
        }, 440);
      }
    };

    const onPointerUp = () => setPressed(false);
    const onMouseLeave = () => updateVisibility(false);
    const onBlur = () => {
      setPressed(false);
      updateVisibility(false);
    };

    const tick = () => {
      const pointerSpeed = Math.hypot(
        target.x - prevTarget.x,
        target.y - prevTarget.y
      );
      prevTarget.x = target.x;
      prevTarget.y = target.y;

      // Primary dot & outer ring interpolation
      dotPos.x += (target.x - dotPos.x) * 0.45;
      dotPos.y += (target.y - dotPos.y) * 0.45;

      ringPos.x += (target.x - ringPos.x) * 0.18;
      ringPos.y += (target.y - ringPos.y) * 0.18;

      ambientPos.x += (target.x - ambientPos.x) * 0.08;
      ambientPos.y += (target.y - ambientPos.y) * 0.08;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${dotPos.x}px, ${dotPos.y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0) translate(-50%, -50%)`;
      }
      if (ambientRef.current) {
        ambientRef.current.style.transform = `translate3d(${ambientPos.x}px, ${ambientPos.y}px, 0) translate(-50%, -50%)`;
      }

      const activeMode = modeRef.current;
      const modeOrbitBoost =
        activeMode === 'view' || activeMode === 'play'
          ? 24
          : activeMode === 'button' || activeMode === 'link'
          ? 12
          : activeMode === 'explore' || activeMode === 'drag'
          ? 26
          : 0;
      const hideSwarm = activeMode === 'text' || activeMode === 'hidden';

      // Spring-orbit swarm simulation around cursor
      for (let i = 0; i < SWARM_COUNT; i++) {
        const p = swarm[i];
        p.angle += p.orbitSpeed + Math.min(0.04, pointerSpeed * 0.0015);

        const dynamicRadius =
          p.orbitRadius + modeOrbitBoost + Math.min(18, pointerSpeed * 0.35);
        const goalX = ringPos.x + Math.cos(p.angle) * dynamicRadius;
        const goalY = ringPos.y + Math.sin(p.angle) * dynamicRadius;

        p.vx = (p.vx + (goalX - p.x) * p.spring) * p.damping;
        p.vy = (p.vy + (goalY - p.y) * p.spring) * p.damping;
        p.x += p.vx;
        p.y += p.vy;

        const node = swarmRefs.current[i];
        if (node) {
          if (hideSwarm || !visibleRef.current) {
            node.style.opacity = '0';
          } else {
            const headingDeg = (Math.atan2(p.vy, p.vx) * 180) / Math.PI;
            node.style.opacity = String(0.82 - (i % 4) * 0.14);
            node.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) rotate(${headingDeg.toFixed(1)}deg)`;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('blur', onBlur);

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(rippleTimeout);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('blur', onBlur);
      visibleRef.current = false;
      modeRef.current = 'default';
    };
  }, [enabled]);

  if (!enabled) return null;

  const isBadgeMode =
    mode === 'view' || mode === 'drag' || mode === 'play' || mode === 'explore';

  const ringDimensions = (() => {
    if (mode === 'view' || mode === 'play') return 'w-[72px] h-[72px]';
    if (mode === 'drag') return 'w-[82px] h-[42px]';
    if (mode === 'explore') return 'w-[84px] h-[38px]';
    if (mode === 'button') return 'w-12 h-12';
    if (mode === 'link') return 'w-11 h-11';
    if (mode === 'text') return 'w-3 h-7';
    return 'w-10 h-10';
  })();

  const ringVisuals = (() => {
    if (mode === 'play') {
      return 'bg-cyan-400/90 border-cyan-200 text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.65)]';
    }
    if (mode === 'view') {
      return 'bg-[#0C101B]/85 border-cyan-400/75 text-white backdrop-blur-md shadow-[0_0_24px_rgba(34,211,238,0.35)]';
    }
    if (mode === 'drag') {
      return 'bg-[#0C101B]/90 border-[#FF5C39]/80 text-white backdrop-blur-md shadow-[0_0_24px_rgba(255,92,57,0.35)]';
    }
    if (mode === 'explore') {
      return 'bg-[#0C101B]/85 border-cyan-400/60 text-cyan-200 backdrop-blur-md shadow-[0_0_24px_rgba(34,211,238,0.28)]';
    }
    if (mode === 'button') {
      return 'bg-cyan-400/12 border-cyan-300/80 shadow-[0_0_24px_rgba(34,211,238,0.35)]';
    }
    if (mode === 'link') {
      return 'bg-[#FF5C39]/12 border-[#FF5C39]/80 text-[#FF5C39] shadow-[0_0_20px_rgba(255,92,57,0.28)]';
    }
    if (mode === 'text') {
      return 'bg-transparent border-transparent';
    }
    return 'bg-transparent border-cyan-400/45 shadow-[0_0_16px_rgba(34,211,238,0.18)]';
  })();

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden">
      {/* Subtle global cursor ambient radial glow */}
      <div
        ref={ambientRef}
        style={{ opacity: 0 }}
        className="fixed top-0 left-0 w-[440px] h-[440px] rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.07)_0%,rgba(255,92,57,0.03)_42%,transparent_72%)] blur-xl transition-opacity duration-300"
      />

      {/* Interactive Swarm Micro-Cursors / Motes */}
      {Array.from({ length: SWARM_COUNT }).map((_, i) => {
        const isArrow = i % 3 === 0;
        const isCyan = i % 3 !== 2;
        return (
          <div
            key={i}
            ref={(el) => {
              swarmRefs.current[i] = el;
            }}
            style={{ opacity: 0 }}
            className="fixed top-0 left-0 will-change-transform"
          >
            {isArrow ? (
              <svg
                width="9"
                height="9"
                viewBox="0 0 10 10"
                fill="none"
                className={
                  isCyan
                    ? 'drop-shadow-[0_0_6px_rgba(34,211,238,0.85)]'
                    : 'drop-shadow-[0_0_6px_rgba(255,92,57,0.85)]'
                }
              >
                <path
                  d="M1 1L9 5L1 9L3 5L1 1Z"
                  fill={isCyan ? '#22D3EE' : '#FF5C39'}
                />
              </svg>
            ) : (
              <div
                className={`rounded-full ${
                  i % 2 === 0 ? 'w-1.5 h-1.5' : 'w-1 h-1'
                } ${
                  isCyan
                    ? 'bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.9)]'
                    : 'bg-[#FF5C39] shadow-[0_0_8px_rgba(255,92,57,0.9)]'
                }`}
              />
            )}
          </div>
        );
      })}

      {/* Click pulse ripple */}
      <div
        ref={rippleRef}
        style={{ opacity: 0 }}
        className="fixed top-0 left-0 w-9 h-9 rounded-full border border-cyan-300/80"
      />

      {/* Outer interpolated contextual ring */}
      <div
        ref={ringRef}
        style={{ opacity: 0 }}
        className={`fixed top-0 left-0 rounded-full border flex items-center justify-center transition-[width,height,background-color,border-color,box-shadow] duration-200 ease-out ${ringDimensions} ${ringVisuals} ${
          pressed ? 'scale-90' : 'scale-100'
        }`}
      >
        {mode === 'view' && (
          <span className="font-mono text-[10px] font-semibold tracking-[0.16em]">
            VIEW
          </span>
        )}
        {mode === 'drag' && (
          <span className="font-mono text-[10px] font-semibold tracking-[0.14em] whitespace-nowrap">
            &lsaquo; DRAG &rsaquo;
          </span>
        )}
        {mode === 'explore' && (
          <span className="font-mono text-[10px] font-semibold tracking-[0.12em]">
            EXPLORE
          </span>
        )}
        {mode === 'play' && (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold tracking-[0.14em]">
            <Play className="w-2.5 h-2.5 fill-current" />
            PLAY
          </span>
        )}
        {mode === 'link' && <ArrowUpRight className="w-3.5 h-3.5" />}
      </div>

      {/* Bigger central glowing blue/cyan main dot (or text I-beam) */}
      <div
        ref={dotRef}
        style={{ opacity: 0 }}
        className={`fixed top-0 left-0 transition-[width,height,border-radius,background-color,transform] duration-150 ${
          mode === 'text'
            ? 'w-[2px] h-5 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.85)]'
            : isBadgeMode
            ? 'w-1 h-1 rounded-full opacity-0 scale-0'
            : mode === 'link'
            ? 'w-3 h-3 rounded-full bg-[#FF5C39] shadow-[0_0_14px_rgba(255,92,57,0.9)]'
            : pressed
            ? 'w-5 h-5 rounded-full bg-white shadow-[0_0_20px_rgba(34,211,238,0.95)]'
            : 'w-3.5 h-3.5 rounded-full bg-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.95)]'
        }`}
      />
    </div>
  );
}
