// Game audio synthesis with Web Audio API
export class Sound {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.crowdGain = null;
    this.crowdSource = null;
    this.crowdBuffer = null;
  }

  // Create AudioContext on first user gesture
  unlock() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.masterGain.gain.value = this.muted ? 0 : 1;
    } catch (e) {
      this.ctx = null;
    }
  }

  // Set mute state
  setMuted(value) {
    this.muted = value;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : 1;
    }
  }

  get muted() {
    return this._muted;
  }

  set muted(value) {
    this._muted = value;
    if (this.masterGain) {
      this.masterGain.gain.value = value ? 0 : 1;
    }
  }

  // Referee whistle: short for kickoff, long for half end
  whistle(kind) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'square';
    osc.frequency.setValueAtTime(1800, t);
    osc.frequency.exponentialRampToValueAtTime(2200, t + 0.05);
    osc.frequency.exponentialRampToValueAtTime(1600, t + 0.15);

    filter.type = 'bandpass';
    filter.frequency.value = 2000;
    filter.Q.value = 3;

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.3, t + 0.01);
    const dur = kind === 'long' ? 0.8 : 0.25;
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filter).connect(gain).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  // Ball kick thump, pitch and length rise with power
  kick(power) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const noise = this.ctx.createBufferSource();
    const noiseGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    const baseFreq = 80 + power * 0.3;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.15);

    filter.type = 'lowpass';
    filter.frequency.value = 200;

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.5, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15 + power * 0.1);

    // Noise layer
    const noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.1, this.ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i * 50);
    noise.buffer = noiseBuf;

    noiseGain.gain.setValueAtTime(0, t);
    noiseGain.gain.linearRampToValueAtTime(0.15, t + 0.005);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

    osc.connect(filter).connect(gain).connect(this.masterGain);
    noise.connect(noiseGain).connect(filter).connect(gain);
    osc.start(t);
    osc.stop(t + 0.2 + power * 0.1);
    noise.start(t);
  }

  // Ball hitting board
  bounce(strength) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(120 + strength * 80, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.05);

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.2 * strength, t + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    osc.connect(gain).connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  // Goalkeeper save slap
  save() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 0.15, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i * 30);
    noise.buffer = buf;

    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 4;

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.4, t + 0.001);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    noise.connect(filter).connect(gain).connect(this.masterGain);
    noise.start(t);
  }

  // Goal cheer: scorer phrase then crowd surge
  goal() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    // Scorer phrase - rising tones
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t + i * 0.08);
      gain.gain.linearRampToValueAtTime(0.2, t + i * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + 0.25);
      osc.connect(gain).connect(this.masterGain);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 0.3);
    });

    // Crowd surge - shaped noise
    const surgeDur = 2.0;
    const noise = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * surgeDur, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const envelope = Math.sin(i / data.length * Math.PI) * Math.exp(-i / data.length * 3);
      data[i] = (Math.random() * 2 - 1) * envelope * 0.5;
    }
    noise.buffer = buf;

    filter.type = 'bandpass';
    filter.frequency.value = 600;
    filter.Q.value = 2;

    gain.gain.setValueAtTime(0, t + 0.4);
    gain.gain.linearRampToValueAtTime(0.6, t + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.001, t + surgeDur + 0.4);

    noise.connect(filter).connect(gain).connect(this.masterGain);
    noise.start(t + 0.4);
  }

  // Continuous crowd bed, gain follows level 0-1
  crowd(level) {
    if (!this.ctx) return;
    if (!this.crowdBuffer) {
      // Create looping noise buffer once
      const dur = 4.0;
      this.crowdBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
      const data = this.crowdBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.3;
      }
      // High-pass to remove rumble
      const offline = new OfflineAudioContext(1, this.crowdBuffer.length, this.ctx.sampleRate);
      const src = offline.createBufferSource();
      src.buffer = this.crowdBuffer;
      const hp = offline.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 120;
      src.connect(hp).connect(offline.destination);
      src.start(0);
      offline.startRendering().then(rendered => {
        this.crowdBuffer = rendered;
      });
    }

    if (this.crowdGain === null) {
      this.crowdGain = this.ctx.createGain();
      this.crowdGain.connect(this.masterGain);
    }

    if (!this.crowdSource || this.crowdSource.playbackState === 3) {
      this.crowdSource = this.ctx.createBufferSource();
      this.crowdSource.buffer = this.crowdBuffer;
      this.crowdSource.loop = true;
      this.crowdSource.connect(this.crowdGain);
      this.crowdSource.start(this.ctx.currentTime);
    }

    // Ease gain toward target level
    const target = Math.max(0, Math.min(1, level)) * 0.4;
    const now = this.ctx.currentTime;
    this.crowdGain.gain.cancelScheduledValues(now);
    this.crowdGain.gain.setValueAtTime(this.crowdGain.gain.value, now);
    this.crowdGain.gain.linearRampToValueAtTime(target, now + 0.5);
  }
}