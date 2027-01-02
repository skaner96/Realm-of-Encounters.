import type { KeywordVfxProfile, KeywordVfxTag } from './types.ts';
import { vfxSprites } from './vfxAssets.ts';
import { drawSegmentedFireDragon2D } from './dropVfx.ts';
import { drawModularShape2D } from './modularShapeRenderer.ts';

function resolvePrimaryVisual(profile: KeywordVfxProfile): KeywordVfxTag {
  if (profile.primaryVisual) return profile.primaryVisual;
  const priority: KeywordVfxTag[] = [
    'dragon',
    'sword_qi',
    'thunder',
    'heal',
    'wind',
    'fire',
    'ice',
    'poison',
    'palm',
  ];
  return priority.find((t) => profile.tags.includes(t)) ?? profile.tags[0] ?? 'palm';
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

  // Modular shape rendering takes priority so weapons/nature/beasts match the description
  if (profile.shape && profile.shape !== 'orb') {
    const scale =
      profile.shape === 'dragon'
        ? Math.max(0.55, Math.min(1.15, radius / 40))
        : Math.max(0.75, Math.min(1.45, radius / 26));
    drawModularShape2D(
      ctx,
      profile.shape,
      profile.element ?? 'arcane',
      profile.primaryColor,
      profile.secondaryColor,
      profile.glowColor,
      scale,
      elapsed,
      0
    );
    ctx.restore();
    return;
  }

  const visual = resolvePrimaryVisual(profile);

  switch (visual) {
    case 'dragon': {
      const dragonScale = Math.max(0.42, Math.min(0.85, radius / 62));
      drawSegmentedFireDragon2D(ctx, 0, 0, 0, dragonScale, elapsed, 0.96, 0, 14, 0.9, 0.9);
      break;
    }

    case 'sword_qi': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bladeImg = vfxSprites.get('crimson');
      if (bladeImg) {
        const sz = radius * 2.5;
        ctx.globalAlpha = 0.88;
        ctx.drawImage(bladeImg, -sz * 0.52, -sz * 0.5, sz, sz);
      }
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
      break;
    }

    case 'fire': {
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
      break;
    }

    case 'thunder': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const lx = -radius * 1.2 + i * (radius * 0.45);
        const ly = Math.sin(elapsed * 40 + i * 2.3) * 14;
        if (i === 0) ctx.moveTo(lx, ly);
        else ctx.lineTo(lx, ly);
      }
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'ice': {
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
      break;
    }

    case 'poison': {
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
      break;
    }

    case 'wind': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = profile.glowColor;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let w = -1; w <= 1; w++) {
        ctx.beginPath();
        ctx.arc(-radius * 0.15, w * 5, radius * 0.85, -0.78, 0.78);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    default: {
      // Clean basic energy orb fallback (never Dragon)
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
      ctx.strokeStyle = profile.glowColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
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

  const visual = resolvePrimaryVisual(profile);

  // Subtle ground energy ring matching the dominant motif
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, radius);
  g.addColorStop(0, `${profile.primaryColor}48`);
  g.addColorStop(0.65, `${profile.secondaryColor}24`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = profile.primaryColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius * (0.82 + prog * 0.18), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // If explicit non-dragon modular shape is specified (e.g. flower, tree, rock, phoenix, wolf, sword...)
  if (
    profile.shape &&
    profile.shape !== 'orb' &&
    profile.shape !== 'dragon' &&
    !profile.isShelter &&
    !profile.isBarrier
  ) {
    const shapeScale = Math.max(0.7, Math.min(1.5, radius / 95));
    drawModularShape2D(
      ctx,
      profile.shape,
      profile.element ?? 'arcane',
      profile.primaryColor,
      profile.secondaryColor,
      profile.glowColor,
      shapeScale,
      elapsed,
      profile.shape === 'flower' ? elapsed * 0.7 : 0,
      { seed }
    );
    ctx.restore();
    return;
  }

  switch (visual) {
    case 'dragon': {
      ctx.save();
      ctx.rotate(elapsed * 3.1 + seed);
      const orbitR = radius * 0.54;
      const dScale = Math.max(0.42, Math.min(0.78, radius / 185));
      drawSegmentedFireDragon2D(
        ctx,
        orbitR,
        0,
        Math.PI * 0.5,
        dScale,
        elapsed,
        0.95,
        seed,
        14,
        0.88,
        0.88
      );
      ctx.restore();
      break;
    }

    case 'fire': {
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
      break;
    }

    case 'ice': {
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
      break;
    }

    case 'thunder': {
      const thunderImg = vfxSprites.get('thunder');
      if (thunderImg) {
        const w = radius * 2.1;
        const h = Math.max(220, radius * 2.7);
        ctx.drawImage(thunderImg, -w / 2, -h * 0.82, w, h);
      }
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
      break;
    }

    case 'poison': {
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
      break;
    }

    case 'heal': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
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
      ctx.fillStyle = '#a7f3d0';
      for (let i = 0; i < 4; i++) {
        const cx = Math.sin(elapsed * 2 + i * 1.7) * radius * 0.45;
        const cy = -((elapsed * 42 + i * 26) % 64);
        ctx.fillRect(cx - 5, cy - 1.5, 10, 3);
        ctx.fillRect(cx - 1.5, cy - 5, 3, 10);
      }
      ctx.restore();
      break;
    }

    default: {
      // Clean basic energy ring fallback (never Dragon)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = profile.glowColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, radius * (0.3 + prog * 0.7), elapsed * 4, elapsed * 4 + Math.PI * 1.35);
      ctx.stroke();
      ctx.strokeStyle = profile.primaryColor;
      ctx.lineWidth = 2;
      ctx.globalAlpha *= 0.72;
      ctx.beginPath();
      ctx.arc(0, 0, radius * (0.2 + prog * 0.55), -elapsed * 3, -elapsed * 3 + Math.PI * 1.1);
      ctx.stroke();
      ctx.restore();
      break;
    }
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

export interface PlayerBuffVisualInput {
  color: string;
  glow: string;
  life: number;
  maxLife: number;
  buffKind?: string;
  shieldHp?: number;
  shieldMaxHp?: number;
  reflectPct?: number;
  blockPct?: number;
  counterReducePct?: number;
  unstoppable?: boolean;
  spdPct?: number;
}

export function drawPlayerBuffAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  buffs: PlayerBuffVisualInput[],
  elapsed: number
) {
  if (buffs.length === 0) return;
  const top = buffs[buffs.length - 1];
  const pulse = 0.85 + 0.15 * Math.sin(elapsed * 5.2);

  let hasShield = false;
  let shieldRatio = 0;
  let hasCounter = false;
  let hasReflect = false;
  let hasBlock = false;
  let hasUnstoppable = false;
  let hasHaste = false;

  for (let i = 0; i < buffs.length; i++) {
    const b = buffs[i];
    if ((b.shieldHp ?? 0) > 0 || b.buffKind === 'shield') {
      hasShield = true;
      const denom = Math.max(1, b.shieldMaxHp ?? b.shieldHp ?? 1);
      shieldRatio = Math.max(shieldRatio, Math.min(1, (b.shieldHp ?? 0) / denom));
    }
    if (b.buffKind === 'counter' || (b.counterReducePct ?? 0) > 0) hasCounter = true;
    if (b.buffKind === 'reflect' || (b.reflectPct ?? 0) > 0) hasReflect = true;
    if (b.buffKind === 'block' || (b.blockPct ?? 0) > 0) hasBlock = true;
    if (b.unstoppable || b.buffKind === 'unstoppable') hasUnstoppable = true;
    if (b.buffKind === 'haste' || (b.spdPct ?? 0) >= 30) hasHaste = true;
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Rotating ground sigil ring
  ctx.save();
  ctx.translate(x, y + 3);
  ctx.scale(1, 0.42);
  ctx.rotate(elapsed * 1.9);
  ctx.strokeStyle = hasCounter ? '#facc15' : hasUnstoppable ? '#f97316' : top.color;
  ctx.globalAlpha = 0.72 * pulse;
  ctx.lineWidth = hasCounter || hasUnstoppable ? 3.8 : 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(-elapsed * 3.4);
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = hasCounter ? '#38bdf8' : top.glow;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 31, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 1. Unstoppable / Bá thể: golden-red super-armor outline ring & rising crests
  if (hasUnstoppable) {
    ctx.save();
    ctx.translate(x, y - 28);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.5;
    ctx.globalAlpha = 0.75 * pulse;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 44, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 48, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 2. Translucent Shield Dome / Giáp ảo
  if (hasShield) {
    ctx.save();
    ctx.translate(x, y - 26);
    const domeR = 44;
    const g = ctx.createRadialGradient(0, -6, 6, 0, 0, domeR);
    g.addColorStop(0, 'rgba(56, 189, 248, 0.05)');
    g.addColorStop(0.72, `rgba(56, 189, 248, ${0.18 + 0.14 * shieldRatio})`);
    g.addColorStop(1, 'rgba(186, 230, 253, 0.58)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, domeR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, domeR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 3. Counter Stance / Hộ thể phản kích: golden/cyan charging parry ring
  if (hasCounter) {
    ctx.save();
    ctx.translate(x, y - 26);
    ctx.rotate(elapsed * 3.8);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.9;
    for (let k = 0; k < 3; k++) {
      const a0 = (k * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, 0, 48, a0, a0 + 1.05);
      ctx.stroke();
    }
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 39, -elapsed * 4, -elapsed * 4 + Math.PI * 1.3);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Reflect / Phản đòn: crackling thorn spikes
  if (hasReflect) {
    ctx.save();
    ctx.translate(x, y - 26);
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.82;
    for (let sp = 0; sp < 6; sp++) {
      const sa = elapsed * 2.4 + (sp * Math.PI * 2) / 6;
      const sx = Math.cos(sa) * 32;
      const sy = Math.sin(sa) * 26;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(Math.cos(sa) * 44, Math.sin(sa) * 36);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Block / Chặn đòn ward arc
  if (hasBlock) {
    ctx.save();
    ctx.translate(x, y - 26);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.85 * pulse;
    ctx.beginPath();
    ctx.arc(0, 0, 35, -0.75, 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 35, Math.PI - 0.75, Math.PI + 0.75);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Haste / Bứt tốc wind rings
  if (hasHaste) {
    ctx.save();
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.72;
    for (let w = 0; w < 2; w++) {
      const wy = y - 14 - w * 18;
      ctx.beginPath();
      ctx.ellipse(x, wy, 26 + Math.sin(elapsed * 12 + w) * 4, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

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

export function drawMonsterStatusOverlays2D(
  _ctx: CanvasRenderingContext2D,
  _x: number,
  _y: number,
  _scale: number,
  _elapsed: number,
  _status: {
    slowTimer: number;
    chilledTimer: number;
    silenceTimer?: number;
    blindTimer?: number;
    armorBreakTimer?: number;
    internalInjuryTimer?: number;
  }
) {
  // Intentionally cleared: all crowd-control and debuff statuses run in logic
  // and display via compact text labels above the target without obstructing shapes or icons.
}


