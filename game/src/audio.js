// Emberwick Vale — tiny synthesized sound effects (Web Audio, no audio files).
// Every sound is generated in code so the game loads nothing over the network.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 900;
    const gain = ctx.createGain();
    gain.gain.value = vol || 0.15;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  chop() { this.noise(0.09, 0.22, 700); this.tone(140, 0.08, 'triangle', 0.14, 70); }
  rock() { this.noise(0.07, 0.18, 1600); this.tone(220, 0.06, 'square', 0.05, 160); }
  pickup() { this.tone(620, 0.1, 'sine', 0.12, 940); }
  eat() { this.tone(420, 0.09, 'sine', 0.12, 300); setTimeout(() => this.tone(520, 0.09, 'sine', 0.1, 360), 90); }
  build() { this.tone(180, 0.1, 'triangle', 0.16, 120); setTimeout(() => this.tone(240, 0.12, 'triangle', 0.14, 140), 110); }
  fire() { this.noise(0.35, 0.1, 500); this.tone(90, 0.3, 'sawtooth', 0.05, 60); }
  hurt() { this.tone(220, 0.18, 'sawtooth', 0.14, 90); }
  wolfHit() { this.noise(0.12, 0.2, 500); this.tone(110, 0.14, 'sawtooth', 0.12, 60); }
  growl() { this.tone(70, 0.7, 'sawtooth', 0.1, 48); }
  chime() { this.tone(523, 0.25, 'sine', 0.1); setTimeout(() => this.tone(784, 0.35, 'sine', 0.09), 140); }
  gameOver() { this.tone(392, 0.4, 'triangle', 0.12, 196); setTimeout(() => this.tone(262, 0.7, 'triangle', 0.12, 131), 350); }
}
