(function (global) {
  "use strict";

  class ClepsydraAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.waterGain = null;
      this.waterFilter = null;
      this.muted = false;
      this.volume = 0.7;
      this.metronomeEnabled = true;
      this.initialized = false;
    }

    ensureContext() {
      if (!this.initialized) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.masterGain.connect(this.ctx.destination);
        this._setupWaterNoise();
        this.initialized = true;
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _setupWaterNoise() {
      if (!this.ctx) return;
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Soft brown/pinkish noise for gentle flowing water
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 2.2;
      }

      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      this.waterFilter = this.ctx.createBiquadFilter();
      this.waterFilter.type = "bandpass";
      this.waterFilter.frequency.value = 520;
      this.waterFilter.Q.value = 1.4;

      this.waterGain = this.ctx.createGain();
      this.waterGain.gain.value = 0;

      source.connect(this.waterFilter);
      this.waterFilter.connect(this.waterGain);
      this.waterGain.connect(this.masterGain);
      source.start();
    }

    setMuted(muted) {
      this.muted = Boolean(muted);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0 : this.volume,
          this.ctx.currentTime,
          0.02
        );
      }
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, val));
      if (this.masterGain && this.ctx && !this.muted) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
      }
    }

    setMetronomeEnabled(enabled) {
      this.metronomeEnabled = Boolean(enabled);
    }

    setWaterFlowIntensity(intensity) {
      if (!this.waterGain || !this.ctx) return;
      const clamped = Math.max(0, Math.min(1, intensity));
      const targetGain = clamped * 0.09;
      const targetFreq = 420 + clamped * 440;
      this.waterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.08);
      this.waterFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.08);
    }

    playMarimba(freq, onBeat = false) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;

      // Fundamental warm rosewood tone
      const osc1 = ctx.createOscillator();
      const g1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(freq, now);
      g1.gain.setValueAtTime(0.001, now);
      g1.gain.linearRampToValueAtTime(onBeat ? 0.34 : 0.25, now + 0.006);
      g1.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc1.connect(g1);
      g1.connect(this.masterGain);
      osc1.start(now);
      osc1.stop(now + 0.6);

      // Marimba tuned 4th-harmonic overtone (2 octaves up) with short decay
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(freq * 4, now);
      g2.gain.setValueAtTime(0.001, now);
      g2.gain.linearRampToValueAtTime(0.11, now + 0.004);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc2.connect(g2);
      g2.connect(this.masterGain);
      osc2.start(now);
      osc2.stop(now + 0.16);

      // Harmonic shimmer if struck accurately on-beat
      if (onBeat) {
        const osc3 = ctx.createOscillator();
        const g3 = ctx.createGain();
        osc3.type = "sine";
        osc3.frequency.setValueAtTime(freq * 2, now + 0.02);
        g3.gain.setValueAtTime(0.001, now + 0.02);
        g3.gain.linearRampToValueAtTime(0.09, now + 0.04);
        g3.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc3.connect(g3);
        g3.connect(this.masterGain);
        osc3.start(now + 0.02);
        osc3.stop(now + 0.45);
      }
    }

    playChord() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      [261.63, 329.63, 392.0].forEach((f, idx) => {
        setTimeout(() => this.playMarimba(f, true), idx * 90);
      });
    }

    playBeatTick(isMeasureStart = false) {
      if (!this.metronomeEnabled || this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(isMeasureStart ? 980 : 720, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(isMeasureStart ? 0.06 : 0.035, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    playDampenerWarn() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(560, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.09);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.11);
    }

    playDampenedThud() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.22);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    playTideWarning() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(587.33, now + 0.14);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.22);
    }

    playTideReverse(isFlood) {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(isFlood ? 220 : 392, now);
      osc.frequency.exponentialRampToValueAtTime(isFlood ? 392 : 220, now + 0.28);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.35);
    }

    playVesselMatched() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      [523.25, 659.25].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.07);
        g.gain.setValueAtTime(0.001, now + i * 0.07);
        g.gain.linearRampToValueAtTime(0.14, now + i * 0.07 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.35);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + i * 0.07);
        osc.stop(now + i * 0.07 + 0.38);
      });
    }

    playVictory() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
      notes.forEach((f, idx) => {
        setTimeout(() => this.playMarimba(f, true), idx * 95);
      });
    }

    playGameOver() {
      const ctx = this.ensureContext();
      if (!ctx || this.muted) return;
      const now = ctx.currentTime;
      [220, 196, 146.83].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.16);
        g.gain.setValueAtTime(0.001, now + i * 0.16);
        g.gain.linearRampToValueAtTime(0.16, now + i * 0.16 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.45);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + i * 0.16);
        osc.stop(now + i * 0.16 + 0.5);
      });
    }
  }

  global.ClepsydraAudio = ClepsydraAudio;
})(window);
