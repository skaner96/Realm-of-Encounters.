import React, { useEffect, useRef } from 'react';

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface BlacksmithCanvasProps {
  /** Increment to trigger an immediate bright spark burst & flash over the molten sword */
  strikeTrigger: number;
  className?: string;
}

/**
 * Transparent live animated ember, firelight glow & hammer spark burst layer
 * laid directly over the user's painted Blacksmith forge artwork (`/assets/forge/blacksmith_bg.png`).
 */
export const BlacksmithCanvas: React.FC<BlacksmithCanvasProps> = ({
  strikeTrigger,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strikeBurstRef = useRef<number>(0);
  const lastTriggerRef = useRef<number>(strikeTrigger);

  useEffect(() => {
    if (strikeTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = strikeTrigger;
      strikeBurstRef.current = 1.0;
    }
  }, [strikeTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 640;
    const H = 640;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    // Gentle rising embers concentrated around the molten sword & right furnace glow
    const embers: Ember[] = Array.from({ length: 38 }, () => ({
      x: 160 + Math.random() * 340,
      y: 260 + Math.random() * 330,
      vx: (Math.random() - 0.5) * 24,
      vy: -20 - Math.random() * 44,
      size: 1.2 + Math.random() * 2.4,
      life: Math.random() * 2.5,
      maxLife: 1.5 + Math.random() * 2.0,
      color: Math.random() > 0.35 ? '#fbbf24' : '#f97316',
    }));

    const burstSparks: Ember[] = [];

    const spawnSparks = (count: number, originX: number, originY: number) => {
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * 0.96 + Math.random() * Math.PI * 0.92;
        const spd = 75 + Math.random() * 240;
        burstSparks.push({
          x: originX + (Math.random() - 0.5) * 32,
          y: originY + (Math.random() - 0.5) * 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          size: 1.5 + Math.random() * 2.8,
          life: 0,
          maxLife: 0.5 + Math.random() * 0.7,
          color: Math.random() > 0.35 ? '#fef08a' : '#fb923c',
        });
      }
      if (burstSparks.length > 160) {
        burstSparks.splice(0, burstSparks.length - 160);
      }
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';

      // Subtle breathing furnace firelight bloom directly on the painted glowing blade
      const pulse = 0.75 + Math.sin(elapsed * 5.2) * 0.16 + Math.cos(elapsed * 8.7) * 0.09;
      const bladeX = 365;
      const bladeY = 472;
      const glow = ctx.createRadialGradient(bladeX, bladeY, 12, bladeX, bladeY, 175);
      glow.addColorStop(0, `rgba(254, 240, 138, ${0.18 * pulse})`);
      glow.addColorStop(0.35, `rgba(249, 115, 22, ${0.16 * pulse})`);
      glow.addColorStop(0.7, `rgba(234, 88, 12, ${0.06 * pulse})`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bladeX, bladeY, 175, 0, Math.PI * 2);
      ctx.fill();

      // Subtle warm glow pulse around the hanging lantern (upper-left)
      const lanGlow = ctx.createRadialGradient(135, 178, 8, 135, 178, 86);
      lanGlow.addColorStop(0, `rgba(251, 191, 36, ${0.14 * pulse})`);
      lanGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lanGlow;
      ctx.beginPath();
      ctx.arc(135, 178, 86, 0, Math.PI * 2);
      ctx.fill();

      // User action hammer strike burst
      if (strikeBurstRef.current > 0) {
        if (strikeBurstRef.current === 1.0) {
          spawnSparks(42, bladeX, bladeY - 8);
        }
        const flash = strikeBurstRef.current * 0.55;
        const burst = ctx.createRadialGradient(bladeX, bladeY, 10, bladeX, bladeY, 210);
        burst.addColorStop(0, `rgba(255, 251, 235, ${flash})`);
        burst.addColorStop(0.45, `rgba(251, 146, 60, ${flash * 0.55})`);
        burst.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = burst;
        ctx.beginPath();
        ctx.arc(bladeX, bladeY, 210, 0, Math.PI * 2);
        ctx.fill();
        strikeBurstRef.current = Math.max(0, strikeBurstRef.current - dt * 1.9);
      }

      // Drifting glowing embers
      for (const e of embers) {
        e.life += dt;
        e.x += e.vx * dt + Math.sin(elapsed * 2.4 + e.y * 0.03) * 16 * dt;
        e.y += e.vy * dt;
        if (e.life >= e.maxLife || e.y < 10) {
          e.x = 180 + Math.random() * 320;
          e.y = 430 + Math.random() * 170;
          e.life = 0;
        }
        const a = Math.sin((e.life / e.maxLife) * Math.PI) * 0.85;
        ctx.globalAlpha = a;
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Fast flying hammer impact sparks with gravity
      for (let i = burstSparks.length - 1; i >= 0; i--) {
        const s = burstSparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          burstSparks.splice(i, 1);
          continue;
        }
        s.vy += 360 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const t = 1 - s.life / s.maxLife;
        ctx.globalAlpha = t;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={640}
      className={`pointer-events-none block w-full h-full object-cover ${className}`}
      aria-hidden="true"
    />
  );
};
