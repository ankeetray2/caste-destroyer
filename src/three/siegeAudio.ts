import { MaterialId, ProjectileId } from "../data/siegeData";

class SiegeAudioEngine {
  private ctx: AudioContext | null = null;
  private musicOsc1: OscillatorNode | null = null;
  private musicOsc2: OscillatorNode | null = null;
  private musicGain: GainNode | null = null;
  public musicVolume = 0.45;
  public sfxVolume = 0.75;
  public musicMuted = false;
  public sfxMuted = false;
  public musicPlaying = false;

  public applySettings(opts: {
    musicVolume: number;
    sfxVolume: number;
    musicMuted: boolean;
    sfxMuted: boolean;
  }) {
    this.musicVolume = opts.musicVolume;
    this.sfxVolume = opts.sfxVolume;
    this.musicMuted = opts.musicMuted;
    this.sfxMuted = opts.sfxMuted;
    if (this.musicGain && this.ctx) {
      const target = this.musicMuted ? 0 : this.musicVolume * 0.08;
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.1);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public startAmbientMusic(kingdomIdx = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopAmbientMusic();

    const baseFreqs = [73.42, 65.41, 82.41, 98.0, 61.74, 87.31]; // D2, C2, E2, G2, B1, F2
    const root = baseFreqs[kingdomIdx % baseFreqs.length];

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = "triangle";
    osc1.frequency.value = root;
    osc2.type = "sine";
    osc2.frequency.value = root * 1.5; // Medieval fifth drone

    filter.type = "lowpass";
    filter.frequency.value = 320;

    gain.gain.value = this.musicMuted ? 0 : this.musicVolume * 0.08;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start();
    osc2.start();
    this.musicOsc1 = osc1;
    this.musicOsc2 = osc2;
    this.musicGain = gain;
    this.musicPlaying = true;
  }

  public stopAmbientMusic() {
    try {
      this.musicOsc1?.stop();
      this.musicOsc2?.stop();
      this.musicOsc1?.disconnect();
      this.musicOsc2?.disconnect();
      this.musicGain?.disconnect();
    } catch {
      // Ignore already stopped
    }
    this.musicOsc1 = null;
    this.musicOsc2 = null;
    this.musicGain = null;
    this.musicPlaying = false;
  }

  public playLaunch(projectile: ProjectileId) {
    if (this.sfxMuted || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.sfxVolume;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = projectile === "lightning_orb" || projectile === "arcane_orb" ? "sine" : "triangle";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    gain.gain.setValueAtTime(0.24 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);

    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(460, now);
    filter.frequency.exponentialRampToValueAtTime(1280, now + 0.2);
    filter.Q.value = 1.6;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.18 * vol, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
  }

  public playImpact(material: MaterialId, destroyed: boolean) {
    if (this.sfxMuted || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.sfxVolume;

    if (material === "glass" || material === "ice" || material === "crystal") {
      const freqs = material === "crystal" ? [680, 1020, 1540] : [1420, 2120, 2860];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f * (0.95 + Math.random() * 0.1), now + idx * 0.015);
        osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + 0.22);
        g.gain.setValueAtTime((destroyed ? 0.11 : 0.06) * vol, now + idx * 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + (destroyed ? 0.25 : 0.14));
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + idx * 0.015);
        osc.stop(now + 0.26);
      });
      return;
    }

    if (material === "metal") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(410, now);
      osc.frequency.exponentialRampToValueAtTime(195, now + 0.22);
      const filt = ctx.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.value = 860;
      g.gain.setValueAtTime(0.14 * vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(filt);
      filt.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
      return;
    }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    const startFreq = material === "wood" ? 195 : 112;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + (destroyed ? 0.22 : 0.11));
    g.gain.setValueAtTime((destroyed ? 0.26 : 0.14) * vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (destroyed ? 0.24 : 0.12));
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playVictory() {
    if (this.sfxMuted || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.sfxVolume;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      g.gain.setValueAtTime(0.14 * vol, now + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.45);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.48);
    });
  }
}

export const siegeAudio = new SiegeAudioEngine();
