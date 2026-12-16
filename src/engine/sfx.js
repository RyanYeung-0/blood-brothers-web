// Zero-dependency Web Audio API dark-fantasy sound synthesizer

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, endFreq, duration, type = 'triangle', gainVal = 0.14, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noise(duration, filterFreq = 1200, filterType = 'bandpass', gainVal = 0.14, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const bufSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  slash() {
    this.noise(0.14, 2400, 'highpass', 0.12);
    this.tone(420, 110, 0.13, 'sawtooth', 0.08);
  }

  heavyHit() {
    this.noise(0.22, 500, 'lowpass', 0.22);
    this.tone(150, 42, 0.22, 'sawtooth', 0.18);
  }

  fire() {
    this.noise(0.35, 650, 'bandpass', 0.18);
    this.tone(240, 75, 0.30, 'sawtooth', 0.09);
  }

  lightning() {
    this.noise(0.18, 3800, 'highpass', 0.16);
    this.tone(1200, 190, 0.16, 'square', 0.07);
    this.tone(860, 140, 0.14, 'sawtooth', 0.06, 0.05);
  }

  frost() {
    this.tone(1480, 920, 0.16, 'sine', 0.09);
    this.tone(1920, 1240, 0.18, 'triangle', 0.08, 0.04);
    this.noise(0.16, 4200, 'bandpass', 0.08, 0.02);
  }

  buff() {
    this.tone(330, 495, 0.22, 'triangle', 0.09, 0);
    this.tone(495, 660, 0.24, 'sine', 0.08, 0.08);
  }

  ward() {
    this.tone(520, 780, 0.25, 'sine', 0.10);
    this.tone(260, 390, 0.28, 'triangle', 0.09, 0.03);
  }

  debuff() {
    this.tone(260, 110, 0.30, 'sawtooth', 0.08);
    this.tone(185, 82, 0.32, 'triangle', 0.08, 0.06);
  }

  heal() {
    this.tone(523, 659, 0.20, 'sine', 0.09, 0);
    this.tone(659, 784, 0.25, 'sine', 0.09, 0.09);
  }

  counter() {
    this.tone(720, 1240, 0.09, 'triangle', 0.11);
    this.slash();
  }

  death() {
    this.tone(180, 48, 0.42, 'sawtooth', 0.12);
    this.noise(0.32, 360, 'lowpass', 0.12);
  }

  step() {
    this.noise(0.08, 420, 'lowpass', 0.09);
    this.tone(110, 60, 0.08, 'sine', 0.07);
  }

  ritual() {
    this.tone(220, 440, 0.35, 'triangle', 0.12, 0);
    this.tone(330, 660, 0.40, 'sine', 0.10, 0.12);
    this.tone(440, 880, 0.45, 'sine', 0.10, 0.24);
  }

  victory() {
    this.tone(392, 392, 0.18, 'triangle', 0.11, 0);
    this.tone(494, 494, 0.18, 'triangle', 0.11, 0.14);
    this.tone(587, 587, 0.22, 'triangle', 0.12, 0.28);
    this.tone(784, 784, 0.48, 'triangle', 0.13, 0.44);
  }

  defeat() {
    this.tone(294, 277, 0.26, 'sawtooth', 0.08, 0);
    this.tone(262, 233, 0.32, 'sawtooth', 0.08, 0.22);
    this.tone(220, 146, 0.55, 'triangle', 0.10, 0.46);
  }

  bossRoar() {
    // Deep cinematic raid-boss slam + guttural dark-fantasy roar
    this.noise(0.75, 320, 'lowpass', 0.24, 0);
    this.noise(0.45, 760, 'bandpass', 0.14, 0.08);
    this.tone(92, 28, 0.65, 'triangle', 0.22, 0);
    this.tone(155, 48, 0.68, 'sawtooth', 0.14, 0.02);
    this.tone(142, 42, 0.64, 'sawtooth', 0.12, 0.05);
    this.tone(240, 96, 0.36, 'sawtooth', 0.07, 0.12);
  }

  dash() {
    this.noise(0.11, 2100, 'bandpass', 0.10, 0);
    this.tone(280, 740, 0.09, 'sine', 0.06, 0);
  }

  projectile(style = 'fire') {
    if (style === 'frost') {
      this.tone(1320, 1860, 0.11, 'sine', 0.07, 0);
      this.noise(0.11, 3600, 'bandpass', 0.06, 0);
    } else if (style === 'poison') {
      this.tone(320, 510, 0.12, 'triangle', 0.07, 0);
      this.noise(0.12, 1100, 'bandpass', 0.08, 0);
    } else if (style === 'drain') {
      this.tone(190, 420, 0.14, 'sawtooth', 0.07, 0);
      this.tone(360, 210, 0.13, 'sine', 0.06, 0.03);
    } else if (style === 'shadow') {
      this.tone(260, 98, 0.14, 'sawtooth', 0.08, 0);
      this.noise(0.13, 900, 'bandpass', 0.09, 0);
    } else {
      // fire
      this.noise(0.15, 950, 'bandpass', 0.12, 0);
      this.tone(290, 145, 0.14, 'sawtooth', 0.07, 0);
    }
  }

  impact(heavy = false) {
    if (heavy) {
      this.noise(0.20, 520, 'lowpass', 0.22, 0);
      this.noise(0.11, 2800, 'highpass', 0.11, 0);
      this.tone(165, 38, 0.21, 'sawtooth', 0.16, 0);
      this.tone(95, 32, 0.18, 'triangle', 0.18, 0);
    } else {
      this.noise(0.12, 1400, 'bandpass', 0.13, 0);
      this.tone(220, 68, 0.11, 'triangle', 0.12, 0);
    }
  }

  shadow() {
    this.noise(0.24, 820, 'bandpass', 0.14, 0);
    this.tone(240, 74, 0.24, 'sawtooth', 0.10, 0);
    this.tone(520, 180, 0.18, 'sine', 0.06, 0.04);
  }

  drain() {
    this.tone(210, 420, 0.22, 'sawtooth', 0.09, 0);
    this.tone(420, 630, 0.20, 'sine', 0.08, 0.09);
    this.noise(0.20, 1050, 'bandpass', 0.09, 0);
  }

  comboTick(count = 2) {
    const base = 420 + Math.min(8, Math.max(0, count - 2)) * 75;
    this.tone(base, base * 1.24, 0.085, 'triangle', 0.08, 0);
  }

  playVfx(vfx) {
    if (!vfx) return this.slash();
    if (vfx.includes('fire')) return this.fire();
    if (vfx.includes('lightning')) return this.lightning();
    if (vfx.includes('frost')) return this.frost();
    if (vfx.includes('shadow')) return this.shadow();
    if (vfx.includes('drain')) return this.drain();
    if (vfx.includes('ward')) return this.ward();
    if (vfx.includes('buff')) return this.buff();
    if (vfx.includes('debuff') || vfx.includes('poison')) return this.debuff();
    if (vfx.includes('heal') || vfx.includes('survive')) return this.heal();
    if (vfx.includes('counter')) return this.counter();
    if (vfx.includes('heavy') || vfx.includes('aoe')) return this.heavyHit();
    return this.slash();
  }
}

export const sfx = new SoundEngine();
