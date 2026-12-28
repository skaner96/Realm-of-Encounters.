let srpgCtx: AudioContext | null = null;

function ctx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!srpgCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctor) srpgCtx = new Ctor();
  }
  if (srpgCtx && srpgCtx.state === 'suspended') srpgCtx.resume().catch(() => {});
  return srpgCtx;
}

export function sfxStep(muted: boolean): void {
  if (muted) return;
  const c = ctx();
  if (!c) return;
  const n = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(320, n);
  o.frequency.exponentialRampToValueAtTime(140, n + 0.055);
  g.gain.setValueAtTime(0.09, n);
  g.gain.exponentialRampToValueAtTime(0.001, n + 0.06);
  o.connect(g).connect(c.destination);
  o.start(n);
  o.stop(n + 0.065);
}

export function sfxAttack(muted: boolean, magic = false): void {
  if (muted) return;
  const c = ctx();
  if (!c) return;
  const n = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = magic ? 'sawtooth' : 'square';
  o.frequency.setValueAtTime(magic ? 640 : 220, n);
  o.frequency.exponentialRampToValueAtTime(magic ? 180 : 65, n + 0.16);
  g.gain.setValueAtTime(0.11, n);
  g.gain.exponentialRampToValueAtTime(0.001, n + 0.18);
  o.connect(g).connect(c.destination);
  o.start(n);
  o.stop(n + 0.19);
}

export function sfxHeal(muted: boolean): void {
  if (muted) return;
  const c = ctx();
  if (!c) return;
  [523.25, 659.25, 783.99].forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    const t = c.currentTime + i * 0.065;
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.3);
  });
}

export function sfxLoot(muted: boolean): void {
  if (muted) return;
  const c = ctx();
  if (!c) return;
  [784, 987.77, 1318.5].forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    const t = c.currentTime + i * 0.07;
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.34);
  });
}

export function sfxGachaSpin(muted: boolean): void {
  if (muted) return;
  const c = ctx();
  if (!c) return;
  for (let i = 0; i < 6; i++) {
    const o = c.createOscillator();
    const g = c.createGain();
    const t = c.currentTime + i * 0.085;
    o.type = 'sine';
    o.frequency.setValueAtTime(420 + i * 75, t);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.1);
  }
}

export function sfxSSRReveal(muted: boolean): void {
  if (muted) return;
  const c = ctx();
  if (!c) return;
  [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    const t = c.currentTime + i * 0.08;
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.13, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.5);
  });
}
