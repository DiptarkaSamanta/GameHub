import { useEffect, useRef } from 'react';

const NODE_COUNT = 55;
const LINK_DISTANCE = 125;
const LINK_DISTANCE_SQ = LINK_DISTANCE * LINK_DISTANCE;
const CURSOR_RADIUS = 195;
const CURSOR_RADIUS_SQ = CURSOR_RADIUS * CURSOR_RADIUS;
const EDGE_MARGIN = 24;
const MAX_DPR = 2;
const MAX_PULSES = 5;

interface ConstellationNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  driftVx: number;
  driftVy: number;
  radius: number;
  baseAlpha: number;
  alphaBoost: number;
  phase: number;
  isCyan: boolean;
}

interface PulseWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  bandWidth: number;
}

function createNodes(width: number, height: number): ConstellationNode[] {
  return Array.from({ length: NODE_COUNT }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const driftSpeed = 0.14 + Math.random() * 0.24;
    const driftVx = Math.cos(angle) * driftSpeed;
    const driftVy = Math.sin(angle) * driftSpeed;

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: driftVx,
      vy: driftVy,
      driftVx,
      driftVy,
      radius: i % 5 === 0 ? 2.1 : i % 2 === 0 ? 1.6 : 1.2,
      baseAlpha: 0.28 + (i % 4) * 0.08,
      alphaBoost: 0,
      phase: Math.random() * Math.PI * 2,
      isCyan: i % 3 !== 2,
    };
  });
}

