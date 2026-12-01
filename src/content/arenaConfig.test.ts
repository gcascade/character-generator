import { arenaSetup } from '@Test/stubs/Arena.stubs';
import {
  configOf,
  parseStoredPresets,
  PRESETS,
  RANDOM,
  sameConfig,
  withConfig,
} from './arenaConfig';

describe('arena setups and presets (maintainer feedback)', () => {
  it('applies a configuration and reads it back', () => {
    for (const { config } of PRESETS) {
      const setup = withConfig({ ...arenaSetup, shownRounds: 4 }, config);
      expect(setup.shownRounds).toBe(0);
      expect(setup.contestants).toBe(arenaSetup.contestants);
      expect(sameConfig(configOf(setup, config.voice), config)).toBe(true);
    }
    const random = withConfig(arenaSetup, {
      theme: RANDOM,
      season: 'harvest',
      voice: 'epic',
    });
    expect(random.randomTheme).toBe(true);
    expect(random.theme).toBeUndefined();
    expect(random.season).toBe('harvest');
  });

  it('reads an older tournament with a random arena as a random theme', () => {
    const setup = {
      ...arenaSetup,
      tournament: { matches: 3 as const, current: 1, randomArena: true },
    };
    expect(configOf(setup, 'classic')).toEqual({
      theme: RANDOM,
      matches: 3,
      voice: 'classic',
    });
  });

  it('keeps the readable saved presets only', () => {
    const raw = JSON.stringify({
      version: 1,
      presets: [
        { id: 'a', name: 'Mine', config: { theme: 'ruins', voice: 'epic' } },
        { id: 'b', name: '', config: { voice: 'epic' } },
        { id: 'c', name: 'Odd', config: { theme: 'moon', voice: 'loud' } },
      ],
    });
    expect(parseStoredPresets(raw)).toEqual([
      { id: 'a', name: 'Mine', config: { theme: 'ruins', voice: 'epic' } },
      { id: 'c', name: 'Odd', config: { voice: 'classic' } },
    ]);
    expect(parseStoredPresets('{oops')).toEqual([]);
  });
});
