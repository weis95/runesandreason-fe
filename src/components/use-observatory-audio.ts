import { useEffect, useRef, useSyncExternalStore } from 'react';

// Original score and bell envelopes. All sound is synthesized locally.
const ambientScore = [
  [146.83, 220, 293.66, 349.23],
  [130.81, 196, 261.63, 329.63],
  [116.54, 174.61, 261.63, 293.66],
  [110, 164.81, 246.94, 277.18],
];
const bossScore = [
  [55, 65.41, 82.41, 58.27],
  [51.91, 61.74, 77.78, 55],
  [49, 58.27, 73.42, 51.91],
  [55, 65.41, 77.78, 58.27],
];
// Within each bar: beat, semitones above the tonic, duration in beats.
interface RealmScore {
  tonic: number;
  beat: number;
  timbre: OscillatorType;
  bass: number[];
  melody: [number, number, number][];
}
const realmScores: Record<number, RealmScore> = {
  // Forge: a hammer and its lighter answering strikes.
  8: {
    tonic: 98,
    beat: 0.62,
    timbre: 'triangle',
    bass: [0, -2, -5, -2],
    melody: [
      [0, 12, 0.5],
      [1, 19, 0.3],
      [1.5, 12, 0.4],
      [3, 15, 1],
      [4, 12, 0.4],
      [5, 7, 1],
    ],
  },
  // Vault: a whispered figure circling back on itself.
  9: {
    tonic: 164.81,
    beat: 0.91,
    timbre: 'sine',
    bass: [0, 3, -2, 0],
    melody: [
      [0, 7, 1.8],
      [1.5, 8, 1.2],
      [3, 12, 1],
      [4.5, 8, 1.4],
    ],
  },
  // Library: the second bell echoes the first across the water.
  10: {
    tonic: 130.81,
    beat: 0.83,
    timbre: 'sine',
    bass: [0, -5, 2, -2],
    melody: [
      [0, 12, 1.6],
      [0.75, 12, 0.7],
      [2.5, 19, 1.4],
      [3.25, 19, 0.6],
      [5, 14, 0.9],
    ],
  },
  // Spire: alternating chain and counterweight in a steady mechanical pulse.
  11: {
    tonic: 82.41,
    beat: 0.51,
    timbre: 'triangle',
    bass: [0, 0, 5, 3],
    melody: [
      [0, 7, 0.6],
      [1, 12, 0.45],
      [2, 7, 0.6],
      [3, 15, 0.45],
      [4, 7, 0.6],
      [5, 14, 0.45],
    ],
  },
  // Tribunal: a measured procession of sustained low voices.
  12: {
    tonic: 110,
    beat: 1.08,
    timbre: 'triangle',
    bass: [0, -2, -4, -5],
    melody: [
      [0, 7, 2.7],
      [0.15, 12, 2.5],
      [3, 10, 2.8],
      [3.15, 15, 2.6],
    ],
  },
  // Watch: a sparse warning signal with a close, uneasy interval.
  13: {
    tonic: 92.5,
    beat: 0.73,
    timbre: 'sine',
    bass: [0, 1, 0, -2],
    melody: [
      [0, 12, 0.5],
      [0.55, 13, 0.4],
      [2.8, 7, 1.1],
      [5, 12, 0.5],
    ],
  },
};
export type Cue =
  'touch' | 'seal' | 'win' | 'unlock' | 'miss' | 'death' | 'flow' | 'shield' | 'gold' | 'rank';
