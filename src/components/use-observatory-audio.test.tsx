import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useObservatoryAudio } from './use-observatory-audio';

class MockOscillator {
  type = 'sine';
  frequency = { value: 0 };
  connect = vi.fn();
  disconnect = vi.fn();
  start = vi.fn();
  stop = vi.fn();
  onended: (() => void) | null = null;
}
class MockGain {
  gain = {
    value: 0.04,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelAndHoldAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  };
  connect = vi.fn();
  disconnect = vi.fn();
}
class MockAudioContext {
  static instances: MockAudioContext[] = [];
  currentTime = 0;
  state = 'suspended';
  destination = {};
  oscillators: MockOscillator[] = [];
  gains: MockGain[] = [];
  resume = vi.fn(async () => {
    this.state = 'running';
  });
  suspend = vi.fn(async () => {
    this.state = 'suspended';
  });
  close = vi.fn(async () => {
    this.state = 'closed';
  });
  createOscillator() {
    const oscillator = new MockOscillator();
    this.oscillators.push(oscillator);
    return oscillator;
  }
  createGain() {
    const gain = new MockGain();
    this.gains.push(gain);
    return gain;
  }
  constructor() {
    MockAudioContext.instances.push(this);
  }
}

async function flush() {
  await act(async () => {});
}
function visibility(hidden: boolean) {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  MockAudioContext.instances = [];
  vi.stubGlobal('AudioContext', MockAudioContext);
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('observatory audio', () => {
  it('keeps both themes and cues silent until independently opted in', async () => {
    const { result, rerender } = renderHook(
      ({ theme }: { theme: 'ambient' | 'boss' }) => useObservatoryAudio(theme),
      { initialProps: { theme: 'ambient' } },
    );
    act(() => result.current.play('death'));
    rerender({ theme: 'boss' });
    await flush();
    act(() => vi.advanceTimersByTime(10400));
    expect(MockAudioContext.instances).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(result.current.music).toBe(false);
    expect(result.current.effects).toBe(false);
  });

  it.each(['music', 'effects'] as const)(
    'restores only %s on a new visit and remembers switching it off',
    async (channel) => {
      const toggle = channel === 'music' ? 'toggleMusic' : 'toggleEffects';
      const first = renderHook(() => useObservatoryAudio());
      act(() => first.result.current[toggle]());
      first.unmount();
      const second = renderHook(() => useObservatoryAudio());
      expect(second.result.current[channel]).toBe(true);
      expect(second.result.current[channel === 'music' ? 'effects' : 'music']).toBe(false);
      await flush();
      expect(MockAudioContext.instances).toHaveLength(channel === 'music' ? 2 : 1);
      if (channel === 'music') expect(MockAudioContext.instances[1].oscillators).toHaveLength(4);
      act(() => document.dispatchEvent(new Event('click')));
      await flush();
      act(() => second.result.current.play('touch'));
      expect(MockAudioContext.instances[1].oscillators.length).toBeGreaterThan(0);
      act(() => second.result.current[toggle]());
      second.unmount();
      const third = renderHook(() => useObservatoryAudio());
      expect(third.result.current[channel]).toBe(false);
    },
  );

  it('retries restored music on the first interaction when autoplay is blocked', async () => {
    localStorage.setItem('rune-and-reason.audio.music', 'on');
    vi.stubGlobal(
      'AudioContext',
      class extends MockAudioContext {
        constructor() {
          super();
          this.resume.mockRejectedValueOnce(new Error('Autoplay blocked'));
        }
      },
    );
    renderHook(() => useObservatoryAudio('ambient', 11));
    await flush();
    const ctx = MockAudioContext.instances[0];
    expect(ctx.oscillators).toHaveLength(0);
    act(() => document.dispatchEvent(new Event('click')));
    await flush();
    expect(ctx.oscillators.length).toBeGreaterThan(0);
    expect(vi.getTimerCount()).toBe(1);
  });

  it('defaults to the existing ambient score and cadence', async () => {
    const { result } = renderHook(() => useObservatoryAudio());
    act(() => result.current.toggleMusic());
    await flush();
    const ctx = MockAudioContext.instances[0];
    expect(ctx.oscillators.map((voice) => voice.frequency.value)).toEqual([
      73.415, 220, 293.66, 349.23,
    ]);
    act(() => vi.advanceTimersByTime(5199));
    expect(ctx.oscillators).toHaveLength(4);
    act(() => vi.advanceTimersByTime(1));
    expect(ctx.oscillators).toHaveLength(8);
    expect(ctx.oscillators[4].frequency.value).toBe(65.405);
    expect(result.current.effects).toBe(false);
    act(() => result.current.play('death'));
    expect(MockAudioContext.instances).toHaveLength(1);
    expect(ctx.oscillators).toHaveLength(8);
  });

  it('cancels future notes and fades active notes before switching scores and timers', async () => {
    const { result, rerender } = renderHook(
      ({ theme }: { theme: 'ambient' | 'boss' }) => useObservatoryAudio(theme),
      { initialProps: { theme: 'ambient' } },
    );
    act(() => result.current.toggleMusic());
    await flush();
    const ctx = MockAudioContext.instances[0];
    const ambient = [...ctx.oscillators];
    ctx.currentTime = 0.5;
    rerender({ theme: 'boss' });
    await flush();
    expect(ambient[0].stop).toHaveBeenLastCalledWith(0.62);
    expect(ambient[1].stop).toHaveBeenLastCalledWith(0.62);
    expect(ctx.gains[0].gain.cancelAndHoldAtTime).toHaveBeenCalledWith(0.5);
    expect(ctx.gains[0].gain.exponentialRampToValueAtTime).toHaveBeenLastCalledWith(0.0001, 0.62);
    for (const voice of ambient.slice(2)) {
      expect(voice.stop).toHaveBeenLastCalledWith(0.5);
      expect(voice.disconnect).toHaveBeenCalled();
    }
    const boss = ctx.oscillators.slice(4);
    expect(boss.map((voice) => voice.frequency.value)).toEqual([
      55, 65.41, 58.27, 27.5, 82.41, 27.5, 82.41, 27.5, 82.41, 27.5, 82.41,
    ]);
    expect(boss[0].type).toBe('triangle');
    expect(boss[0].start).toHaveBeenCalledWith(0.64);
    expect(vi.getTimerCount()).toBe(1);
    act(() => vi.advanceTimersByTime(3199));
    expect(ctx.oscillators).toHaveLength(15);
    act(() => vi.advanceTimersByTime(1));
    expect(ctx.oscillators).toHaveLength(26);
    expect(ctx.oscillators[15].frequency.value).toBe(51.91);

    ctx.currentTime = 1;
    const previous = ctx.oscillators.slice(4);
    rerender({ theme: 'ambient' });
    await flush();
    for (const voice of previous) {
      expect(voice.stop).toHaveBeenCalledTimes(2);
      expect(voice.stop.mock.lastCall?.[0]).toBeLessThanOrEqual(1.12);
    }
    expect(ctx.oscillators.slice(-4).map((voice) => voice.frequency.value)).toEqual([
      73.415, 220, 293.66, 349.23,
    ]);
    expect(ctx.oscillators.at(-4)?.start.mock.calls[0][0]).toBeCloseTo(1.14);
    expect(vi.getTimerCount()).toBe(1);
    act(() => vi.advanceTimersByTime(5200));
    expect(ctx.oscillators).toHaveLength(34);
  });

  it('falls back to baseline automation methods when cancelAndHoldAtTime is unavailable', async () => {
    const { result, rerender } = renderHook(
      ({ theme }: { theme: 'ambient' | 'boss' }) => useObservatoryAudio(theme),
      { initialProps: { theme: 'ambient' } },
    );
    act(() => result.current.toggleMusic());
    await flush();
    const ctx = MockAudioContext.instances[0];
    ctx.currentTime = 0.5;
    for (const gain of ctx.gains) Reflect.deleteProperty(gain.gain, 'cancelAndHoldAtTime');
    rerender({ theme: 'boss' });
    await flush();
    expect(ctx.gains[0].gain.cancelScheduledValues).toHaveBeenCalledWith(0.5);
    expect(ctx.gains[0].gain.setValueAtTime).toHaveBeenLastCalledWith(0.04, 0.5);
    expect(ctx.gains[0].gain.exponentialRampToValueAtTime).toHaveBeenLastCalledWith(0.0001, 0.62);
    expect(ctx.oscillators[0].stop).toHaveBeenLastCalledWith(0.62);
  });

  it('does not schedule a stale theme when resume resolves after a switch', async () => {
    const { result, rerender } = renderHook(
      ({ theme }: { theme: 'ambient' | 'boss' }) => useObservatoryAudio(theme),
      { initialProps: { theme: 'ambient' } },
    );
    let resume!: () => void;
    act(() => result.current.toggleMusic());
    const ctx = MockAudioContext.instances[0];
    // The initial effect's promise is still queued when it is disposed.
    ctx.resume.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resume = resolve;
        }),
    );
    rerender({ theme: 'boss' });
    await flush();
    expect(ctx.oscillators).toHaveLength(0);
    await act(async () => resume());
    expect(ctx.oscillators).toHaveLength(11);
    expect(ctx.oscillators[0].frequency.value).toBe(55);
  });

  it('stops all music immediately on opt-out and stays silent across theme changes', async () => {
    const { result, rerender } = renderHook(
      ({ theme }: { theme: 'ambient' | 'boss' }) => useObservatoryAudio(theme),
      { initialProps: { theme: 'boss' } },
    );
    act(() => result.current.toggleMusic());
    await flush();
    const ctx = MockAudioContext.instances[0];
    act(() => result.current.toggleMusic());
    rerender({ theme: 'ambient' });
    await flush();
    act(() => vi.advanceTimersByTime(10400));
    expect(ctx.close).toHaveBeenCalledOnce();
    expect(ctx.oscillators).toHaveLength(11);
    for (const voice of ctx.oscillators) {
      expect(voice.stop).toHaveBeenLastCalledWith(0);
      expect(voice.disconnect).toHaveBeenCalled();
    }
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not play a queued phrase or opt-in chime after unmount', async () => {
    const { result, unmount } = renderHook(() => useObservatoryAudio('boss'));
    act(() => {
      result.current.toggleMusic();
      result.current.toggleEffects();
    });
    unmount();
    await flush();
    for (const ctx of MockAudioContext.instances) {
      expect(ctx.oscillators).toHaveLength(0);
      expect(ctx.close).toHaveBeenCalledOnce();
    }
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not resume or schedule sound when opted in while hidden', async () => {
    visibility(true);
    const { result } = renderHook(() => useObservatoryAudio('boss'));
    act(() => {
      result.current.toggleMusic();
      result.current.toggleEffects();
    });
    await flush();
    for (const ctx of MockAudioContext.instances) {
      expect(ctx.resume).not.toHaveBeenCalled();
      expect(ctx.oscillators).toHaveLength(0);
    }
    visibility(false);
    await flush();
    const [music, effects] = MockAudioContext.instances;
    expect(music.oscillators).toHaveLength(11);
    act(() => result.current.play('death'));
    expect(effects.oscillators).toHaveLength(10);
  });

  it('plays a distinct descending dissonant death cue with effects only', async () => {
    const { result } = renderHook(() => useObservatoryAudio('boss'));
    act(() => result.current.toggleEffects());
    await flush();
    const ctx = MockAudioContext.instances[0];
    const initial = ctx.oscillators.length;
    act(() => result.current.play('miss'));
    const miss = ctx.oscillators.slice(initial);
    expect(miss.map((voice) => voice.frequency.value)).toEqual([174, 174 * 2.71, 147, 147 * 2.71]);
    const beforeDeath = ctx.oscillators.length;
    act(() => result.current.play('death'));
    const death = ctx.oscillators.slice(beforeDeath);
    expect(death.filter((_, i) => i % 2 === 0).map((voice) => voice.frequency.value)).toEqual([
      164.81, 146.83, 116.54, 82.41, 55,
    ]);
    death.forEach((voice, i) => {
      expect(voice.start).toHaveBeenCalledWith(Math.floor(i / 2) * 0.18);
      expect(voice.type).toBe(i % 2 === 0 ? 'triangle' : 'sine');
    });
    expect(result.current.music).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    act(() => result.current.toggleEffects());
    const count = ctx.oscillators.length;
    act(() => result.current.play('death'));
    expect(ctx.oscillators).toHaveLength(count);
    expect(ctx.close).toHaveBeenCalledOnce();
    for (const voice of ctx.oscillators) expect(voice.disconnect).toHaveBeenCalled();
  });

  it('cancels music and effects in the background and resumes only the current theme', async () => {
    const { result, rerender } = renderHook(
      ({ theme }: { theme: 'ambient' | 'boss' }) => useObservatoryAudio(theme),
      { initialProps: { theme: 'ambient' } },
    );
    act(() => {
      result.current.toggleMusic();
      result.current.toggleEffects();
    });
    await flush();
    const [music, effects] = MockAudioContext.instances;
    visibility(true);
    await flush();
    for (const ctx of [music, effects]) {
      expect(ctx.suspend).toHaveBeenCalled();
      for (const voice of ctx.oscillators) expect(voice.stop).toHaveBeenLastCalledWith(0);
    }
    expect(vi.getTimerCount()).toBe(0);
    rerender({ theme: 'boss' });
    act(() => {
      result.current.play('death');
      vi.advanceTimersByTime(10400);
    });
    expect(music.oscillators).toHaveLength(4);
    expect(effects.oscillators).toHaveLength(2);
    visibility(false);
    await flush();
    expect(music.oscillators).toHaveLength(15);
    expect(music.oscillators[4].frequency.value).toBe(55);
    act(() => vi.advanceTimersByTime(3199));
    expect(music.oscillators).toHaveLength(15);
    act(() => vi.advanceTimersByTime(1));
    expect(music.oscillators).toHaveLength(26);
    act(() => result.current.play('death'));
    expect(effects.oscillators).toHaveLength(12);
  });

  it('releases ended nodes and closes both contexts and cancels timers on unmount', async () => {
    const { result, unmount } = renderHook(() => useObservatoryAudio());
    act(() => {
      result.current.toggleMusic();
      result.current.toggleEffects();
    });
    await flush();
    const [music, effects] = MockAudioContext.instances;
    music.oscillators[0].onended?.();
    expect(music.oscillators[0].disconnect).toHaveBeenCalledOnce();
    expect(music.gains[0].disconnect).toHaveBeenCalledOnce();
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    for (const ctx of [music, effects]) {
      expect(ctx.close).toHaveBeenCalledOnce();
      for (const voice of ctx.oscillators) expect(voice.disconnect).toHaveBeenCalled();
      for (const gain of ctx.gains) expect(gain.disconnect).toHaveBeenCalled();
    }
    const count = music.oscillators.length;
    visibility(false);
    await flush();
    expect(music.oscillators).toHaveLength(count);
  });

  it('handles unavailable Web Audio without enabling sound', () => {
    vi.stubGlobal('AudioContext', undefined);
    const { result } = renderHook(() => useObservatoryAudio('boss'));
    act(() => {
      result.current.toggleMusic();
      result.current.toggleEffects();
    });
    expect(result.current.music).toBe(false);
    expect(result.current.effects).toBe(false);
  });
});

it('changes the score for each playable realm and keeps its motif in the boss fight', async () => {
  const { result, rerender } = renderHook(
    ({ root, boss }) => useObservatoryAudio(boss ? 'boss' : 'ambient', root),
    { initialProps: { root: 0, boss: false } },
  );
  act(() => result.current.toggleMusic());
  await flush();
  const voices = MockAudioContext.instances[0].oscillators;
  const signatures = new Set([voices.map((v) => v.frequency.value).join(',')]);
  for (const root of [8, 9, 10, 11, 12, 13]) {
    const start = voices.length;
    rerender({ root, boss: false });
    await flush();
    const melody = voices.slice(start).map((v) => v.frequency.value);
    expect(melody.length).toBeGreaterThan(1);
    signatures.add(melody.join(','));
    const battle = voices.length;
    rerender({ root, boss: true });
    await flush();
    const battleNotes = voices.slice(battle).map((v) => v.frequency.value);
    expect(battleNotes.slice(0, melody.length)).toEqual(melody);
    expect(battleNotes.length).toBeGreaterThan(melody.length);
  }
  expect(signatures.size).toBe(7);
});
