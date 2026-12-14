import { WeaponId } from "./constants";

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

interface Station {
  name: string;
  bpm: number;
  chords: number[][];
  style: number;
}

export const STATIONS: Station[] = [
  {
    name: "NEON WAVE 98.3",
    bpm: 104,
    style: 0,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [48, 52, 55],
      [55, 59, 62],
    ],
  },
  {
    name: "MIAMI HEAT 107.7",
    bpm: 118,
    style: 1,
    chords: [
      [50, 53, 57],
      [46, 50, 53],
      [53, 57, 60],
      [48, 52, 55],
    ],
  },
];

export class GameAudio {
  ctx?: AudioContext;
  master!: GainNode;
  music!: GainNode;
  sfx!: GainNode;
  delay!: DelayNode;
  noise!: AudioBuffer;
  station = -1;
  private step = 0;
  private nextTime = 0;
  private timer = 0;
  private engOsc?: OscillatorNode;
  private engOsc2?: OscillatorNode;
  private engGain?: GainNode;
  private engFilter?: BiquadFilterNode;
  private sirenGain?: GainNode;
  private sirenOsc?: OscillatorNode;
  private lastShot = 0;
  private masterVol = 0.85;
  private sfxVol = 0.9;
  private musicVol = 0.65;

  init() {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.masterVol;
    this.master.connect(ctx.destination);
    this.music = ctx.createGain();
    this.music.gain.value = 0.0;
    this.music.connect(this.master);
    this.sfx = ctx.createGain();
    this.sfx.gain.value = this.sfxVol;
    this.sfx.connect(this.master);
    this.delay = ctx.createDelay(1);
    this.delay.delayTime.value = 0.3;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const dl = ctx.createGain();
    dl.gain.value = 0.35;
    this.delay.connect(fb);
    fb.connect(this.delay);
    this.delay.connect(dl);
    dl.connect(this.music);
    const len = ctx.sampleRate * 1.5;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // engine
    this.engOsc = ctx.createOscillator();
    this.engOsc.type = "sawtooth";
    this.engOsc2 = ctx.createOscillator();
    this.engOsc2.type = "square";
    this.engFilter = ctx.createBiquadFilter();
    this.engFilter.type = "lowpass";
    this.engFilter.frequency.value = 400;
    this.engGain = ctx.createGain();
    this.engGain.gain.value = 0;
    this.engOsc.connect(this.engFilter);
    this.engOsc2.connect(this.engFilter);
    this.engFilter.connect(this.engGain);
    this.engGain.connect(this.sfx);
    this.engOsc.start();
    this.engOsc2.start();

    // siren
    this.sirenOsc = ctx.createOscillator();
    this.sirenOsc.type = "triangle";
    this.sirenOsc.frequency.value = 900;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 1.6;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 260;
    lfo.connect(lfoG);
    lfoG.connect(this.sirenOsc.frequency);
    this.sirenGain = ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.sfx);
    this.sirenOsc.start();
    lfo.start();

