import type { KeywordVfxProfile } from './types.ts';
import { vfxSprites } from './vfxAssets.ts';

function drawSerpentineDragon(
  ctx: CanvasRenderingContext2D,
  length: number,
  radius: number,
  elapsed: number,
  primary: string,
  secondary: string,
  glow: string
) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Undulating dragon body spine
  const segs = 12;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer elemental aura ribbon
  ctx.strokeStyle = primary;
  ctx.lineWidth = radius * 0.85;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = -t * length;
    const y = Math.sin(t * 7.5 - elapsed * 14) * (10 + t * 14);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Inner bright core spine
  ctx.strokeStyle = glow;
  ctx.lineWidth = radius * 0.36;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = -t * length;
    const y = Math.sin(t * 7.5 - elapsed * 14) * (10 + t * 14);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Dragon head silhouette at tip (x=12)
  const headY = Math.sin(-elapsed * 14) * 6;
  ctx.translate(10, headY);
  ctx.globalAlpha = 0.96;
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(2, -14);
  ctx.lineTo(-14, -22); // Upper horn
  ctx.lineTo(-4, -7);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-4, 7);
  ctx.lineTo(-14, 22); // Lower horn
  ctx.lineTo(2, 14);
  ctx.closePath();
  ctx.fill();

  // Glowing dragon eyes & whiskers
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(6, -5, 2.5, 0, Math.PI * 2);
  ctx.arc(6, 5, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = secondary;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(12, -8);
  ctx.quadraticCurveTo(-4, -24, -24, -18);
  ctx.moveTo(12, 8);
  ctx.quadraticCurveTo(-4, 24, -24, 18);
  ctx.stroke();

  ctx.restore();
}

