// Modular zero-allocation 2D Canvas shape renderer for Vietnamese Skill Parser VFX
// Renders Structures, Barriers/Cages/Traps, Weapons, Nature, Beasts, and basic Orb fallback.
import type { ModularElementKind, ModularShapeKind } from './types.ts';
import { drawSegmentedFireDragon2D } from './dropVfx.ts';

export interface ModularShapeDrawOpts {
  isShelter?: boolean;
  playerInside?: boolean;
  hpRatio?: number;
  seed?: number;
  alpha?: number;
}

export function isStructureShapeKind(shape: ModularShapeKind | undefined): boolean {
  return shape === 'house' || shape === 'tent' || shape === 'tower' || shape === 'pillar';
}

export function isBarrierShapeKind(shape: ModularShapeKind | undefined): boolean {
  return shape === 'wall' || shape === 'fence' || shape === 'cage' || shape === 'trap';
}

export function isWeaponShapeKind(shape: ModularShapeKind | undefined): boolean {
  return (
    shape === 'sword' ||
    shape === 'blade' ||
    shape === 'spear' ||
    shape === 'hammer' ||
    shape === 'bow' ||
    shape === 'arrow'
  );
}

export function isBeastShapeKind(shape: ModularShapeKind | undefined): boolean {
  return (
    shape === 'dragon' ||
    shape === 'phoenix' ||
    shape === 'tiger' ||
    shape === 'wolf' ||
    shape === 'snake' ||
    shape === 'spirit'
  );
}