export function SwarmBackground({ enabled }: { enabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const getViewportSize = () => {
      const rect = canvas.getBoundingClientRect();
      return {
        w: Math.max(1, Math.round(rect.width || window.innerWidth || 1)),
        h: Math.max(1, Math.round(rect.height || window.innerHeight || 1)),
      };
    };

    const initialSize = getViewportSize();
    let width = initialSize.w;
    let height = initialSize.h;
    let dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    const nodes = createNodes(width, height);
    const pulses: PulseWave[] = [];
    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      active: false,
    };

    const syncCanvasSize = () => {
      const { w: nextWidth, h: nextHeight } = getViewportSize();
      const nextDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

      if (width > 0 && height > 0 && (nextWidth !== width || nextHeight !== height)) {
        const scaleX = nextWidth / width;
        const scaleY = nextHeight / height;
        for (let i = 0; i < nodes.length; i++) {
          nodes[i].x *= scaleX;
          nodes[i].y *= scaleY;
        }
      }

      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;

      const targetWidth = Math.round(width * dpr);
      const targetHeight = Math.round(height * dpr);
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncCanvasSize();

    const onPointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onPointerDown = (e: PointerEvent) => {
      const originX = Number.isFinite(e.clientX) ? e.clientX : width * 0.5;
      const originY = Number.isFinite(e.clientY) ? e.clientY : height * 0.5;

      pointer.x = originX;
      pointer.y = originY;
      if (e.pointerType !== 'touch') {
        pointer.active = true;
      }

      if (pulses.length >= MAX_PULSES) {
        pulses.shift();
      }
      pulses.push({
        x: originX,
        y: originY,
        radius: 8,
        maxRadius: Math.min(460, Math.max(260, Math.hypot(width, height) * 0.32)),
        bandWidth: 56,
      });
    };

    const onMouseLeave = () => {
      pointer.active = false;
    };

    const onBlur = () => {
      pointer.active = false;
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncCanvasSize();
          })
        : null;
    resizeObserver?.observe(canvas);

    window.addEventListener('resize', syncCanvasSize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('blur', onBlur);

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(48, Math.max(4, now - lastTime)) / 16.6667;
      lastTime = now;

      const relaxFactor = 1 - Math.pow(0.96, dt);
      const boostDecay = Math.pow(0.92, dt);

      // Advance active pulse waves first
      for (let p = pulses.length - 1; p >= 0; p--) {
        pulses[p].radius += 6.4 * dt;
        if (pulses[p].radius >= pulses[p].maxRadius) {
          pulses.splice(p, 1);
        }
      }

      // Update node physics
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        node.phase += 0.012 * dt;
        node.alphaBoost *= boostDecay;

        const targetVx = node.driftVx + Math.cos(node.phase) * 0.045;
        const targetVy = node.driftVy + Math.sin(node.phase * 0.9) * 0.045;
        node.vx += (targetVx - node.vx) * relaxFactor;
        node.vy += (targetVy - node.vy) * relaxFactor;

        // Soft gravitation + orbital swirl near cursor
        if (pointer.active) {
          const dx = pointer.x - node.x;
          const dy = pointer.y - node.y;
          const distSq = dx * dx + dy * dy;

          if (distSq > 1 && distSq < CURSOR_RADIUS_SQ) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / CURSOR_RADIUS;
            const smoothFalloff = falloff * falloff;
            const nx = dx / dist;
            const ny = dy / dist;

            const radialStrength =
              dist < 38
                ? -0.055 * (1 - dist / 38)
                : 0.038 * smoothFalloff;
            const swirlStrength = 0.072 * smoothFalloff;

            node.vx += (nx * radialStrength - ny * swirlStrength) * dt;
            node.vy += (ny * radialStrength + nx * swirlStrength) * dt;
            node.alphaBoost = Math.max(node.alphaBoost, smoothFalloff * 0.36);
          }
        }

        // Radial pulse velocity waves from pointerdown
        for (let p = 0; p < pulses.length; p++) {
          const pulse = pulses[p];
          const dx = node.x - pulse.x;
          const dy = node.y - pulse.y;
          const dist = Math.hypot(dx, dy);
          const waveDelta = Math.abs(dist - pulse.radius);

          if (waveDelta < pulse.bandWidth && dist > 0.5) {
            const progress = pulse.radius / pulse.maxRadius;
            const envelope = 1 - waveDelta / pulse.bandWidth;
            const impulse = (1 - progress) * 0.26 * envelope * dt;

            node.vx += (dx / dist) * impulse;
            node.vy += (dy / dist) * impulse;
            node.alphaBoost = Math.max(
              node.alphaBoost,
              envelope * (1 - progress) * 0.45
            );
          }
        }

        // Clamp max speed to keep motion smooth
        const maxSpeed = 3.2;
        const speedSq = node.vx * node.vx + node.vy * node.vy;
        if (speedSq > maxSpeed * maxSpeed) {
          const scale = maxSpeed / Math.sqrt(speedSq);
          node.vx *= scale;
          node.vy *= scale;
        }

        node.x += node.vx * dt;
        node.y += node.vy * dt;

        // Wrap smoothly around viewport edges
        if (node.x < -EDGE_MARGIN) node.x = width + EDGE_MARGIN;
        else if (node.x > width + EDGE_MARGIN) node.x = -EDGE_MARGIN;

        if (node.y < -EDGE_MARGIN) node.y = height + EDGE_MARGIN;
        else if (node.y > height + EDGE_MARGIN) node.y = -EDGE_MARGIN;
      }

      // Render frame
      ctx.clearRect(0, 0, width, height);

      // Subtle expanding pulse wave rings
      for (let p = 0; p < pulses.length; p++) {
        const pulse = pulses[p];
        const progress = pulse.radius / pulse.maxRadius;
        const ringAlpha = (1 - progress) * (1 - progress) * 0.14;
        if (ringAlpha > 0.004) {
          ctx.beginPath();
          ctx.arc(pulse.x, pulse.y, pulse.radius, 0, Math.PI * 2);
          ctx.strokeStyle = '#22D3EE';
          ctx.globalAlpha = ringAlpha;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Faint constellation connections within 125px
      ctx.lineWidth = 0.85;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;

          if (distSq >= LINK_DISTANCE_SQ) continue;

          const dist = Math.sqrt(distSq);
          const proximity = 1 - dist / LINK_DISTANCE;
          const energy = Math.min(0.12, (a.alphaBoost + b.alphaBoost) * 0.16);
          const lineAlpha = proximity * (0.13 + energy);

          if (lineAlpha <= 0.004) continue;

          ctx.strokeStyle =
            a.isCyan && b.isCyan
              ? '#22D3EE'
              : !a.isCyan && !b.isCyan
              ? '#FF5C39'
              : '#7CC6DC';
          ctx.globalAlpha = lineAlpha;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      // Constellation nodes + soft halo
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const alpha = Math.min(0.85, node.baseAlpha + node.alphaBoost);
        ctx.fillStyle = node.isCyan ? '#22D3EE' : '#FF5C39';

        ctx.globalAlpha = alpha * 0.22;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius * 2.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncCanvasSize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('blur', onBlur);
      ctx.clearRect(0, 0, width, height);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
      style={{ width: '100%', height: '100%' }}
    />
  );
}