    this.timer = window.setInterval(() => this.schedule(), 40);
  }

  setVolumes(master: number, sfx: number, music: number) {
    this.masterVol = master;
    this.sfxVol = sfx;
    this.musicVol = music;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(master, t, 0.05);
    this.sfx.gain.setTargetAtTime(sfx, t, 0.05);
    if (this.station >= 0) {
      this.music.gain.setTargetAtTime(0.55 * music, t, 0.05);
    }
  }

  setStation(i: number) {
    this.station = i;
    if (!this.ctx) return;
    this.music.gain.cancelScheduledValues(this.ctx.currentTime);
    this.music.gain.linearRampToValueAtTime(i >= 0 ? 0.55 * this.musicVol : 0, this.ctx.currentTime + 0.3);
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
  }

  setMusicDuck(v: number) {
    if (!this.ctx || this.station < 0) return;
    this.music.gain.setTargetAtTime(0.55 * this.musicVol * v, this.ctx.currentTime, 0.2);
  }

  private tone(freq: number, t: number, dur: number, type: OscillatorType, gain: number, cutoff = 3000, sendDelay = 0, attack = 0.005) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f);
    f.connect(g);
    g.connect(this.music);
    if (sendDelay > 0) {
      const s = ctx.createGain();
      s.gain.value = sendDelay;
      g.connect(s);
      s.connect(this.delay);
    }
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private kick(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.14);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g);
    g.connect(this.music);
    o.start(t);
    o.stop(t + 0.25);
  }

  private noiseHit(t: number, dur: number, gain: number, hp: number, dest: AudioNode) {
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = hp;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(dest);
    s.start(t, Math.random());
    s.stop(t + dur + 0.02);
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || this.station < 0) return;
    const st = STATIONS[this.station];
    const spb = 60 / st.bpm / 4; // 16th
    while (this.nextTime < ctx.currentTime + 0.25) {
      const t = this.nextTime;
      const i = this.step % 16;
      const bar = Math.floor(this.step / 16) % 4;
      const ch = st.chords[bar];
      if (st.style === 0) {
        if (i % 4 === 0) this.kick(t);
        if (i === 4 || i === 12) this.noiseHit(t, 0.18, 0.5, 1500, this.music);
        if (i % 2 === 0) this.noiseHit(t, i === 14 ? 0.15 : 0.04, 0.18, 7000, this.music);
        if (i % 2 === 0) this.tone(mtof(ch[0] - 12 + (i % 8 === 6 ? 12 : 0)), t, spb * 1.8, "sawtooth", 0.28, 500 + (i % 4) * 100);
        const arp = [0, 1, 2, 1, 2, 1, 0, 1][i % 8];
        this.tone(mtof(ch[arp] + 12 + (i >= 8 ? 12 : 0)), t, spb * 1.2, "square", 0.07, 2600, 0.5);
        if (i === 0) for (const n of ch) this.tone(mtof(n), t, spb * 15, "sawtooth", 0.06, 900, 0.2, 0.4);
        if ((bar === 1 || bar === 3) && [0, 3, 6, 10, 12].includes(i))
          this.tone(mtof(ch[[2, 1, 0, 2, 1][[0, 3, 6, 10, 12].indexOf(i)]] + 24), t, spb * 2.5, "triangle", 0.12, 4000, 0.6);
      } else {
        if (i % 4 === 0) this.kick(t);
        if (i === 4 || i === 12) this.noiseHit(t, 0.12, 0.55, 2200, this.music);
        this.noiseHit(t, i % 4 === 2 ? 0.1 : 0.03, i % 2 ? 0.07 : 0.14, 8000, this.music);
        const bp = [0, -1, 0, -1, 12, -1, 0, 0, -1, 0, -1, 7, -1, 0, 12, -1][i];
        if (bp >= 0) this.tone(mtof(ch[0] - 12 + bp), t, spb * 1.5, "sawtooth", 0.3, 700);
        const mel = [0, -1, -1, 2, -1, 1, -1, -1, 2, -1, 0, -1, 1, -1, 2, -1][i];
        if (mel >= 0) this.tone(mtof(ch[mel] + 24), t, spb * 2, "square", 0.08, 3200, 0.55);
        if (i % 8 === 0) for (const n of ch) this.tone(mtof(n + 12), t, spb * 3, "triangle", 0.08, 2200, 0.3);
      }
      this.nextTime += spb;
      this.step++;
    }
  }

  setEngine(active: boolean, speedRatio: number, throttle: number, kind: "car" | "bike" | "jetski" | "boat" | "heli" | "plane" | "tank" | false) {
    if (!this.ctx || !this.engGain) return;
    const t = this.ctx.currentTime;
    const base = kind === "heli" ? 85 : kind === "plane" ? 96 : kind === "jetski" ? 72 : kind === "boat" ? 60 : kind === "bike" ? 55 : kind === "tank" ? 28 : 38;
    const span = kind === "heli" ? 75 : kind === "plane" ? 130 : kind === "jetski" ? 210 : kind === "boat" ? 165 : kind === "bike" ? 190 : kind === "tank" ? 65 : 150;
    const f = base + speedRatio * span + throttle * 22;
    this.engOsc!.frequency.setTargetAtTime(f, t, 0.08);
    this.engOsc2!.frequency.setTargetAtTime(f * (kind === "heli" ? 0.35 : kind === "jetski" ? 0.75 : 0.5), t, 0.08);
    this.engFilter!.frequency.setTargetAtTime(350 + speedRatio * 950 + throttle * 320, t, 0.1);
    this.engGain.gain.setTargetAtTime(active ? (kind === "heli" ? 0.085 : 0.05 + throttle * 0.04 + speedRatio * 0.03) : 0, t, 0.1);
  }

  setSiren(v: number) {
    if (!this.ctx || !this.sirenGain) return;
    this.sirenGain.gain.setTargetAtTime(Math.min(0.06, v * 0.06), this.ctx.currentTime, 0.1);
  }

  shot(vol = 1, kind: WeaponId = "pistol") {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const minGap = kind === "smg" ? 0.03 : 0.04;
    if (now - this.lastShot < minGap) return;
    this.lastShot = now;
    const t = now;
    if (kind === "rpg") {
      // Rocket launch whoosh + thump
      this.noiseHit(t, 0.45, 0.65 * vol, 300, this.sfx);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(140, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.35);
      g.gain.setValueAtTime(0.45 * vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      o.connect(g);
      g.connect(this.sfx);
      o.start(t);
      o.stop(t + 0.4);
      return;
    }
    if (kind === "sniper") {
      this.noiseHit(t, 0.28, 0.9 * vol, 500, this.sfx);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(420, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
      g.gain.setValueAtTime(0.65 * vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g);
      g.connect(this.sfx);
      o.start(t);
      o.stop(t + 0.28);
      return;
    }
    if (kind === "ak47") {
      this.noiseHit(t, 0.14, 0.62 * vol, 650, this.sfx);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = "square";
      o.frequency.setValueAtTime(220, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.11);
      g.gain.setValueAtTime(0.42 * vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      o.connect(g);
      g.connect(this.sfx);
      o.start(t);
      o.stop(t + 0.15);
      return;
    }
    if (kind === "smg") {
      this.noiseHit(t, 0.08, 0.38 * vol, 1200, this.sfx);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.frequency.setValueAtTime(320, t);
      o.frequency.exponentialRampToValueAtTime(90, t + 0.06);
      g.gain.setValueAtTime(0.28 * vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      o.connect(g);
      g.connect(this.sfx);
      o.start(t);
      o.stop(t + 0.09);
      return;
    }
    this.noiseHit(t, 0.12, 0.5 * vol, 800, this.sfx);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(50, t + 0.1);
    g.gain.setValueAtTime(0.4 * vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g);
    g.connect(this.sfx);
    o.start(t);
    o.stop(t + 0.15);
  }

  splash(vol = 0.45) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(900, t);
    f.frequency.exponentialRampToValueAtTime(320, t + 0.25);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    s.connect(f);
    f.connect(g);
    g.connect(this.sfx);
    s.start(t, Math.random());
    s.stop(t + 0.3);
  }

  crash(intensity: number) {
    if (!this.ctx) return;
    const v = Math.min(1, intensity / 14);
    this.noiseHit(this.ctx.currentTime, 0.25 + v * 0.3, 0.3 + v * 0.5, 200, this.sfx);
  }

  thud() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    g.gain.setValueAtTime(0.6, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g);
    g.connect(this.sfx);
    o.start(t);
    o.stop(t + 0.25);
  }

  explosion(vol = 1) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(2200, t);
    f.frequency.exponentialRampToValueAtTime(120, t + 1.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(1.1 * vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
    s.connect(f);
    f.connect(g);
    g.connect(this.sfx);
    s.start(t);
    s.stop(t + 1.5);
    const o = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    o.frequency.setValueAtTime(90, t);
    o.frequency.exponentialRampToValueAtTime(25, t + 0.8);
    og.gain.setValueAtTime(0.9 * vol, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    o.connect(og);
    og.connect(this.sfx);
    o.start(t);
    o.stop(t + 1);
  }

  horn(on: boolean) {
    if (!this.ctx) return;
    if (on && !this.hornOsc) {
      const o = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      o.type = o2.type = "square";
      o.frequency.value = 392;
      o2.frequency.value = 494;
      const g = this.ctx.createGain();
      g.gain.value = 0.06;
      o.connect(g);
      o2.connect(g);
      g.connect(this.sfx);
      o.start();
      o2.start();
      this.hornOsc = [o, o2, g];
    } else if (!on && this.hornOsc) {
      const [o, o2, g] = this.hornOsc;
      g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      o.stop(this.ctx.currentTime + 0.1);
      o2.stop(this.ctx.currentTime + 0.1);
      this.hornOsc = undefined;
    }
  }
  private hornOsc?: [OscillatorNode, OscillatorNode, GainNode];

  pickup() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [660, 880, 1320].forEach((f, i) => {
      const o = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      o.type = "square";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.15, t + i * 0.07 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.12);
      o.connect(g);
      g.connect(this.sfx);
      o.start(t + i * 0.07);
      o.stop(t + i * 0.07 + 0.15);
    });
  }

  footstep(sprint: boolean, surface: "pavement" | "sand" | "wood" | "grass") {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const vol = sprint ? 0.18 : 0.11;
    if (surface === "sand" || surface === "grass") {
      this.noiseHit(t, 0.075, vol * 0.9, surface === "sand" ? 1800 : 1200, this.sfx);
    } else {
      // Crisp tap for pavement or hollow knock for wood pier
      this.noiseHit(t, 0.045, vol * 0.65, surface === "wood" ? 700 : 1500, this.sfx);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(surface === "wood" ? 150 : 210, t);
      o.frequency.exponentialRampToValueAtTime(65, t + 0.045);
      g.gain.setValueAtTime(vol * 0.7, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      o.connect(g);
      g.connect(this.sfx);
      o.start(t);
      o.stop(t + 0.06);
    }
  }

  katanaSwing() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(2200, t);
    f.frequency.exponentialRampToValueAtTime(500, t + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    s.connect(f);
    f.connect(g);
    g.connect(this.sfx);
    s.start(t, Math.random());
    s.stop(t + 0.2);
  }

  drink() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.noiseHit(t, 0.18, 0.16, 2400, this.sfx);
    [523, 784, 1046].forEach((f, i) => {
      const o = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.14, t + i * 0.06 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.06 + 0.14);
      o.connect(g);
      g.connect(this.sfx);
      o.start(t + i * 0.06);
      o.stop(t + i * 0.06 + 0.16);
    });
  }

  thunder() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.noiseHit(t, 0.9, 0.55, 110, this.sfx);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(70, t);
    o.frequency.exponentialRampToValueAtTime(24, t + 1.1);
    g.gain.setValueAtTime(0.45, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    o.connect(g);
    g.connect(this.sfx);
    o.start(t);
    o.stop(t + 1.3);
  }

  cannonShot() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.noiseHit(t, 0.45, 0.85, 160, this.sfx);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(115, t);
    o.frequency.exponentialRampToValueAtTime(26, t + 0.4);
    g.gain.setValueAtTime(0.75, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(g);
    g.connect(this.sfx);
    o.start(t);
    o.stop(t + 0.5);
  }

  stinger(good: boolean) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = good ? [523, 659, 784, 1047] : [220, 196, 164, 130];
    notes.forEach((f, i) => {
      const o = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      o.type = good ? "triangle" : "sawtooth";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + i * 0.16);
      g.gain.exponentialRampToValueAtTime(0.2, t + i * 0.16 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.16 + 0.5);
      o.connect(g);
      g.connect(this.sfx);
      o.start(t + i * 0.16);
      o.stop(t + i * 0.16 + 0.6);
    });
  }

  dispose() {
    window.clearInterval(this.timer);
    this.horn(false);
    void this.ctx?.close();
  }
}
