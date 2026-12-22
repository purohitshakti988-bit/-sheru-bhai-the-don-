import { DialogueLine } from './types';

/**
 * Procedural Bollywood masala audio engine + Hindi voice acting synthesizer.
 * Zero external MP3/WAV dependencies — runs cleanly offline & on Android mobile.
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;

  private musicVol = 0.45;
  private sfxVol = 0.75;
  private voiceEnabled = true;
  private muted = false;
  private hindiVoice: SpeechSynthesisVoice | null = null;
  private voiceLoaded = false;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.loadVoices();
    this.startMusicLoop();
  }

  private loadVoices(): void {
    if (this.voiceLoaded || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pick = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      this.hindiVoice =
        voices.find((v) => v.lang.toLowerCase() === 'hi-in') ??
        voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ??
        voices.find((v) => /india|hindi/i.test(v.name)) ??
        voices.find((v) => v.lang.toLowerCase() === 'en-in') ??
        voices[0] ??
        null;
      this.voiceLoaded = true;
    };
    pick();
    window.speechSynthesis.addEventListener?.('voiceschanged', pick);
  }

  public setSettings(musicVolume: number, sfxVolume: number, voiceEnabled: boolean): void {
    this.musicVol = Math.max(0, Math.min(1, musicVolume));
    this.sfxVol = Math.max(0, Math.min(1, sfxVolume));
    this.voiceEnabled = voiceEnabled;
    this.applyVolumes();
    if (!voiceEnabled) this.stopSpeech();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyVolumes();
    if (muted) this.stopSpeech();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.musicVol * 0.24, now, 0.05);
    this.sfxGain.gain.setTargetAtTime(this.sfxVol * 0.65, now, 0.05);
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null || !this.ctx) return;
    // Playful Bollywood masala dhol + sitar pentatonic groove (D major / Bhairav flavor)
    const melody = [293.66, 0, 369.99, 392.0, 440.0, 0, 392.0, 369.99, 293.66, 329.63, 369.99, 0, 440.0, 587.33, 440.0, 369.99];
    const bass = [73.42, 0, 0, 73.42, 110.0, 0, 73.42, 0, 73.42, 0, 0, 82.41, 98.0, 0, 110.0, 0];
    this.musicStep = 0;

    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.musicVol <= 0.01 || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this.musicStep % 16;
      this.musicStep++;

      // Dhol kick
      if (step % 4 === 0 || step === 10 || step === 14) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(step % 4 === 0 ? 115 : 95, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        g.gain.setValueAtTime(0.32, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.19);
      }

      // Tabla / dholak crisp slap
      if (step === 2 || step === 6 || step === 12 || step === 15) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(step === 15 ? 420 : 310, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);
        g.gain.setValueAtTime(0.14, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.1);
      }

      // Bass groove
      const bFreq = bass[step];
      if (bFreq > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 280;
        osc.frequency.value = bFreq;
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.24);
      }

      // Plucked sitar/brass lead
      const mFreq = melody[step];
      if (mFreq > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(mFreq, now);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(now);
        osc.stop(now + 0.24);
      }
    }, 185);
  }

  public updateEngineSound(active: boolean, speedRatio: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    if (active && !this.muted && this.sfxVol > 0.01) {
      if (!this.engineOsc || !this.engineGain) {
        this.engineOsc = this.ctx.createOscillator();
        this.engineGain = this.ctx.createGain();
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.value = 260;
        this.engineOsc.type = 'sawtooth';
        this.engineOsc.frequency.value = 58;
        this.engineGain.gain.value = 0.0;
        this.engineOsc.connect(filt);
        filt.connect(this.engineGain);
        this.engineGain.connect(this.sfxGain);
        this.engineOsc.start(now);
      }
      this.engineOsc.frequency.setTargetAtTime(55 + Math.abs(speedRatio) * 115, now, 0.08);
      this.engineGain.gain.setTargetAtTime(0.06 + Math.abs(speedRatio) * 0.07, now, 0.1);
    } else if (this.engineGain) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  public playCoin(): void {
    this.tone([880, 1174.66, 1567.98], 0.07, 'sine', 0.24, 0.045);
  }

  public playPunch(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Thwack punch + comic boing tail
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playComicBoing(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.28);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playHorn(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.16].forEach((offset) => {
      if (!this.ctx || !this.sfxGain) return;
      const oscA = this.ctx.createOscillator();
      const oscB = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      oscA.type = 'square';
      oscB.type = 'sawtooth';
      oscA.frequency.value = 420;
      oscB.frequency.value = 528;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 780;
      g.gain.setValueAtTime(0.22, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
      oscA.connect(filt);
      oscB.connect(filt);
      filt.connect(g);
      g.connect(this.sfxGain);
      oscA.start(now + offset);
      oscB.start(now + offset);
      oscA.stop(now + offset + 0.14);
      oscB.stop(now + offset + 0.14);
    });
  }

  public playJump(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.16);
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playHeal(): void {
    this.tone([523.25, 659.25, 783.99, 1046.5], 0.1, 'triangle', 0.22, 0.06);
  }

  public playCheckpoint(): void {
    this.tone([587.33, 739.99, 880, 1174.66], 0.11, 'triangle', 0.25, 0.07);
  }

  public playHurt(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.linearRampToValueAtTime(95, now + 0.22);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playVictory(): void {
    this.tone([587.33, 739.99, 880.0, 1174.66, 880.0, 1174.66], 0.16, 'triangle', 0.3, 0.1);
  }

  public playClick(): void {
    this.tone([620], 0.05, 'sine', 0.14, 0);
  }

  public playDialoguePop(): void {
    this.tone([392, 523.25], 0.07, 'triangle', 0.16, 0.05);
  }

  private tone(freqs: number[], dur: number, type: OscillatorType, gainPeak: number, stagger: number): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const base = this.ctx.currentTime;
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const t = base + idx * stagger;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(gainPeak, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }

  public speakDialogue(line: DialogueLine, basePitch = 0.85, baseRate = 0.96): void {
    this.playDialoguePop();
    if (!this.voiceEnabled || this.muted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(line.textHindi);
      utter.lang = this.hindiVoice?.lang || 'hi-IN';
      if (this.hindiVoice) utter.voice = this.hindiVoice;

      // Distinct comedic character voices
      switch (line.speakerRole) {
        case 'sheru':
          utter.pitch = basePitch;
          utter.rate = baseRate;
          break;
        case 'chintu':
          utter.pitch = 1.24;
          utter.rate = 1.08;
          break;
        case 'babu':
          utter.pitch = 0.65;
          utter.rate = 0.88;
          break;
        case 'chaiwala':
          utter.pitch = 1.15;
          utter.rate = 1.05;
          break;
        case 'goon':
          utter.pitch = 0.72;
          utter.rate = 1.02;
          break;
        case 'boss':
          utter.pitch = 0.6;
          utter.rate = 0.9;
          break;
        default:
          utter.pitch = 1.0;
          utter.rate = 1.0;
      }
      utter.volume = Math.max(0.2, Math.min(1, this.sfxVol));
      window.speechSynthesis.speak(utter);
    } catch {
      // Speech synthesis may be unavailable on some headless browsers
    }
  }

  public stopSpeech(): void {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore
    }
  }

  public dispose(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.stopSpeech();
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
      } catch {
        // Ignore
      }
      this.engineOsc = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const audioEngine = new AudioEngine();