type StopNote = (fade?: number) => void;
function note(
  ctx: AudioContext,
  notes: Set<StopNote>,
  frequency: number,
  start: number,
  duration: number,
  level: number,
  type: OscillatorType = 'sine',
) {
  const oscillator = ctx.createOscillator(),
    envelope = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(level, start + Math.min(0.4, duration / 8));
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope);
  envelope.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.01);
  function release() {
    oscillator.disconnect();
    envelope.disconnect();
    notes.delete(stop);
  }
  function stop(fade = 0) {
    const now = ctx.currentTime;
    if (fade && start < now && ctx.state === 'running') {
      if (typeof envelope.gain.cancelAndHoldAtTime === 'function') {
        envelope.gain.cancelAndHoldAtTime(now);
      } else {
        envelope.gain.cancelScheduledValues(now);
        envelope.gain.setValueAtTime(Math.max(envelope.gain.value, 0.0001), now);
      }
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + fade);
      oscillator.stop(now + fade);
    } else {
      oscillator.stop(now);
      release();
    }
  }
  notes.add(stop);
  oscillator.onended = release;
}
const preferenceEvent = 'observatory-audio-change';
function subscribePreferences(update: () => void) {
  window.addEventListener('storage', update);
  window.addEventListener(preferenceEvent, update);
  return () => {
    window.removeEventListener('storage', update);
    window.removeEventListener(preferenceEvent, update);
  };
}
function useAudioPreference(channel: 'music' | 'effects') {
  const key = 'rune-and-reason.audio.' + channel;
  const sessionOverride = useRef<boolean | null>(null);
  const enabled = useSyncExternalStore(
    subscribePreferences,
    () => {
      if (sessionOverride.current !== null) return sessionOverride.current;
      try {
        return localStorage.getItem(key) === 'on';
      } catch {
        return false;
      }
    },
    () => false,
  );
  function save(value: boolean) {
    try {
      localStorage.setItem(key, value ? 'on' : 'off');
      sessionOverride.current = null;
    } catch {
      sessionOverride.current = value;
    }
    window.dispatchEvent(new Event(preferenceEvent));
  }
  return [enabled, save] as const;
}
export function useObservatoryAudio(theme: 'ambient' | 'boss' = 'ambient', realm = 0) {
  const [music, setMusic] = useAudioPreference('music'),
    [effects, setEffects] = useAudioPreference('effects');
  const musicCtx = useRef<AudioContext | null>(null),
    fxCtx = useRef<AudioContext | null>(null);
  const musicNotes = useRef(new Set<StopNote>()),
    fxNotes = useRef(new Set<StopNote>());
  function context(ref: typeof musicCtx) {
    if (typeof AudioContext === 'undefined') return null;
    ref.current ??= new AudioContext();
    if (!document.hidden) void ref.current.resume().catch(() => {});
    return ref.current;
  }
  useEffect(() => {
    if (!music) return;
    let ctx = musicCtx.current;
    let bar = 0,
      disposed = false,
      playback = 0;
    let timer: number | undefined;
    const notes = musicNotes.current;
    const composition = realmScores[realm];
    const beat = composition ? composition.beat * (theme === 'boss' ? 0.8 : 1) : 0;
    const interval = composition ? beat * 6000 : theme === 'boss' ? 3200 : 5200;
    function phrase() {
      if (!ctx || disposed || document.hidden || ctx.state !== 'running') return;
      if (composition) {
        const t = ctx.currentTime + 0.14;
        const tonic =
          composition.tonic * 2 ** (composition.bass[bar++ % composition.bass.length] / 12);
        note(ctx, notes, tonic / 2, t, beat * 5.85, 0.034);
        for (const [onset, pitch, duration] of composition.melody) {
          note(
            ctx,
            notes,
            tonic * 2 ** (pitch / 12),
            t + beat * onset,
            beat * duration,
            0.025,
            composition.timbre,
          );
        }
        if (theme === 'boss') {
          for (let pulse = 0; pulse < 6; pulse++)
            note(ctx, notes, tonic / 2, t + beat * pulse, beat * 0.48, 0.048, 'triangle');
        }
        return;
      }
      const score = theme === 'boss' ? bossScore : ambientScore;
      // Leave room for the previous theme's 120 ms release, without overlapping scores.
      const chord = score[bar++ % score.length],
        t = ctx.currentTime + 0.14;
      if (theme === 'boss') {
        note(ctx, notes, chord[0], t, 3.1, 0.04, 'triangle');
        note(ctx, notes, chord[1], t + 0.12, 2.9, 0.018);
        note(ctx, notes, chord[3], t + 0.3, 2.6, 0.012);
        for (let beat = 0; beat < 4; beat++) {
          note(ctx, notes, chord[0] / 2, t + beat * 0.8, 0.5, 0.055);
          note(ctx, notes, chord[2], t + beat * 0.8 + 0.16, 0.3, 0.014, 'triangle');
        }
      } else {
        note(ctx, notes, chord[0] / 2, t, 5, 0.035);
        note(ctx, notes, chord[1], t + 0.24, 4.7, 0.016, 'triangle');
        note(ctx, notes, chord[2], t + 1.1, 2.4, 0.022);
        note(ctx, notes, chord[3], t + 3.1, 2, 0.014);
      }
    }
    function visibility() {
      if (!ctx && !document.hidden && typeof AudioContext !== 'undefined') {
        musicCtx.current ??= new AudioContext();
        ctx = musicCtx.current;
      }
      if (!ctx) return;
      clearInterval(timer);
      const generation = ++playback;
      if (document.hidden) {
        for (const stop of notes) stop();
        void ctx.suspend().catch(() => {});
      } else
        void ctx
          .resume()
          .then(() => {
            if (disposed || generation !== playback || document.hidden || ctx?.state !== 'running')
              return;
            phrase();
            timer = window.setInterval(phrase, interval);
          })
          .catch(() => {});
    }
    function unlock() {
      if (document.hidden || ctx?.state === 'running') return;
      visibility();
    }
    visibility();
    document.addEventListener('click', unlock, true);
    document.addEventListener('keydown', unlock, true);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      disposed = true;
      document.removeEventListener('click', unlock, true);
      document.removeEventListener('keydown', unlock, true);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
      for (const stop of notes) stop(0.12);
    };
  }, [music, theme, realm]);
  useEffect(() => {
    const notes = [musicNotes.current, fxNotes.current];
    function visibility() {
      const ctx = fxCtx.current;
      if (!ctx) return;
      if (document.hidden) {
        for (const stop of fxNotes.current) stop();
        void ctx.suspend().catch(() => {});
      } else void ctx.resume().catch(() => {});
    }
    document.addEventListener('visibilitychange', visibility);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      for (const voices of notes) for (const stop of voices) stop();
      for (const ref of [musicCtx, fxCtx]) {
        if (ref.current) void ref.current.close().catch(() => {});
        ref.current = null;
      }
    };
  }, []);
  function toggleMusic() {
    if (music) {
      for (const stop of musicNotes.current) stop();
      void musicCtx.current?.close().catch(() => {});
      musicCtx.current = null;
      setMusic(false);
    } else if (context(musicCtx)) setMusic(true);
  }
  function chime(ctx: AudioContext, cue: Cue, step = 0) {
    if (document.hidden || ctx.state !== 'running') return;
    if (cue === 'flow') {
      // Each correct step in a row climbs the scale, capped at an octave.
      const f = 392 * 2 ** ([0, 2, 4, 7, 9, 12][Math.min(step, 5)] / 12);
      note(ctx, fxNotes.current, f, ctx.currentTime, 0.32, 0.05);
      note(ctx, fxNotes.current, f * 2, ctx.currentTime + 0.05, 0.25, 0.014);
      return;
    }
    if (cue === 'death') {
      [164.81, 146.83, 116.54, 82.41, 55].forEach((f, i) => {
        const t = ctx.currentTime + i * 0.18;
        note(ctx, fxNotes.current, f, t, 0.9, 0.045, 'triangle');
        note(ctx, fxNotes.current, f * 1.06, t, 0.7, 0.012);
      });
      return;
    }
    const tones = {
      touch: [392],
      seal: [147, 294, 440],
      win: [294, 370, 440, 587],
      unlock: [587, 740, 880, 1175],
      miss: [174, 147],
      shield: [523, 392],
      gold: [784, 988, 1175, 1568],
      rank: [392, 494, 587, 784, 988],
    }[cue];
    tones.forEach((f, i) => {
      const t =
        ctx.currentTime +
        i * (cue === 'gold' ? 0.09 : 0.13) +
        // The unlock and the mark answer the victory chime once their visuals appear.
        (cue === 'unlock' ? 1.1 : cue === 'gold' || cue === 'rank' ? 0.6 : 0);
      note(ctx, fxNotes.current, f, t, cue === 'touch' ? 0.18 : 1.15, 0.048);
      note(ctx, fxNotes.current, f * 2.71, t, 0.28, 0.009);
    });
  }
  useEffect(() => {
    if (!effects) return;
    function unlock() {
      if (!document.hidden && fxCtx.current?.state !== 'running') context(fxCtx);
    }
    document.addEventListener('click', unlock, true);
    document.addEventListener('keydown', unlock, true);
    return () => {
      document.removeEventListener('click', unlock, true);
      document.removeEventListener('keydown', unlock, true);
    };
  }, [effects]);
  function toggleEffects() {
    if (effects) {
      for (const stop of fxNotes.current) stop();
      void fxCtx.current?.close().catch(() => {});
      fxCtx.current = null;
      setEffects(false);
    } else {
      const ctx = context(fxCtx);
      if (ctx) {
        setEffects(true);
        if (!document.hidden)
          void ctx
            .resume()
            .then(() => {
              if (fxCtx.current === ctx) chime(ctx, 'touch');
            })
            .catch(() => {});
      }
    }
  }
  function play(cue: Cue, step?: number) {
    if (effects && fxCtx.current && !document.hidden) chime(fxCtx.current, cue, step);
  }
  return { music, effects, toggleMusic, toggleEffects, play };
}
