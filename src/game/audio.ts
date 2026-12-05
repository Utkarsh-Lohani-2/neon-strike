/**
 * Cyber Synthwave Audio Engine for Neon Strike
 * Native Web Audio API procedural synthesizer for background music and sound effects.
 * Zero external audio assets required; 100% reliable, zero latency, customizable volume.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicGainNode: GainNode | null = null;
  private sfxGainNode: GainNode | null = null;
  private masterGainNode: GainNode | null = null;
  
  private isMuted: boolean = false;
  private musicVolume: number = 0.45;
  private sfxVolume: number = 0.65;
  
  // Music scheduling
  private isMusicPlaying: boolean = false;
  private nextNoteTime: number = 0;
  private timerId: number | null = null;
  private step: number = 0;
  private tempo: number = 124; // BPM

  // Synthwave scale chords (D minor / F / C / Bb - classic epic progression)
  private readonly bassFrequencies: number[][] = [
    // D minor bar
    [73.42, 73.42, 146.83, 73.42, 73.42, 146.83, 73.42, 110.00],
    // F major bar
    [87.31, 87.31, 174.61, 87.31, 87.31, 174.61, 87.31, 130.81],
    // C major bar
    [65.41, 65.41, 130.81, 65.41, 65.41, 130.81, 65.41, 98.00],
    // Bb major bar
    [58.27, 58.27, 116.54, 58.27, 58.27, 116.54, 58.27, 87.31],
  ];

  private readonly leadMelody: (number | null)[] = [
    293.66, null, 349.23, 440.0, 523.25, null, 440.0, 349.23,
    349.23, null, 392.00, 440.0, 523.25, 587.33, null, 523.25,
    523.25, null, 440.00, 392.0, 349.23, null, 392.0, 440.00,
    466.16, null, 440.00, 392.0, 349.23, 293.66, null, null,
  ];

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGainNode = this.ctx.createGain();
      this.masterGainNode.gain.setValueAtTime(this.isMuted ? 0 : 1, this.ctx.currentTime);
      this.masterGainNode.connect(this.ctx.destination);

      this.musicGainNode = this.ctx.createGain();
      this.musicGainNode.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
      this.musicGainNode.connect(this.masterGainNode);

      this.sfxGainNode = this.ctx.createGain();
      this.sfxGainNode.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGainNode.connect(this.masterGainNode);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGainNode && this.ctx) {
      this.masterGainNode.gain.setValueAtTime(muted ? 0 : 1, this.ctx.currentTime);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setMusicVolume(vol: number) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.musicGainNode && this.ctx) {
      this.musicGainNode.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
    }
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.sfxGainNode && this.ctx) {
      this.sfxGainNode.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
  }

  // ---- MUSIC GENERATOR ----
  public startMusic() {
    this.initContext();
    if (this.isMusicPlaying || !this.ctx) return;

    this.isMusicPlaying = true;
    this.step = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.scheduler();
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private scheduler = () => {
    if (!this.isMusicPlaying || !this.ctx) return;

    // Schedule ahead 150ms
    while (this.nextNoteTime < this.ctx.currentTime + 0.15) {
      this.scheduleStep(this.step, this.nextNoteTime);
      const secondsPer16th = 60.0 / this.tempo / 4;
      this.nextNoteTime += secondsPer16th;
      this.step = (this.step + 1) % 64; // 4-bar 16th note pattern
    }

    this.timerId = window.setTimeout(this.scheduler, 25);
  };

  private scheduleStep(step: number, time: number) {
    if (!this.ctx || !this.musicGainNode) return;

    const barIdx = Math.floor(step / 16) % 4;
    const noteInBar = step % 16;

    // 1. Drum pulse: Kick on 1, 5, 9, 13 (four on the floor)
    if (noteInBar % 4 === 0) {
      this.playSynthKick(time);
    }

    // 2. Snare / Clap on beat 2 and 4 (noteInBar 4 and 12)
    if (noteInBar === 4 || noteInBar === 12) {
      this.playSynthSnare(time);
    }

    // 3. Hi-hat on offbeats
    if (noteInBar % 2 === 1) {
      this.playSynthHiHat(time, noteInBar % 4 === 2 ? 0.35 : 0.2);
    }

    // 4. Pulsing 16th-note synth bass
    const bassBar = this.bassFrequencies[barIdx];
    const bassFreq = bassBar[(noteInBar % 8)];
    this.playBassNote(bassFreq, time, 60 / this.tempo / 4 * 0.85);

    // 5. Arpeggio / Lead melody on 8th notes
    if (noteInBar % 2 === 0) {
      const melodyIdx = Math.floor(step / 2) % this.leadMelody.length;
      const note = this.leadMelody[melodyIdx];
      if (note !== null) {
        this.playLeadNote(note, time, 60 / this.tempo / 2 * 0.7);
      }
    }
  }

  private playSynthKick(time: number) {
    if (!this.ctx || !this.musicGainNode) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(38, time + 0.12);

    gain.gain.setValueAtTime(0.5, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    osc.connect(gain);
    gain.connect(this.musicGainNode);

    osc.start(time);
    osc.stop(time + 0.18);
  }

  private playSynthSnare(time: number) {
    if (!this.ctx || !this.musicGainNode) return;

    // Noise buffer for snap
    const bufferSize = this.ctx.sampleRate * 0.12;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.4;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1200, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGainNode);

    noise.start(time);
    noise.stop(time + 0.12);
  }

  private playSynthHiHat(time: number, volume: number) {
    if (!this.ctx || !this.musicGainNode) return;

    const bufferSize = this.ctx.sampleRate * 0.04;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume * 0.2, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGainNode);

    noise.start(time);
    noise.stop(time + 0.04);
  }

  private playBassNote(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.musicGainNode) return;

    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(4.5, time);
    filter.frequency.setValueAtTime(950, time);
    filter.frequency.exponentialRampToValueAtTime(350, time + duration);

    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGainNode);

    osc.start(time);
    osc.stop(time + duration);
  }

  private playLeadNote(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.musicGainNode) return;

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc2.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time); // slight chorus detune

    gain.gain.setValueAtTime(0.09, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.musicGainNode);

    osc.start(time);
    osc2.start(time);
    osc.stop(time + duration);
    osc2.stop(time + duration);
  }

  // ---- SOUND EFFECTS ----
  public playPaddleHit(speedRatio: number = 0.5) {
    this.initContext();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // Frequency modulation based on impact velocity
    const baseFreq = 180 + speedRatio * 260;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.12);

    const hitVolume = Math.min(0.85, 0.4 + speedRatio * 0.45);
    gain.gain.setValueAtTime(hitVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.sfxGainNode);

    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playWallBounce() {
    this.initContext();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGainNode);

    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playGoalScored() {
    this.initContext();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;

    // Sub rumble
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(110, now);
    subOsc.frequency.exponentialRampToValueAtTime(30, now + 0.6);
    subGain.gain.setValueAtTime(0.7, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    subOsc.connect(subGain);
    subGain.connect(this.sfxGainNode);
    subOsc.start(now);
    subOsc.stop(now + 0.6);

    // Goal siren / air horn chord
    const freqs = [440, 554.37, 659.25];
    freqs.forEach((f) => {
      if (!this.ctx || !this.sfxGainNode) return;
      const horn = this.ctx.createOscillator();
      const hornGain = this.ctx.createGain();
      horn.type = 'sawtooth';
      horn.frequency.setValueAtTime(f, now);
      hornGain.gain.setValueAtTime(0.18, now);
      hornGain.gain.setValueAtTime(0.18, now + 0.35);
      hornGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
      horn.connect(hornGain);
      hornGain.connect(this.sfxGainNode);
      horn.start(now);
      horn.stop(now + 0.7);
    });
  }

  public playPowerUpSpawn() {
    this.initContext();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18); // A5

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.sfxGainNode);

    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playPowerUpCollect() {
    this.initContext();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880]; // Arpeggio upwards
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGainNode) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const noteTime = now + idx * 0.055;

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.18, noteTime);
      gain.gain.exponentialRampToValueAtTime(0.001, noteTime + 0.15);

      osc.connect(gain);
      gain.connect(this.sfxGainNode);

      osc.start(noteTime);
      osc.stop(noteTime + 0.15);
    });
  }

  public playCountdownBeep(isFinal: boolean = false) {
    this.initContext();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(isFinal ? 880 : 440, now);

    const dur = isFinal ? 0.35 : 0.15;
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(gain);
    gain.connect(this.sfxGainNode);

    osc.start(now);
    osc.stop(now + dur);
  }

  public playVictoryFanfare() {
    this.initContext();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    const chords = [
      { notes: [293.66, 369.99, 440.0], start: 0, dur: 0.25 },     // D maj
      { notes: [329.63, 415.30, 493.88], start: 0.25, dur: 0.25 }, // E maj
      { notes: [440.00, 554.37, 659.25, 880.0], start: 0.5, dur: 0.9 }, // A maj glorious
    ];

    chords.forEach((chord) => {
      chord.notes.forEach((freq) => {
        if (!this.ctx || !this.sfxGainNode) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const noteTime = now + chord.start;

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, noteTime);

        gain.gain.setValueAtTime(0.14, noteTime);
        gain.gain.exponentialRampToValueAtTime(0.001, noteTime + chord.dur);

        osc.connect(gain);
        gain.connect(this.sfxGainNode);

        osc.start(noteTime);
        osc.stop(noteTime + chord.dur);
      });
    });
  }

  public playButtonClick() {
    this.initContext();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.04);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain);
    gain.connect(this.sfxGainNode);

    osc.start(now);
    osc.stop(now + 0.04);
  }
}

export const soundEngine = new SoundEngine();
