import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

function canUseFinePointer(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(any-pointer: fine) and (any-hover: hover)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

interface MagneticProps {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Adds smooth GPU magnetic pull toward cursor and updates `--spot-x`/`--spot-y`
 * for radial light-following hover glow without React re-renders.
 */
export function Magnetic({ children, className = '', strength = 0.26 }: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !canUseFinePointer()) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    const dx = (relX - rect.width / 2) * strength;
    const dy = (relY - rect.height / 2) * strength;

    el.style.setProperty('--spot-x', `${relX}px`);
    el.style.setProperty('--spot-y', `${relY}px`);
    el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;

    const targetChild = el.firstElementChild as HTMLElement | null;
    if (targetChild) {
      targetChild.style.setProperty('--spot-x', `${relX}px`);
      targetChild.style.setProperty('--spot-y', `${relY}px`);
    }
  };

  const handlePointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'translate3d(0px, 0px, 0)';
  };

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transition: 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`inline-flex ${className}`}
    >
      {children}
    </div>
  );
}

interface TiltSpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  cursorMode?: 'explore' | 'button' | 'view';
}

/**
 * 3D perspective tilt + cursor-following radial spotlight card with zero
 * React state updates during pointer movement.
 */
export function TiltSpotlightCard({
  children,
  className = '',
  maxTilt = 6,
  cursorMode = 'explore',
}: TiltSpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !canUseFinePointer()) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const nx = x / rect.width - 0.5;
    const ny = y / rect.height - 0.5;
    const rx = (-ny * maxTilt * 2).toFixed(2);
    const ry = (nx * maxTilt * 2).toFixed(2);

    el.style.setProperty('--spot-x', `${x}px`);
    el.style.setProperty('--spot-y', `${y}px`);
    el.style.transform = `perspective(1050px) rotateX(${rx}deg) rotateY(${ry}deg) translate3d(0, -3px, 0)`;
  };

  const handlePointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.transform = 'perspective(1050px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)';
  };

  return (
    <div
      ref={ref}
      data-cursor={cursorMode}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transition:
          'transform 360ms cubic-bezier(0.22, 1, 0.36, 1), border-color 240ms ease, box-shadow 260ms ease',
      }}
      className={`spotlight-card ${className}`}
    >
      {children}
    </div>
  );
}

interface InteractiveImageFrameProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  onError?: () => void;
  children?: React.ReactNode;
}

/**
 * Parallax-panning & zoom-reactive image container with subtle cursor sheen.
 */
export function InteractiveImageFrame({
  src,
  alt,
  className = '',
  imgClassName = '',
  onError,
  children,
}: InteractiveImageFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = containerRef.current;
    const img = imgRef.current;
    if (!box || !img || !canUseFinePointer()) return;
    const rect = box.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    img.style.transform = `scale(1.08) translate3d(${(-nx * 14).toFixed(1)}px, ${(-ny * 12).toFixed(1)}px, 0)`;
  };

  const handlePointerLeave = () => {
    const img = imgRef.current;
    if (!img) return;
    img.style.transform = 'scale(1) translate3d(0px, 0px, 0)';
  };

  return (
    <div
      ref={containerRef}
      data-cursor="view"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative overflow-hidden ${className}`}
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading="lazy"
        onError={onError}
        style={{
          transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'transform',
        }}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
      {children}
    </div>
  );
}

interface DraggableStripProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Click-and-drag horizontal scrollable strip tagged with `data-cursor="drag"`
 * without swallowing genuine clicks on filter pills or thumbnails inside.
 */
export function DraggableHorizontalStrip({
  children,
  className = '',
}: DraggableStripProps) {
  const ref = useRef<HTMLDivElement>(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const stop = () => {
      dragState.current.active = false;
      setDragging(false);
    };
    window.addEventListener('pointerup', stop);
    return () => window.removeEventListener('pointerup', stop);
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ref.current || e.button !== 0) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: ref.current.scrollLeft,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = dragState.current;
    if (!s.active || !ref.current) return;
    const dx = e.clientX - s.startX;
    if (Math.abs(dx) > 6) {
      s.moved = true;
      setDragging(true);
    }
    if (s.moved) {
      ref.current.scrollLeft = s.scrollLeft - dx;
    }
  };

  const onClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dragState.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragState.current.moved = false;
    }
  };

  return (
    <div
      ref={ref}
      data-cursor="drag"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onClickCapture={onClickCapture}
      className={`overflow-x-auto no-scrollbar select-none ${
        dragging ? 'cursor-grabbing' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

interface AnimatedTextRevealProps {
  text: string;
  highlightWords?: string[];
  className?: string;
}

/**
 * Staggered word reveal with interactive word hover color response.
 */
export function AnimatedTextReveal({
  text,
  highlightWords = [],
  className = '',
}: AnimatedTextRevealProps) {
  const prefersReduced = useReducedMotion();
  const words = text.split(' ');
  const highlightSet = new Set(highlightWords.map((w) => w.toLowerCase()));

  return (
    <span className={className}>
      {words.map((word, idx) => {
        const clean = word.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        const isHighlight = highlightSet.has(clean);

        return (
          <motion.span
            key={`${word}-${idx}`}
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.42,
              delay: prefersReduced ? 0 : idx * 0.04,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`inline-block mr-[0.26em] transition-colors duration-200 hover:-translate-y-0.5 transition-transform ${
              isHighlight
                ? 'text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-sky-400 to-[#FF5C39]'
                : 'hover:text-cyan-200'
            }`}
          >
            {word}
          </motion.span>
        );
      })}
    </span>
  );
}
