import {
  defaultPlayback,
  parseStoredPlayback,
  SPEED_STEPS,
  VOICES,
  voiceFor,
} from './storedPlayback';

describe('autoplay choices (maintainer feedback)', () => {
  it('reads stored choices, and falls back to the defaults', () => {
    expect(
      parseStoredPlayback(
        JSON.stringify({ version: 1, autoStart: true, speed: 'fast' }),
      ),
    ).toEqual({ autoStart: true, speed: 'fast', voice: 'random' });
    expect(
      parseStoredPlayback(
        JSON.stringify({
          version: 2,
          autoStart: false,
          speed: 'slow',
          voice: 'epic',
        }),
      ),
    ).toEqual({ autoStart: false, speed: 'slow', voice: 'epic' });
    expect(parseStoredPlayback(null)).toEqual(defaultPlayback());
    expect(defaultPlayback().voice).toBe('random');
    expect(parseStoredPlayback('{oops')).toEqual(defaultPlayback());
    expect(
      parseStoredPlayback(
        JSON.stringify({ version: 1, autoStart: true, speed: 'warp' }),
      ),
    ).toEqual(defaultPlayback());
  });

  it('types faster and pauses less at a higher speed', () => {
    expect(SPEED_STEPS.fast.chars).toBeGreaterThan(SPEED_STEPS.slow.chars);
    expect(SPEED_STEPS.fast.pauseMs).toBeLessThan(SPEED_STEPS.slow.pauseMs);
  });

  it('reads the old default voice of version 1 as random', () => {
    expect(
      parseStoredPlayback(
        JSON.stringify({
          version: 1,
          autoStart: false,
          speed: 'normal',
          voice: 'classic',
        }),
      ).voice,
    ).toBe('random');
  });

  it('draws a random narrator from the seed, the same on every replay', () => {
    expect(voiceFor('epic', 'abc')).toBe('epic');
    const drawn = voiceFor('random', 'abc');
    expect(VOICES).toContain(drawn);
    expect(voiceFor('random', 'abc')).toBe(drawn);
    const voices = new Set(
      Array.from({ length: 40 }, (_, i) => voiceFor('random', `seed-${i}`)),
    );
    expect(voices.size).toBe(VOICES.length);
  });
});