export function drawKeywordProjectileVfx(
  ctx: CanvasRenderingContext2D,
  profile: KeywordVfxProfile,
  angle: number,
  radius: number,
  elapsed: number
) {
  ctx.save();
  ctx.rotate(angle);
  const tags = profile.tags;
  const hasDragon = tags.includes('dragon');
  const hasSword = tags.includes('sword_qi');
  const hasFire = tags.includes('fire');
  const hasThunder = tags.includes('thunder');
  const hasIce = tags.includes('ice');
  const hasPoison = tags.includes('poison');

  if (hasDragon) {
    drawSerpentineDragon(
      ctx,
      Math.max(82, radius * 2.4),
      Math.max(22, radius * 0.65),
      elapsed,
      profile.primaryColor,
      profile.secondaryColor,
      profile.glowColor
    );
  }

  if (hasSword) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const bladeImg = vfxSprites.get('crimson');
    if (bladeImg && !hasThunder && !hasIce) {
      const sz = radius * 2.5;
      ctx.globalAlpha = 0.88;
      ctx.drawImage(bladeImg, -sz * 0.52, -sz * 0.5, sz, sz);
    }
    // Razor crescent arc
    ctx.strokeStyle = profile.primaryColor;
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-radius * 0.25, 0, radius * 0.95, -1.05, 1.05);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(-radius * 0.18, 0, radius * 0.92, -0.92, 0.92);
    ctx.stroke();
    ctx.restore();
  }

  if (hasFire) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, radius * 1.25);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, '#fef08a');
    g.addColorStop(0.65, 'rgba(249, 115, 22, 0.82)');
    g.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (hasThunder) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const lx = -radius * 1.2 + i * (radius * 0.45);
      const ly = Math.sin(elapsed * 40 + i * 2.3) * 14;
      if (i === 0) ctx.moveTo(lx, ly);
      else ctx.lineTo(lx, ly);
    }
    ctx.stroke();
    ctx.restore();
  }

  if (hasIce) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.moveTo(radius * 0.9, 0);
    ctx.lineTo(-radius * 0.5, -radius * 0.45);
    ctx.lineTo(-radius * 0.25, 0);
    ctx.lineTo(-radius * 0.5, radius * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (hasPoison) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pg = ctx.createRadialGradient(-8, 0, 4, -8, 0, radius);
    pg.addColorStop(0, 'rgba(74, 222, 128, 0.75)');
    pg.addColorStop(0.6, 'rgba(168, 85, 247, 0.35)');
    pg.addColorStop(1, 'rgba(34, 197, 94, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(-8, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (!hasDragon && !hasSword && !hasFire && !hasIce) {
    // Energy palm orb fallback
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, radius);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, profile.glowColor);
    grad.addColorStop(0.75, profile.primaryColor);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export function drawKeywordAreaVfx(
  ctx: CanvasRenderingContext2D,
  profile: KeywordVfxProfile,
  x: number,
  y: number,
  radius: number,
  prog: number,
  elapsed: number,
  seed = 1
) {
  ctx.save();
  ctx.translate(x, y);
  const fade = Math.min(1, (1 - prog) * 2.2) * Math.min(1, prog * 5 + 0.25);
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));

  const tags = profile.tags;
  const hasDragon = tags.includes('dragon');
  const hasFire = tags.includes('fire');
  const hasIce = tags.includes('ice');
  const hasThunder = tags.includes('thunder');
  const hasHeal = tags.includes('heal');
  const hasPoison = tags.includes('poison');
  const hasPalm = tags.includes('palm');
  const hasWind = tags.includes('wind');

  // Ground energy circle
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, radius);
  g.addColorStop(0, `${profile.primaryColor}66`);
  g.addColorStop(0.65, `${profile.secondaryColor}33`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = profile.primaryColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, radius * (0.82 + prog * 0.18), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  if (hasFire) {
    const fireImg = vfxSprites.get('fire');
    if (fireImg) {
      const sz = radius * 2.2;
      ctx.drawImage(fireImg, -sz / 2, -sz / 2, sz, sz);
    } else {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + elapsed * 2;
        const r2 = radius * 0.48;
        ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#fef08a';
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r2, Math.sin(a) * r2 - 8, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  if (hasIce) {
    const iceImg = vfxSprites.get('ice');
    if (iceImg) {
      const sz = radius * 2.15;
      ctx.drawImage(iceImg, -sz / 2, -sz / 2, sz, sz);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + seed * 0.3;
      const dist = radius * 0.55;
      const ix = Math.cos(ang) * dist;
      const iy = Math.sin(ang) * dist * 0.65;
      ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
      ctx.beginPath();
      ctx.moveTo(ix, iy - 26);
      ctx.lineTo(ix + 7, iy);
      ctx.lineTo(ix, iy + 6);
      ctx.lineTo(ix - 7, iy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  if (hasThunder) {
    const thunderImg = vfxSprites.get('thunder');
    if (thunderImg) {
      const w = radius * 2.1;
      const h = Math.max(220, radius * 2.7);
      ctx.drawImage(thunderImg, -w / 2, -h * 0.82, w, h);
    }
    // Jagged electric bolts from sky
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 3; b++) {
      const ox = (b - 1) * (radius * 0.34);
      ctx.strokeStyle = b === 1 ? '#ffffff' : '#facc15';
      ctx.lineWidth = b === 1 ? 4.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(ox, -220);
      for (let step = 1; step <= 6; step++) {
        const sy = -220 + (220 * step) / 6;
        const jx = ox + Math.sin(elapsed * 42 + step * 3.1 + b * 2) * 18;
        ctx.lineTo(jx, sy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  if (hasPoison) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + elapsed * 1.1 + seed;
      const dist = radius * (0.25 + (i % 3) * 0.22);
      const bx = Math.cos(ang) * dist;
      const by = Math.sin(ang) * dist * 0.72 - ((elapsed * 30 + i * 15) % 24);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(34, 197, 94, 0.42)' : 'rgba(168, 85, 247, 0.34)';
      ctx.beginPath();
      ctx.arc(bx, by, 18 + (i % 3) * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (hasHeal) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Blooming lotus petals
    const petals = 8;
    for (let i = 0; i < petals; i++) {
      const ang = (i / petals) * Math.PI * 2 + elapsed * 0.8;
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.beginPath();
      ctx.ellipse(radius * 0.42, 0, radius * 0.24, radius * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Floating emerald healing crosses
    ctx.fillStyle = '#a7f3d0';
    for (let i = 0; i < 4; i++) {
      const cx = Math.sin(elapsed * 2 + i * 1.7) * radius * 0.45;
      const cy = -((elapsed * 42 + i * 26) % 64);
      ctx.fillRect(cx - 5, cy - 1.5, 10, 3);
      ctx.fillRect(cx - 1.5, cy - 5, 3, 10);
    }
    ctx.restore();
  }

  if (hasDragon) {
    ctx.save();
    ctx.rotate(elapsed * 3.2 + seed);
    ctx.translate(radius * 0.55, 0);
    ctx.rotate(Math.PI * 0.5);
    drawSerpentineDragon(
      ctx,
      radius * 1.2,
      20,
      elapsed,
      profile.primaryColor,
      profile.secondaryColor,
      profile.glowColor
    );
    ctx.restore();
  }

  if (hasWind || hasPalm) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = profile.glowColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius * (0.3 + prog * 0.7), elapsed * 4, elapsed * 4 + Math.PI * 1.35);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

export function drawFlightDashAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flightZ: number,
  elapsed: number,
  primaryColor: string,
  glowColor: string
) {
  ctx.save();
  // Ground wind ring underneath elevated hero
  ctx.save();
  ctx.translate(x, y + 3);
  ctx.scale(1, 0.42);
  ctx.globalCompositeOperation = 'lighter';
  const ringR = 30 + Math.sin(elapsed * 10) * 4;
  ctx.strokeStyle = primaryColor;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Rising aerial halo around elevated hero
  ctx.translate(x, y - flightZ - 18);
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, 48);
  halo.addColorStop(0, `${glowColor}66`);
  halo.addColorStop(0.55, `${primaryColor}38`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 48, 0, Math.PI * 2);
  ctx.fill();

  // Swift wind / wing ribbons
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 2.4;
  ctx.globalAlpha = 0.85;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 10, -4);
    ctx.quadraticCurveTo(
      side * 34,
      -20 + Math.sin(elapsed * 14 + side) * 6,
      side * 46,
      6 + Math.cos(elapsed * 14) * 5
    );
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPlayerBuffAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  buffs: { color: string; glow: string; life: number; maxLife: number }[],
  elapsed: number
) {
  if (buffs.length === 0) return;
  const top = buffs[buffs.length - 1];
  const pulse = 0.85 + 0.15 * Math.sin(elapsed * 5.2);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // Rotating ground sigil ring
  ctx.save();
  ctx.translate(x, y + 3);
  ctx.scale(1, 0.42);
  ctx.rotate(elapsed * 1.9);
  ctx.strokeStyle = top.color;
  ctx.globalAlpha = 0.72 * pulse;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(-elapsed * 3.4);
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = top.glow;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Rising subtle aura orbs around player waist/torso
  for (let i = 0; i < Math.min(4, buffs.length + 2); i++) {
    const ang = elapsed * 2.8 + (i * Math.PI * 2) / Math.min(4, buffs.length + 2);
    const ox = x + Math.cos(ang) * 28;
    const oy = y - 28 + Math.sin(ang * 1.5) * 14;
    ctx.fillStyle = i % 2 === 0 ? top.color : top.glow;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.arc(ox, oy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