export function drawModularShape2D(
  ctx: CanvasRenderingContext2D,
  shape: ModularShapeKind,
  element: ModularElementKind,
  primaryColor: string,
  secondaryColor: string,
  glowColor: string,
  scale: number,
  elapsed: number,
  angle = 0,
  opts?: ModularShapeDrawOpts
) {
  ctx.save();
  const s = Math.max(0.25, scale);
  const alpha = opts?.alpha ?? 1;
  const seed = opts?.seed ?? 0;
  ctx.globalAlpha *= alpha;
  ctx.rotate(angle);
  ctx.scale(s, s);

  switch (shape) {
    // ─────────────────────────────────────────────
    // 1. Structures & Shelters (ground-anchored at 0,0)
    // ─────────────────────────────────────────────
    case 'house': {
      const pulse = 0.88 + 0.12 * Math.sin(elapsed * 3 + seed);
      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 48, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shelter safe-zone aura ring
      if (opts?.isShelter) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = opts.playerInside ? '#34d399' : glowColor;
        ctx.lineWidth = opts.playerInside ? 3.5 : 2.2;
        ctx.globalAlpha *= opts.playerInside ? 0.85 : 0.45 * pulse;
        ctx.beginPath();
        ctx.ellipse(0, 8, 56, 24, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // House walls
      ctx.fillStyle = element === 'ice' ? '#1e3a5f' : element === 'fire' ? '#451a03' : '#3e2d24';
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-34, -28, 68, 42, 4);
      ctx.fill();
      ctx.stroke();

      // Roof beams & timber planks
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(-30, -14, 60, 2);
      ctx.fillRect(-30, 0, 60, 2);

      // Doorway
      const doorGlow = opts?.playerInside ? '#34d399' : opts?.isShelter ? glowColor : '#0f172a';
      ctx.fillStyle = doorGlow;
      ctx.beginPath();
      ctx.roundRect(-11, -14, 22, 28, [8, 8, 0, 0]);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Windows
      ctx.fillStyle = opts?.isShelter ? '#fde68a' : primaryColor;
      ctx.fillRect(-26, -18, 10, 10);
      ctx.fillRect(16, -18, 10, 10);

      // Sloped roof
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-44, -26);
      ctx.lineTo(0, -64);
      ctx.lineTo(44, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Roof ridge ornament
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(0, -64, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'tent': {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      if (opts?.isShelter) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = opts.playerInside ? '#34d399' : glowColor;
        ctx.lineWidth = opts.playerInside ? 3 : 2;
        ctx.beginPath();
        ctx.ellipse(0, 8, 50, 20, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Tent body triangle
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-40, 12);
      ctx.lineTo(0, -54);
      ctx.lineTo(40, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Side fabric fold
      ctx.fillStyle = secondaryColor;
      ctx.globalAlpha *= 0.65;
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.lineTo(40, 12);
      ctx.lineTo(14, 12);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha /= 0.65;

      // Open tent flap
      ctx.fillStyle = opts?.playerInside ? '#10b981' : opts?.isShelter ? '#fde68a' : '#0f172a';
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(-14, 12);
      ctx.lineTo(14, 12);
      ctx.closePath();
      ctx.fill();

      // Top pole
      ctx.strokeStyle = '#d6d3d1';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.lineTo(0, -64);
      ctx.stroke();
      break;
    }

    case 'tower': {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 38, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      if (opts?.isShelter) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = opts.playerInside ? '#34d399' : glowColor;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 8, 48, 20, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Tapered stone tower shaft
      ctx.fillStyle = element === 'arcane' ? '#312e81' : secondaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, 14);
      ctx.lineTo(-19, -58);
      ctx.lineTo(19, -58);
      ctx.lineTo(26, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Battlements
      ctx.fillStyle = primaryColor;
      ctx.fillRect(-26, -66, 52, 11);
      ctx.fillRect(-26, -74, 10, 8);
      ctx.fillRect(-5, -74, 10, 8);
      ctx.fillRect(16, -74, 10, 8);

      // Spire cap
      ctx.beginPath();
      ctx.moveTo(-16, -66);
      ctx.lineTo(0, -96);
      ctx.lineTo(16, -66);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing arch window & door
      ctx.fillStyle = opts?.playerInside ? '#34d399' : glowColor;
      ctx.beginPath();
      ctx.arc(0, -34, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = opts?.playerInside ? '#34d399' : '#0f172a';
      ctx.beginPath();
      ctx.roundRect(-8, -8, 16, 22, [6, 6, 0, 0]);
      ctx.fill();
      break;
    }

    case 'pillar': {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 26, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pedestal
      ctx.fillStyle = secondaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 1.8;
      ctx.fillRect(-20, 2, 40, 12);
      ctx.strokeRect(-20, 2, 40, 12);

      // Column shaft
      ctx.fillStyle = primaryColor;
      ctx.beginPath();
      ctx.roundRect(-13, -64, 26, 68, 3);
      ctx.fill();
      ctx.stroke();

      // Vertical rune stripe
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -54);
      ctx.lineTo(0, -8);
      ctx.stroke();
      ctx.restore();

      // Crown cap + floating crystal
      ctx.fillStyle = secondaryColor;
      ctx.fillRect(-19, -70, 38, 9);
      const bob = Math.sin(elapsed * 4 + seed) * 3;
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.moveTo(0, -90 + bob);
      ctx.lineTo(7, -80 + bob);
      ctx.lineTo(0, -72 + bob);
      ctx.lineTo(-7, -80 + bob);
      ctx.closePath();
      ctx.fill();
      break;
    }

    // ─────────────────────────────────────────────
    // 2. Barriers, Cages & Traps
    // ─────────────────────────────────────────────
    case 'wall': {
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 52, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = secondaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-46, -30, 92, 42, 4);
      ctx.fill();
      ctx.stroke();

      // Brick courses
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-45, -16);
      ctx.lineTo(45, -16);
      ctx.moveTo(-45, -2);
      ctx.lineTo(45, -2);
      ctx.moveTo(-22, -30);
      ctx.lineTo(-22, -16);
      ctx.moveTo(12, -30);
      ctx.lineTo(12, -16);
      ctx.moveTo(-4, -16);
      ctx.lineTo(-4, -2);
      ctx.moveTo(-30, -16);
      ctx.lineTo(-30, -2);
      ctx.moveTo(28, -16);
      ctx.lineTo(28, -2);
      ctx.stroke();

      // Elemental ridge glow
      ctx.fillStyle = primaryColor;
      ctx.fillRect(-48, -34, 96, 8);
      break;
    }

    case 'fence': {
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 48, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Horizontal rails
      ctx.fillStyle = secondaryColor;
      ctx.fillRect(-44, -20, 88, 6);
      ctx.fillRect(-44, -4, 88, 6);

      // Vertical pointed stakes
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 1.5;
      for (let i = -3; i <= 3; i++) {
        const px = i * 13;
        ctx.beginPath();
        ctx.moveTo(px - 3.5, 12);
        ctx.lineTo(px - 3.5, -28);
        ctx.lineTo(px, -38);
        ctx.lineTo(px + 3.5, -28);
        ctx.lineTo(px + 3.5, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'cage': {
      // Translucent dome energy glow
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 2.6;
      ctx.globalAlpha *= 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 10, 48, 19, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -48, 44, 15, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Vertical energy bars
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 3;
      const barCount = 8;
      for (let i = 0; i < barCount; i++) {
        const a = (i / barCount) * Math.PI * 2 + elapsed * 0.45;
        const bx = Math.cos(a) * 44;
        const byBot = 10 + Math.sin(a) * 16;
        const byTop = -48 + Math.sin(a) * 13;
        ctx.globalAlpha = Math.sin(a) >= 0 ? 0.92 : 0.42;
        ctx.beginPath();
        ctx.moveTo(bx, byBot);
        ctx.lineTo(bx, byTop);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'trap': {
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * 8 + seed);
      ctx.save();
      ctx.globalAlpha *= 0.9;
      ctx.fillStyle = `${primaryColor}33`;
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 38 * pulse, 20 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Saw teeth / spikes around ring
      ctx.fillStyle = glowColor;
      const teeth = 8;
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2 + elapsed * 0.6;
        const tx = Math.cos(a) * 28;
        const ty = Math.sin(a) * 14;
        ctx.beginPath();
        ctx.moveTo(tx - 4, ty + 2);
        ctx.lineTo(tx, ty - 14);
        ctx.lineTo(tx + 4, ty + 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      break;
    }

    // ─────────────────────────────────────────────
    // 3. Summoned Weapons (pointing RIGHT at angle=0)
    // ─────────────────────────────────────────────
    case 'sword': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Outer aura glow
      ctx.fillStyle = `${primaryColor}55`;
      ctx.beginPath();
      ctx.moveTo(42, 0);
      ctx.lineTo(-14, -9);
      ctx.lineTo(-22, 0);
      ctx.lineTo(-14, 9);
      ctx.closePath();
      ctx.fill();

      // Blade
      ctx.fillStyle = secondaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(38, 0);
      ctx.lineTo(24, -5);
      ctx.lineTo(-14, -4.5);
      ctx.lineTo(-14, 4.5);
      ctx.lineTo(24, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crossguard & hilt
      ctx.fillStyle = primaryColor;
      ctx.fillRect(-18, -11, 5, 22);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(-30, -2.6, 12, 5.2);
      ctx.restore();
      break;
    }

    case 'blade': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Curved saber blade
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(38, -2);
      ctx.quadraticCurveTo(10, -14, -18, -4);
      ctx.lineTo(-16, 4);
      ctx.quadraticCurveTo(12, 2, 38, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Handle
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-30, -2.5, 13, 5);
      ctx.restore();
      break;
    }

    case 'spear': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Shaft
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(18, 0);
      ctx.stroke();

      // Spearhead
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(42, 0);
      ctx.lineTo(14, -8);
      ctx.lineTo(20, 0);
      ctx.lineTo(14, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'hammer': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Handle
      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();

      // Massive hammer head
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(6, -18, 22, 36, 5);
      ctx.fill();
      ctx.stroke();

      // Core rune
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(17, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'bow': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Curved bow limbs
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-10, 0, 26, -1.15, 1.15);
      ctx.stroke();
      // Bowstring
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(-10, 0);
      ctx.lineTo(0, 24);
      ctx.stroke();
      // Nocked arrow
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(28, 0);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'arrow': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-28, 0);
      ctx.lineTo(20, 0);
      ctx.stroke();
      // Tip
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.moveTo(32, 0);
      ctx.lineTo(16, -6);
      ctx.lineTo(20, 0);
      ctx.lineTo(16, 6);
      ctx.closePath();
      ctx.fill();
      // Fletching
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.lineTo(-29, -6);
      ctx.moveTo(-20, 0);
      ctx.lineTo(-29, 6);
      ctx.stroke();
      ctx.restore();
      break;
    }

    // ─────────────────────────────────────────────
    // 4. Nature
    // ─────────────────────────────────────────────
    case 'tree': {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 28, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trunk
      ctx.fillStyle = '#5c4033';
      ctx.fillRect(-7, -26, 14, 38);

      // Foliage crown layers
      const sway = Math.sin(elapsed * 2 + seed) * 2;
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.arc(sway - 12, -32, 18, 0, Math.PI * 2);
      ctx.arc(sway + 12, -32, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sway, -44, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'thorn': {
      ctx.save();
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) {
        const ox = i * 11;
        const h = i === 0 ? 44 : 28;
        ctx.beginPath();
        ctx.moveTo(ox - 6, 8);
        ctx.quadraticCurveTo(ox + i * 6, -h * 0.5, ox + i * 8, -h);
        ctx.quadraticCurveTo(ox + 2, -h * 0.4, ox + 6, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'rock': {
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 10, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = element === 'earth' ? '#78716c' : primaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, 8);
      ctx.lineTo(-18, -16);
      ctx.lineTo(-3, -28);
      ctx.lineTo(15, -20);
      ctx.lineTo(22, 4);
      ctx.lineTo(8, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Facet highlight
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.moveTo(-18, -16);
      ctx.lineTo(-3, -28);
      ctx.lineTo(4, -6);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'flower': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const petals = 6;
      const spin = elapsed * 0.9 + seed;
      for (let i = 0; i < petals; i++) {
        ctx.save();
        ctx.rotate(spin + (i * Math.PI * 2) / petals);
        ctx.fillStyle = primaryColor;
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(15, 0, 13, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    // ─────────────────────────────────────────────
    // 5. Beasts (Dragon ONLY when shape === 'dragon')
    // ─────────────────────────────────────────────
    case 'dragon': {
      drawSegmentedFireDragon2D(ctx, 0, 0, 0, 0.56, elapsed, 0.95, seed, 12, 0.9, 0.9);
      break;
    }

    case 'phoenix': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const flap = Math.sin(elapsed * 16 + seed) * 14;
      // Glowing wings
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.quadraticCurveTo(-4, -26 - flap, -30, -34 - flap);
      ctx.quadraticCurveTo(-18, -8, -8, 0);
      ctx.quadraticCurveTo(-18, 8, -30, 34 + flap);
      ctx.quadraticCurveTo(-4, 26 + flap, 18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tail ribbons
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.quadraticCurveTo(-30, Math.sin(elapsed * 12) * 12, -46, Math.cos(elapsed * 10) * 10);
      ctx.stroke();

      // Head & crest
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(16, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'tiger':
    case 'wolf': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Sweeping spirit beast head silhouette facing right
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(28, 0);
      ctx.lineTo(10, -14);
      ctx.lineTo(0, -24); // ear
      ctx.lineTo(-8, -12);
      ctx.lineTo(-30, -8 + Math.sin(elapsed * 14 + seed) * 5);
      ctx.lineTo(-18, 0);
      ctx.lineTo(-30, 8 + Math.sin(elapsed * 14 + seed) * 5);
      ctx.lineTo(-8, 12);
      ctx.lineTo(0, 22);
      ctx.lineTo(10, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(12, -5, 2.8, 0, Math.PI * 2);
      ctx.arc(12, 5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'snake': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const px = 22 - i * 6.4;
        const py = Math.sin(elapsed * 11 - i * 0.8 + seed) * (6 + i * 0.7);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Snake head + fangs
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(18, -8);
      ctx.lineTo(14, 0);
      ctx.lineTo(18, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'spirit': {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bob = Math.sin(elapsed * 6 + seed) * 4;
      // Wisp tail
      ctx.fillStyle = `${primaryColor}99`;
      ctx.beginPath();
      ctx.arc(0, bob, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-14, bob + 4);
      ctx.quadraticCurveTo(0, bob + 32, 14, bob + 4);
      ctx.closePath();
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-5, bob - 2, 2.8, 0, Math.PI * 2);
      ctx.arc(5, bob - 2, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      break;
    }

    // ─────────────────────────────────────────────
    // 6. Basic Energy Ring / Orb Fallback (NEVER Dragon!)
    // ─────────────────────────────────────────────
    case 'orb':
    default: {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const pulse = 0.9 + 0.1 * Math.sin(elapsed * 6 + seed);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24 * pulse);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.38, glowColor);
      grad.addColorStop(0.75, `${primaryColor}88`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 24 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
  }

  ctx.restore();
}
