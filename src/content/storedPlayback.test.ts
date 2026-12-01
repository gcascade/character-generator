import {
  defaultPlayback,
  parseStoredPlayback,
  SPEED_STEPS,
} from './storedPlayback';

describe('autoplay choices (maintainer feedback)', () => {
  it('reads stored choices, and falls back to the defaults', () => {
    expect(
      parseStoredPlayback(
        JSON.stringify({ version: 1, autoStart: true, speed: 'fast' }),
      ),
    ).toEqual({ autoStart: true, speed: 'fast', voice: 'classic' });
    expect(
      parseStoredPlayback(
        JSON.stringify({
          version: 1,
          autoStart: false,
          speed: 'slow',
          voice: 'epic',
        }),
      ),
    ).toEqual({ autoStart: false, speed: 'slow', voice: 'epic' });
    expect(parseStoredPlayback(null)).toEqual(defaultPlayback());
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
});
