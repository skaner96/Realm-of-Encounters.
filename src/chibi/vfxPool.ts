// Zero-allocation fixed-capacity Object Pool for 2D Canvas combat VFX
// Covers Shockwave Rings, Reflect Beams, Homing HP/MP Leech Orbs, Status/DoT Particles, and Sweep Dragons.
import { drawSegmentedFireDragon2D } from './dropVfx.ts';
import { drawModularShape2D } from './modularShapeRenderer.ts';
import type { ModularElementKind, ModularShapeKind } from './types.ts';

export type StatusParticleKind = 'smoke' | 'flame' | 'blood_qi' | 'wind_streak' | 'spark';

export interface SkyFallImpactEvent {
  x: number;
  y: number;
  radius: number;
  damage: number;
  element: ModularElementKind;
  color: string;
  glow: string;
  skillColor: string;
}

export interface OrbitObjectSnapshot {
  x: number;
  y: number;
  radius: number;
  damage: number;
  color: string;
  glow: string;
  index: number;
  hitCd: number;
}

interface PooledRing {
  x: number;
  y: number;
  maxRadius: number;
  color: string;
  glow: string;
  life: number;
  maxLife: number;
  lineWidth: number;
  filled: boolean;
}

interface PooledBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  glow: string;
  life: number;
  maxLife: number;
  seed: number;
}

interface PooledLeechOrb {
  x: number;
  y: number;
  startX: number;
  startY: number;
  perpOffset: number;
  color: string;
  glow: string;
  life: number;
  maxLife: number;
  kind: 'hp' | 'mp';
}

interface PooledStatusParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: StatusParticleKind;
}

interface PooledSweepDragon {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  scale: number;
  color: string;
  glow: string;
  life: number;
  maxLife: number;
  phase: number;
}

interface PooledSkyFall {
  targetX: number;
  targetY: number;
  startOffsetX: number;
  startOffsetY: number;
  delay: number;
  fallDuration: number;
  fallElapsed: number;
  shape: ModularShapeKind;
  element: ModularElementKind;
  color: string;
  secondary: string;
  glow: string;
  radius: number;
  damage: number;
  scale: number;
  skillColor: string;
  seed: number;
}

interface PooledOrbitObject {
  angle: number;
  orbitRadius: number;
  angularSpeed: number;
  life: number;
  maxLife: number;
  hitCd: number;
  x: number;
  y: number;
  shape: ModularShapeKind;
  element: ModularElementKind;
  color: string;
  secondary: string;
  glow: string;
  damage: number;
  scale: number;
  seed: number;
}

interface PooledEruptObject {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  shape: ModularShapeKind;
  element: ModularElementKind;
  color: string;
  secondary: string;
  glow: string;
  radius: number;
  scale: number;
  seed: number;
}

const MAX_RINGS = 48;
const MAX_BEAMS = 24;
const MAX_LEECH = 64;
const MAX_STATUS_P = 96;
const MAX_SWEEP_DRAGONS = 16;
const MAX_SKY_FALL = 24;
const MAX_ORBIT = 16;
const MAX_ERUPT = 20;

export class VfxEffectPool {
  private rings: PooledRing[] = Array.from({ length: MAX_RINGS }, () => ({
    x: 0,
    y: 0,
    maxRadius: 60,
    color: '#fde047',
    glow: '#ffffff',
    life: 0,
    maxLife: 1,
    lineWidth: 3,
    filled: false,
  }));
  private ringCount = 0;

  private beams: PooledBeam[] = Array.from({ length: MAX_BEAMS }, () => ({
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
    color: '#facc15',
    glow: '#38bdf8',
    life: 0,
    maxLife: 1,
    seed: 0,
  }));
  private beamCount = 0;

  private leeches: PooledLeechOrb[] = Array.from({ length: MAX_LEECH }, () => ({
    x: 0,
    y: 0,
    startX: 0,
    startY: 0,
    perpOffset: 0,
    color: '#10b981',
    glow: '#6ee7b7',
    life: 0,
    maxLife: 1,
    kind: 'hp',
  }));
  private leechCount = 0;

