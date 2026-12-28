class ChibiAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureCtx();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainLevel = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainLevel, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public slash(comboStep: number) {
    const pitch = comboStep === 2 ? 420 : comboStep === 1 ? 340 : 290;
    this.playTone(pitch * 1.4, 95, 0.11, 'sawtooth', 0.045);
    this.playTone(pitch, 130, 0.08, 'triangle', 0.05);
  }

  public dash() {
    this.playTone(540, 140, 0.13, 'sine', 0.06);
    this.playTone(280, 90, 0.14, 'triangle', 0.045, 0.02);
  }

  public hit(crit = false) {
    if (crit) {
      this.playTone(680, 220, 0.12, 'sawtooth', 0.06);
      this.playTone(980, 520, 0.09, 'triangle', 0.055, 0.02);
    } else {
      this.playTone(220, 75, 0.085, 'triangle', 0.065);
    }
  }

  public playerHurt() {
    this.playTone(170, 62, 0.18, 'sawtooth', 0.075);
  }

  public monsterDie() {
    this.playTone(300, 110, 0.15, 'triangle', 0.07);
    this.playTone(460, 240, 0.12, 'sine', 0.05, 0.05);
  }

  public skillDrop() {
    this.playTone(580, 860, 0.11, 'sine', 0.055);
    this.playTone(860, 1120, 0.14, 'triangle', 0.045, 0.06);
  }

  public skillPickup(isRare: boolean) {
    this.playTone(523, 659, 0.1, 'triangle', 0.065);
    this.playTone(659, 784, 0.1, 'triangle', 0.065, 0.06);
    if (isRare) {
      this.playTone(1046, 1318, 0.22, 'sine', 0.075, 0.12);
    }
  }

  public castSkill(kind: string) {
    switch (kind) {
      case 'sky_thunder':
        this.playTone(900, 110, 0.24, 'sawtooth', 0.075);
        break;
      case 'frost_nova':
        this.playTone(1100, 540, 0.22, 'sine', 0.065);
        this.playTone(1480, 820, 0.18, 'triangle', 0.045, 0.04);
        break;
      case 'meteor_fall':
        this.playTone(260, 52, 0.34, 'sawtooth', 0.09);
        break;
      case 'blink_strike':
        this.playTone(760, 180, 0.15, 'sine', 0.07);
        this.playTone(1120, 420, 0.1, 'triangle', 0.06, 0.06);
        break;
      case 'blood_vortex':
        this.playTone(190, 420, 0.28, 'sawtooth', 0.055);
        break;
      case 'shadow_clone':
        this.playTone(380, 620, 0.16, 'sine', 0.065);
        this.playTone(640, 320, 0.22, 'triangle', 0.05, 0.05);
        break;
      case 'necromancy_summon':
        this.playTone(150, 90, 0.3, 'sawtooth', 0.065);
        this.playTone(320, 480, 0.22, 'sine', 0.05, 0.08);
        break;
      case 'condensed_wind':
        this.playTone(880, 360, 0.28, 'sine', 0.07);
        this.playTone(1240, 640, 0.24, 'triangle', 0.045, 0.03);
        break;
      default:
        this.playTone(460, 170, 0.16, 'sawtooth', 0.06);
        break;
    }
  }

  public levelUp() {
    this.playTone(523, 659, 0.14, 'triangle', 0.07);
    this.playTone(659, 784, 0.14, 'triangle', 0.07, 0.08);
    this.playTone(784, 1046, 0.24, 'sine', 0.08, 0.16);
  }

  public equipItem() {
    this.playTone(420, 680, 0.1, 'triangle', 0.06);
    this.playTone(780, 960, 0.12, 'sine', 0.05, 0.05);
  }

  public bossSpawn() {
    this.playTone(130, 58, 0.55, 'sawtooth', 0.09);
    this.playTone(195, 82, 0.5, 'triangle', 0.075, 0.08);
  }

  public enemySkill() {
    this.playTone(320, 130, 0.22, 'sawtooth', 0.06);
    this.playTone(540, 220, 0.18, 'triangle', 0.045, 0.04);
  }

  public goddessBlessing() {
    this.playTone(659, 880, 0.16, 'sine', 0.035);
    this.playTone(880, 1318, 0.22, 'triangle', 0.03, 0.07);
  }

  public forgeStrike() {
    this.playTone(1450, 420, 0.18, 'triangle', 0.075);
    this.playTone(280, 95, 0.14, 'sawtooth', 0.055);
  }

  public forgeSuccess() {
    this.playTone(587, 880, 0.14, 'triangle', 0.075);
    this.playTone(880, 1175, 0.22, 'sine', 0.08, 0.09);
  }

  public forgeFail() {
    this.playTone(210, 82, 0.28, 'sawtooth', 0.07);
    this.playTone(140, 60, 0.26, 'triangle', 0.06, 0.06);
  }

  public gemSocket() {
    this.playTone(980, 1520, 0.15, 'sine', 0.065);
    this.playTone(1280, 1760, 0.12, 'triangle', 0.045, 0.05);
  }
}

export const chibiAudio = new ChibiAudio();
