export type MusicTrackId = "uplift" | "executive" | "energetic" | "off";

export interface MusicTrackMeta {
  id: MusicTrackId;
  label: string;
  description: string;
}

export const MUSIC_TRACKS: MusicTrackMeta[] = [
  { id: "uplift", label: "Corporate Uplift", description: "Warm, inspiring chords" },
  { id: "executive", label: "Calm Executive", description: "Soft ambient pad" },
  { id: "energetic", label: "Energetic Pitch", description: "Upbeat reel rhythm" },
  { id: "off", label: "No Music", description: "Voiceover only" },
];

interface TrackPattern {
  stepMs: number;
  chords: number[][];
  bass: number[];
  arp: number[];
  pulse: boolean;
}

const TRACK_PATTERNS: Record<Exclude<MusicTrackId, "off">, TrackPattern> = {
  uplift: {
    stepMs: 650,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 392.0],  // G
    ],
    bass: [130.81, 110.0, 87.31, 98.0],
    arp: [0, 1, 2, 3, 2, 1, 3, 2],
    pulse: false,
  },
  executive: {
    stepMs: 850,
    chords: [
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [246.94, 293.66, 392.0, 493.88], // G6/B
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 440.0],  // Am
    ],
    bass: [146.83, 123.47, 130.81, 110.0],
    arp: [0, 2, 1, 3],
    pulse: false,
  },
  energetic: {
    stepMs: 420,
    chords: [
      [261.63, 329.63, 392.0, 523.25], // C
      [196.0, 246.94, 293.66, 392.0],  // G
      [220.0, 261.63, 329.63, 440.0],  // Am
      [174.61, 220.0, 261.63, 349.23], // F
    ],
    bass: [130.81, 98.0, 110.0, 87.31],
    arp: [0, 2, 3, 2, 1, 3, 2, 0],
    pulse: true,
  },
};

/**
 * Generates soft, pleasant, royalty-free corporate background music directly
 * via the Web Audio API — no external downloads and ready to mix into exported video.
 */
export class BackgroundMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timer: number | null = null;
  private stepCount = 0;
  private currentTrack: MusicTrackId = "uplift";
  private baseVolume = 0.16;
  private externalDestination: AudioNode | null = null;

  constructor(existingCtx?: AudioContext, destination?: AudioNode) {
    if (existingCtx) {
      this.ctx = existingCtx;
      this.externalDestination = destination ?? existingCtx.destination;
    }
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (!this.masterGain) {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1850;
      this.masterGain.connect(filter);
      filter.connect(this.externalDestination ?? this.ctx.destination);
    }
    return this.ctx;
  }

  private playNote(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number
  ) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(env);
    env.connect(master);
    osc.start(now);
    osc.stop(now + durationSec + 0.05);
  }

  private tick(pattern: TrackPattern) {
    const chordIdx = Math.floor(this.stepCount / 4) % pattern.chords.length;
    const chord = pattern.chords[chordIdx];
    const subStep = this.stepCount % 4;

    if (subStep === 0) {
      // Soft sustained warm pad chord
      chord.forEach((f) =>
        this.playNote(f, (pattern.stepMs * 4.2) / 1000, "sine", 0.14)
      );
      // Warm bass root
      this.playNote(
        pattern.bass[chordIdx],
        (pattern.stepMs * 3.8) / 1000,
        "triangle",
        0.22
      );
    }

    // Gentle melodic chime / arpeggio
    const arpIdx = pattern.arp[this.stepCount % pattern.arp.length] % chord.length;
    this.playNote(
      chord[arpIdx] * (pattern.pulse ? 2 : 1),
      (pattern.stepMs * 1.45) / 1000,
      "sine",
      pattern.pulse ? 0.11 : 0.08
    );

    // Subtle soft rhythmic kick pulse on upbeat track
    if (pattern.pulse && subStep % 2 === 0 && this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      env.gain.setValueAtTime(0.18, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    this.stepCount++;
  }

  public start(track: MusicTrackId, volume: number) {
    this.stopImmediateTimer();
    this.currentTrack = track;
    this.baseVolume = Math.max(0, Math.min(0.6, volume));

    if (track === "off" || this.baseVolume <= 0) {
      this.fadeOut();
      return;
    }

    const ctx = this.ensureContext();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {
        // Autoplay restriction handled silently
      });
    }

    const master = this.masterGain;
    if (master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.linearRampToValueAtTime(this.baseVolume, now + 0.55);
    }

    const pattern = TRACK_PATTERNS[track];
    this.tick(pattern);
    this.timer = window.setInterval(() => this.tick(pattern), pattern.stepMs);
  }

  public setVolume(volume: number) {
    this.baseVolume = Math.max(0, Math.min(0.6, volume));
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(
      this.currentTrack === "off" ? 0.0001 : Math.max(0.0001, this.baseVolume),
      now + 0.2
    );
  }

  public duck(isDucking: boolean) {
    if (!this.ctx || !this.masterGain || this.currentTrack === "off") return;
    const target = isDucking ? this.baseVolume * 0.55 : this.baseVolume;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, target), now + 0.35);
  }

  private stopImmediateTimer() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  public fadeOut() {
    this.stopImmediateTimer();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
  }

  public dispose(closeOwnedCtx = true) {
    this.stopImmediateTimer();
    if (closeOwnedCtx && this.ctx && !this.externalDestination) {
      this.ctx.close().catch(() => {
        // ignore
      });
      this.ctx = null;
    }
    this.masterGain = null;
  }
}
