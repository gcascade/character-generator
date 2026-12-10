import { playedCampaign } from '../../test/stubs/Campaign.stubs';
import {
  SEASONS,
  TIMES_OF_DAY,
  WEATHERS,
  type Season,
} from '../types/campaign';
import { skyIsHard, skyModifiers, skyOf, skyWords } from './campaignSky';

describe('the sky (spec 020 stage 3)', () => {
  const { campaign } = playedCampaign(0);
  const old = {
    ...campaign,
    arcs: campaign.arcs.map((a) => ({ ...a, rules: 2 })),
  };

  it('is drawn the same way for the same scene', () => {
    expect(skyOf(campaign, 0, 3, 'spring')).toEqual(
      skyOf(campaign, 0, 3, 'spring'),
    );
  });

  it('does not exist in arcs begun before stage 3', () => {
    expect(campaign.arcs[0].rules).toBeGreaterThanOrEqual(3);
    expect(skyOf(old, 0, 3, 'winter')).toBeUndefined();
  });

  it('fits the season: every time and weather appear where they fit, snow only in winter', () => {
    const seen: Record<Season, Set<string>> = {
      spring: new Set(),
      summer: new Set(),
      autumn: new Set(),
      winter: new Set(),
    };
    for (const season of SEASONS) {
      for (let turn = 0; turn < 2000; turn++) {
        const sky = skyOf(
          { ...campaign, seed: `sky-${turn}` },
          0,
          turn,
          season,
        )!;
        seen[season].add(sky.time).add(sky.weather);
      }
    }
    for (const season of SEASONS) {
      for (const time of TIMES_OF_DAY) expect(seen[season]).toContain(time);
      for (const weather of WEATHERS.filter((w) => w !== 'snow')) {
        expect(seen[season]).toContain(weather);
      }
    }
    expect(seen.winter).toContain('snow');
    expect(seen.summer).not.toContain('snow');
    expect(seen.spring).not.toContain('snow');
    expect(seen.autumn).not.toContain('snow');
  });

  it('makes only the skills it names harder', () => {
    expect(skyModifiers({ time: 'day', weather: 'fog' }, 'perception')).toEqual(
      [{ source: 'sky.fog', value: -10 }],
    );
    expect(skyModifiers({ time: 'day', weather: 'fog' }, 'melee')).toEqual([]);
    expect(skyModifiers({ time: 'day', weather: 'clear' }, 'melee')).toEqual(
      [],
    );
    expect(skyModifiers(undefined, 'perception')).toEqual([]);
  });

  it('makes everything but stealth harder at night', () => {
    expect(skyModifiers({ time: 'night', weather: 'clear' }, 'melee')).toEqual([
      { source: 'sky.night', value: -5 },
    ]);
    expect(
      skyModifiers({ time: 'night', weather: 'clear' }, 'stealth'),
    ).toEqual([{ source: 'sky.night', value: 5 }]);
    expect(
      skyModifiers({ time: 'night', weather: 'storm' }, 'athletics'),
    ).toEqual([
      { source: 'sky.storm', value: -10 },
      { source: 'sky.night', value: -5 },
    ]);
  });

  it('has words for the header, and says when it is hard', () => {
    expect(skyWords({ time: 'dusk', weather: 'fog' }, 'en')).toEqual({
      time: 'Dusk',
      weather: 'Fog',
    });
    expect(skyWords({ time: 'night', weather: 'snow' }, 'fr')).toEqual({
      time: 'Nuit',
      weather: 'Neige',
    });
    expect(skyIsHard({ time: 'day', weather: 'clear' })).toBe(false);
    expect(skyIsHard({ time: 'day', weather: 'rain' })).toBe(false);
    expect(skyIsHard({ time: 'dawn', weather: 'fog' })).toBe(true);
    expect(skyIsHard({ time: 'night', weather: 'clear' })).toBe(true);
  });
});
