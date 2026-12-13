// audio.js — every sound in Lanterntide is synthesized with WebAudio:
// waves breathing under the pier, gulls, the cast's whoosh, the plip of the
// bobber, a bite's bright tick, reel clicks, and a little harbour-bell
// arpeggio when a fish lands in the bucket. No audio files, no network.

export class HarbourAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambientOn = false;
  }

  // Browsers insist on a user gesture first; main.js calls this on the
  // first key press or click.
  unlock() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
    this.startWaves();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  noiseBuffer(seconds) {
    const rate = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, Math.ceil(rate * seconds), rate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish, soft
      data[i] = last * 3.2;
    }
    return buf;
  }

  startWaves() {
    if (this.ambientOn || !this.ctx) return;
    this.ambientOn = true;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(4);
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.05;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.028;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    lfo.start();
  }

  tone(freq, dur, { type = 'sine', vol = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, { vol = 0.2, freq = 900, q = 0.8, delay = 0, sweepTo = null } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(dur + 0.1);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + dur * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.1);
  }

  cast() { this.noise(0.45, { vol: 0.16, freq: 500, sweepTo: 1800, q: 1.6 }); }
  splash(big = false) {
    this.noise(big ? 0.7 : 0.35, { vol: big ? 0.34 : 0.2, freq: 1100, sweepTo: 380 });
    this.tone(big ? 220 : 340, 0.22, { vol: 0.1, slideTo: 90 });
  }
  plip() { this.tone(740, 0.14, { vol: 0.14, slideTo: 300 }); }
  nibble() { this.tone(980, 0.07, { type: 'triangle', vol: 0.1 }); }
  bite() {
    this.tone(1320, 0.16, { type: 'triangle', vol: 0.22 });
    this.tone(1760, 0.22, { type: 'triangle', vol: 0.18, delay: 0.07 });
    this.splash(false);
  }
  hook() { this.noise(0.18, { vol: 0.2, freq: 1600, sweepTo: 700 }); this.tone(520, 0.18, { vol: 0.14, slideTo: 880 }); }
  reelClick() { this.noise(0.04, { vol: 0.07, freq: 2600, q: 4 }); }
  strain() { this.tone(150, 0.3, { type: 'sawtooth', vol: 0.045, slideTo: 210 }); }
  snap() { this.noise(0.12, { vol: 0.3, freq: 3200, q: 2 }); this.tone(900, 0.3, { vol: 0.12, slideTo: 160 }); }
  escape() { this.splash(true); this.tone(420, 0.4, { type: 'triangle', vol: 0.12, slideTo: 180 }); }
  gull() {
    const base = 1150 + Math.random() * 250;
    this.tone(base, 0.32, { type: 'sawtooth', vol: 0.028, slideTo: base * 0.72 });
    this.tone(base * 1.04, 0.26, { type: 'sawtooth', vol: 0.022, slideTo: base * 0.7, delay: 0.36 });
  }
  coin() { this.tone(1568, 0.12, { type: 'square', vol: 0.05 }); this.tone(2093, 0.24, { type: 'square', vol: 0.045, delay: 0.07 }); }
  buy() { this.coin(); this.tone(1046, 0.3, { type: 'triangle', vol: 0.14, delay: 0.12 }); }
  denied() { this.tone(196, 0.22, { type: 'triangle', vol: 0.14 }); this.tone(185, 0.3, { type: 'triangle', vol: 0.12, delay: 0.14 }); }
  quota() { // a two-note harbour horn when the quota falls
    this.tone(392, 0.7, { type: 'triangle', vol: 0.16 });
    this.tone(587, 0.9, { type: 'triangle', vol: 0.14, delay: 0.16 });
  }
  caught(rarity) {
    const notes = [523, 659, 784, 1046, 1318, 1568];
    const n = 3 + Math.min(3, rarity);
    for (let i = 0; i < n; i++) {
      this.tone(notes[i], 0.5, { type: 'triangle', vol: 0.16, delay: i * 0.09 });
    }
    this.splash(true);
    this.coin();
  }
  bell() { // the harbour bell at day's end
    for (let i = 0; i < 3; i++) {
      this.tone(659, 1.4, { vol: 0.12, delay: i * 0.55 });
      this.tone(1318, 0.9, { vol: 0.04, delay: i * 0.55 });
    }
  }
}