  private particles: PooledStatusParticle[] = Array.from({ length: MAX_STATUS_P }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    color: '#fb923c',
    life: 0,
    maxLife: 1,
    kind: 'flame',
  }));
  private particleCount = 0;

  private sweepDragons: PooledSweepDragon[] = Array.from({ length: MAX_SWEEP_DRAGONS }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    scale: 1,
    color: '#f59e0b',
    glow: '#fef08a',
    life: 0,
    maxLife: 1,
    phase: 0,
  }));
  private sweepDragonCount = 0;

  private skyFalls: PooledSkyFall[] = Array.from({ length: MAX_SKY_FALL }, () => ({
    targetX: 0,
    targetY: 0,
    startOffsetX: -90,
    startOffsetY: -340,
    delay: 0,
    fallDuration: 0.42,
    fallElapsed: 0,
    shape: 'orb',
    element: 'arcane',
    color: '#a78bfa',
    secondary: '#c4b5fd',
    glow: '#f1f5f9',
    radius: 72,
    damage: 0,
    scale: 1,
    skillColor: '#a78bfa',
    seed: 0,
  }));
  private skyFallCount = 0;

  private orbits: PooledOrbitObject[] = Array.from({ length: MAX_ORBIT }, () => ({
    angle: 0,
    orbitRadius: 92,
    angularSpeed: 3.4,
    life: 0,
    maxLife: 1,
    hitCd: 0,
    x: 0,
    y: 0,
    shape: 'orb',
    element: 'arcane',
    color: '#a78bfa',
    secondary: '#c4b5fd',
    glow: '#f1f5f9',
    damage: 0,
    scale: 1,
    seed: 0,
  }));
  private orbitCount = 0;

  private erupts: PooledEruptObject[] = Array.from({ length: MAX_ERUPT }, () => ({
    x: 0,
    y: 0,
    life: 0,
    maxLife: 1,
    shape: 'thorn',
    element: 'earth',
    color: '#a1887f',
    secondary: '#78716c',
    glow: '#e7e5e4',
    radius: 68,
    scale: 1,
    seed: 0,
  }));
  private eruptCount = 0;

  public clear() {
    this.ringCount = 0;
    this.beamCount = 0;
    this.leechCount = 0;
    this.particleCount = 0;
    this.sweepDragonCount = 0;
    this.skyFallCount = 0;
    this.orbitCount = 0;
    this.eruptCount = 0;
  }

  public emitRing(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    glow = '#ffffff',
    duration = 0.48,
    lineWidth = 4,
    filled = false
  ) {
    const idx = this.ringCount < MAX_RINGS ? this.ringCount++ : 0;
    const r = this.rings[idx];
    r.x = x;
    r.y = y;
    r.maxRadius = maxRadius;
    r.color = color;
    r.glow = glow;
    r.life = duration;
    r.maxLife = duration;
    r.lineWidth = lineWidth;
    r.filled = filled;
  }

  public emitBeam(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color = '#facc15',
    glow = '#38bdf8',
    duration = 0.34
  ) {
    const idx = this.beamCount < MAX_BEAMS ? this.beamCount++ : 0;
    const b = this.beams[idx];
    b.x1 = x1;
    b.y1 = y1;
    b.x2 = x2;
    b.y2 = y2;
    b.color = color;
    b.glow = glow;
    b.life = duration;
    b.maxLife = duration;
    b.seed = Math.random() * 100;
  }

  public emitLeechOrb(
    startX: number,
    startY: number,
    kind: 'hp' | 'mp',
    count = 1
  ) {
    for (let c = 0; c < count; c++) {
      const idx = this.leechCount < MAX_LEECH ? this.leechCount++ : c % MAX_LEECH;
      const o = this.leeches[idx];
      const jitterX = (Math.random() - 0.5) * 20;
      const jitterY = (Math.random() - 0.5) * 16;
      o.startX = startX + jitterX;
      o.startY = startY + jitterY;
      o.x = o.startX;
      o.y = o.startY;
      o.perpOffset = (Math.random() - 0.5) * 76;
      o.kind = kind;
      o.color = kind === 'hp' ? '#ef4444' : '#38bdf8';
      o.glow = kind === 'hp' ? '#fca5a5' : '#a5f3fc';
      const dur = 0.36 + Math.random() * 0.16;
      o.life = dur;
      o.maxLife = dur;
    }
  }

  public emitParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    duration: number,
    kind: StatusParticleKind
  ) {
    const idx = this.particleCount < MAX_STATUS_P ? this.particleCount++ : Math.floor(Math.random() * MAX_STATUS_P);
    const p = this.particles[idx];
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.size = size;
    p.color = color;
    p.life = duration;
    p.maxLife = duration;
    p.kind = kind;
  }

  public emitSweepDragon(
    x: number,
    y: number,
    angle: number,
    speed = 560,
    scale = 1.0,
    duration = 0.85,
    color = '#f59e0b',
    glow = '#fef08a',
    phase = 0
  ) {
    const idx =
      this.sweepDragonCount < MAX_SWEEP_DRAGONS
        ? this.sweepDragonCount++
        : Math.floor(Math.random() * MAX_SWEEP_DRAGONS);
    const d = this.sweepDragons[idx];
    d.x = x;
    d.y = y;
    d.vx = Math.cos(angle) * speed;
    d.vy = Math.sin(angle) * speed;
    d.angle = angle;
    d.scale = scale;
    d.color = color;
    d.glow = glow;
    d.life = duration;
    d.maxLife = duration;
    d.phase = phase;
  }

  public emitSkyFall(
    targetX: number,
    targetY: number,
    shape: ModularShapeKind,
    element: ModularElementKind,
    color: string,
    secondary: string,
    glow: string,
    radius: number,
    damage: number,
    delay = 0,
    scale = 1,
    skillColor = color
  ) {
    const idx =
      this.skyFallCount < MAX_SKY_FALL
        ? this.skyFallCount++
        : Math.floor(Math.random() * MAX_SKY_FALL);
    const sf = this.skyFalls[idx];
    sf.targetX = targetX;
    sf.targetY = targetY;
    sf.startOffsetX = -70 - Math.random() * 60;
    sf.startOffsetY = -300 - Math.random() * 90;
    sf.delay = delay;
    sf.fallDuration = 0.36 + Math.random() * 0.14;
    sf.fallElapsed = 0;
    sf.shape = shape;
    sf.element = element;
    sf.color = color;
    sf.secondary = secondary;
    sf.glow = glow;
    sf.radius = radius;
    sf.damage = damage;
    sf.scale = scale;
    sf.skillColor = skillColor;
    sf.seed = Math.random() * 100;
  }

  public emitOrbitObject(
    ownerX: number,
    ownerY: number,
    angleOffset: number,
    orbitRadius: number,
    life: number,
    shape: ModularShapeKind,
    element: ModularElementKind,
    color: string,
    secondary: string,
    glow: string,
    damage: number,
    scale = 1
  ) {
    const idx =
      this.orbitCount < MAX_ORBIT
        ? this.orbitCount++
        : Math.floor(Math.random() * MAX_ORBIT);
    const ob = this.orbits[idx];
    ob.angle = angleOffset;
    ob.orbitRadius = orbitRadius;
    ob.angularSpeed = 3.4;
    ob.life = life;
    ob.maxLife = life;
    ob.hitCd = 0;
    ob.x = ownerX + Math.cos(angleOffset) * orbitRadius;
    ob.y = ownerY + Math.sin(angleOffset) * orbitRadius * 0.72;
    ob.shape = shape;
    ob.element = element;
    ob.color = color;
    ob.secondary = secondary;
    ob.glow = glow;
    ob.damage = damage;
    ob.scale = scale;
    ob.seed = Math.random() * 100;
  }

  public emitEruptObject(
    x: number,
    y: number,
    shape: ModularShapeKind,
    element: ModularElementKind,
    color: string,
    secondary: string,
    glow: string,
    radius: number,
    life = 1.05,
    scale = 1
  ) {
    const idx =
      this.eruptCount < MAX_ERUPT
        ? this.eruptCount++
        : Math.floor(Math.random() * MAX_ERUPT);
    const er = this.erupts[idx];
    er.x = x;
    er.y = y;
    er.life = life;
    er.maxLife = life;
    er.shape = shape;
    er.element = element;
    er.color = color;
    er.secondary = secondary;
    er.glow = glow;
    er.radius = radius;
    er.scale = scale;
    er.seed = Math.random() * 100;
  }

  public forEachOrbitObject(
    cb: (x: number, y: number, damage: number, color: string, glow: string, canHit: boolean, markHit: () => void) => void
  ) {
    for (let i = 0; i < this.orbitCount; i++) {
      const ob = this.orbits[i];
      const ref = ob;
      cb(ob.x, ob.y, ob.damage, ob.color, ob.glow, ob.hitCd <= 0, () => {
        ref.hitCd = 0.34;
      });
    }
  }

  public update(
    dt: number,
    playerX: number,
    playerY: number,
    onSkyFallImpact?: (ev: SkyFallImpactEvent) => void
  ) {
    // 1. Update rings (swap-remove)
    for (let i = this.ringCount - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        const last = --this.ringCount;
        if (i !== last) {
          const tmp = this.rings[i];
          this.rings[i] = this.rings[last];
          this.rings[last] = tmp;
        }
      }
    }

    // 2. Update reflect beams
    for (let i = this.beamCount - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        const last = --this.beamCount;
        if (i !== last) {
          const tmp = this.beams[i];
          this.beams[i] = this.beams[last];
          this.beams[last] = tmp;
        }
      }
    }

    // 3. Update homing leech orbs toward hero center
    for (let i = this.leechCount - 1; i >= 0; i--) {
      const o = this.leeches[i];
      o.life -= dt;
      if (o.life <= 0) {
        const last = --this.leechCount;
        if (i !== last) {
          const tmp = this.leeches[i];
          this.leeches[i] = this.leeches[last];
          this.leeches[last] = tmp;
        }
        continue;
      }
      const prog = 1 - o.life / o.maxLife;
      const ease = prog * prog;
      const dx = playerX - o.startX;
      const dy = playerY - o.startY;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      const arc = Math.sin(prog * Math.PI) * o.perpOffset;
      o.x = o.startX + dx * ease + nx * arc;
      o.y = o.startY + dy * ease + ny * arc;
    }

    // 4. Update status/DoT particles
    for (let i = this.particleCount - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        const last = --this.particleCount;
        if (i !== last) {
          const tmp = this.particles[i];
          this.particles[i] = this.particles[last];
          this.particles[last] = tmp;
        }
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') {
        p.vy += 280 * dt;
      } else if (p.kind === 'flame' || p.kind === 'blood_qi') {
        p.vx *= Math.pow(0.25, dt);
      }
    }

    // 5. Update pooled golden sweep dragons
    for (let i = this.sweepDragonCount - 1; i >= 0; i--) {
      const d = this.sweepDragons[i];
      d.life -= dt;
      if (d.life <= 0) {
        const last = --this.sweepDragonCount;
        if (i !== last) {
          const tmp = this.sweepDragons[i];
          this.sweepDragons[i] = this.sweepDragons[last];
          this.sweepDragons[last] = tmp;
        }
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
    }

    // 6. Update pooled sky-fall drops (rain of swords/rocks/meteors/etc.)
    for (let i = this.skyFallCount - 1; i >= 0; i--) {
      const sf = this.skyFalls[i];
      if (sf.delay > 0) {
        sf.delay -= dt;
        continue;
      }
      sf.fallElapsed += dt;
      if (sf.fallElapsed >= sf.fallDuration) {
        const tx = sf.targetX;
        const ty = sf.targetY;
        const rad = sf.radius;
        const dmg = sf.damage;
        const elem = sf.element;
        const col = sf.color;
        const glw = sf.glow;
        const skCol = sf.skillColor;

        // Swap-remove first to avoid re-entrancy issues
        const last = --this.skyFallCount;
        if (i !== last) {
          const tmp = this.skyFalls[i];
          this.skyFalls[i] = this.skyFalls[last];
          this.skyFalls[last] = tmp;
        }

        this.emitRing(tx, ty, rad, col, glw, 0.38, 3.2, true);
        if (onSkyFallImpact) {
          onSkyFallImpact({
            x: tx,
            y: ty,
            radius: rad,
            damage: dmg,
            element: elem,
            color: col,
            glow: glw,
            skillColor: skCol,
          });
        }
      }
    }

    // 7. Update pooled orbiting objects around player
    for (let i = this.orbitCount - 1; i >= 0; i--) {
      const ob = this.orbits[i];
      ob.life -= dt;
      if (ob.life <= 0) {
        const last = --this.orbitCount;
        if (i !== last) {
          const tmp = this.orbits[i];
          this.orbits[i] = this.orbits[last];
          this.orbits[last] = tmp;
        }
        continue;
      }
      ob.angle += ob.angularSpeed * dt;
      ob.hitCd = Math.max(0, ob.hitCd - dt);
      ob.x = playerX + Math.cos(ob.angle) * ob.orbitRadius;
      ob.y = playerY + Math.sin(ob.angle) * ob.orbitRadius * 0.72;
    }

    // 8. Update pooled erupting ground objects
    for (let i = this.eruptCount - 1; i >= 0; i--) {
      const er = this.erupts[i];
      er.life -= dt;
      if (er.life <= 0) {
        const last = --this.eruptCount;
        if (i !== last) {
          const tmp = this.erupts[i];
          this.erupts[i] = this.erupts[last];
          this.erupts[last] = tmp;
        }
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D, elapsed: number) {
    if (
      this.ringCount === 0 &&
      this.beamCount === 0 &&
      this.leechCount === 0 &&
      this.particleCount === 0 &&
      this.sweepDragonCount === 0 &&
      this.skyFallCount === 0 &&
      this.orbitCount === 0 &&
      this.eruptCount === 0
    ) {
      return;
    }

    ctx.save();

    // 1. Shockwave & Guard Rings
    for (let i = 0; i < this.ringCount; i++) {
      const r = this.rings[i];
      const prog = 1 - r.life / r.maxLife;
      const alpha = Math.max(0, 1 - prog);
      const curR = Math.max(4, r.maxRadius * (0.2 + 0.8 * prog));

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      if (r.filled) {
        const grad = ctx.createRadialGradient(r.x, r.y, curR * 0.25, r.x, r.y, curR);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.7, `${r.color}44`);
        grad.addColorStop(0.92, `${r.glow}88`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(r.x, r.y, curR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(1.2, r.lineWidth * (1 - prog * 0.65));
      ctx.beginPath();
      ctx.arc(r.x, r.y, curR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = r.glow;
      ctx.lineWidth = Math.max(1, r.lineWidth * 0.45 * (1 - prog * 0.5));
      ctx.beginPath();
      ctx.arc(r.x, r.y, curR * 0.86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Jagged Reflect Lightning / Counter Beams
    for (let i = 0; i < this.beamCount; i++) {
      const b = this.beams[i];
      const alpha = Math.max(0, b.life / b.maxLife);
      const dx = b.x2 - b.x1;
      const dy = b.y2 - b.y1;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / dist;
      const ny = dx / dist;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Outer colored shock arc
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = b.glow;
      ctx.lineWidth = 6.5 * alpha;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      const segs = 6;
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const jag = Math.sin(elapsed * 48 + s * 3.1 + b.seed) * 16 * Math.sin(t * Math.PI);
        ctx.lineTo(b.x1 + dx * t + nx * jag, b.y1 + dy * t + ny * jag);
      }
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // Inner bright core
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.6 * alpha;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Homing Leech Orbs (HP & MP)
    for (let i = 0; i < this.leechCount; i++) {
      const o = this.leeches[i];
      const alpha = Math.min(1, (o.life / o.maxLife) * 2.2);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = alpha;
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.arc(o.x, o.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = o.glow;
      ctx.beginPath();
      ctx.arc(o.x, o.y, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Status & DoT Pooled Particles
    for (let i = 0; i < this.particleCount; i++) {
      const p = this.particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      if (p.kind === 'smoke') {
        ctx.globalAlpha = alpha * 0.65;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (1 - alpha) * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'wind_streak') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.5, p.size * 0.45);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.09, p.y - p.vy * 0.09);
        ctx.stroke();
      } else if (p.kind === 'flame') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.88;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - p.size * 1.4);
        ctx.quadraticCurveTo(p.x + p.size, p.y, p.x, p.y + p.size * 0.8);
        ctx.quadraticCurveTo(p.x - p.size, p.y, p.x, p.y - p.size * 1.4);
        ctx.fill();
      } else if (p.kind === 'blood_qi') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.86;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // spark
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.vx * 0.04, p.y + p.vy * 0.04);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Pooled Erupting Ground Objects (spikes, thorns, rocks, pillars, weapons rising from earth)
    for (let i = 0; i < this.eruptCount; i++) {
      const er = this.erupts[i];
      const tNorm = 1 - er.life / er.maxLife;
      const rise =
        tNorm < 0.22
          ? tNorm / 0.22
          : tNorm > 0.72
            ? Math.max(0, (1 - tNorm) / 0.28)
            : 1;
      const easeRise = 1 - (1 - rise) * (1 - rise);

      ctx.save();
      ctx.translate(er.x, er.y + (1 - easeRise) * 26);
      // Ground crack ring
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = er.color;
      ctx.globalAlpha = Math.max(0, 0.75 * rise);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 6, er.radius * 0.6, er.radius * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const isWeapon =
        er.shape === 'sword' ||
        er.shape === 'blade' ||
        er.shape === 'spear' ||
        er.shape === 'arrow' ||
        er.shape === 'hammer';
      drawModularShape2D(
        ctx,
        er.shape,
        er.element,
        er.color,
        er.secondary,
        er.glow,
        er.scale * (0.55 + 0.55 * easeRise),
        elapsed,
        isWeapon ? -Math.PI * 0.5 : 0,
        { alpha: Math.min(1, rise * 1.15), seed: er.seed }
      );
      ctx.restore();
    }

    // 6. Pooled Sky-Fall Drops (with ground warning shadow ring!)
    for (let i = 0; i < this.skyFallCount; i++) {
      const sf = this.skyFalls[i];
      if (sf.delay > 0) {
        // Subtle telegraph ring while queued
        ctx.save();
        ctx.strokeStyle = sf.color;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(sf.targetX, sf.targetY, sf.radius * 0.58, sf.radius * 0.26, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      const p = Math.min(1, sf.fallElapsed / sf.fallDuration);
      const easeP = p * p;
      const curX = sf.targetX + sf.startOffsetX * (1 - easeP);
      const curY = sf.targetY + sf.startOffsetY * (1 - easeP);
      const ang = Math.atan2(-sf.startOffsetY, -sf.startOffsetX);

      // Growing target shadow on ground
      ctx.save();
      ctx.fillStyle = `${sf.color}38`;
      ctx.strokeStyle = sf.glow;
      ctx.globalAlpha = 0.3 + 0.55 * easeP;
      ctx.lineWidth = 1.8;
      const warnR = sf.radius * (0.35 + 0.45 * easeP);
      ctx.beginPath();
      ctx.ellipse(sf.targetX, sf.targetY, warnR, warnR * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Falling modular shape
      ctx.save();
      ctx.translate(curX, curY);
      drawModularShape2D(
        ctx,
        sf.shape,
        sf.element,
        sf.color,
        sf.secondary,
        sf.glow,
        sf.scale,
        elapsed,
        sf.shape === 'rock' || sf.shape === 'flower' ? elapsed * 5 + sf.seed : ang,
        { alpha: Math.min(1, 0.45 + p * 0.8), seed: sf.seed }
      );
      ctx.restore();
    }

    // 7. Pooled Orbiting Objects around player
    for (let i = 0; i < this.orbitCount; i++) {
      const ob = this.orbits[i];
      const fade = Math.min(1, ob.life * 2.5);
      ctx.save();
      ctx.translate(ob.x, ob.y);
      drawModularShape2D(
        ctx,
        ob.shape,
        ob.element,
        ob.color,
        ob.secondary,
        ob.glow,
        ob.scale,
        elapsed,
        ob.angle + Math.PI * 0.5,
        { alpha: Math.max(0.2, fade), seed: ob.seed }
      );
      ctx.restore();
    }

    // 8. Pooled Multi-Segment Fire Dragons (ONLY when explicitly dragon skills emit them)
    if (this.sweepDragonCount > 0) {
      const atten =
        this.sweepDragonCount > 3
          ? Math.max(0.45, 1 - (this.sweepDragonCount - 3) * 0.08)
          : 1;
      for (let i = 0; i < this.sweepDragonCount; i++) {
        const d = this.sweepDragons[i];
        const tNorm = Math.max(0, d.life / d.maxLife);
        const fadeIn = Math.min(1, (1 - tNorm) * 6 + 0.18);
        const fadeOut = Math.min(1, tNorm * 2.2);
        const alpha = fadeIn * fadeOut;
        const segCount = this.sweepDragonCount >= 6 ? 12 : 15;
        drawSegmentedFireDragon2D(
          ctx,
          d.x,
          d.y,
          d.angle,
          d.scale * 0.62,
          elapsed,
          alpha,
          d.phase,
          segCount,
          0.92,
          atten
        );
      }
    }

    ctx.restore();
  }
}
