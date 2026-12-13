/**
 * Campaign engine, stage 2 (spec 018 US1d, US1g): days and seasons, supplies and hunger, fatigue,
 * the villain's clock, crossroads and named places.
 */
import { onward } from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import type { Character } from '../types/character';
import {
  applyEffects,
  beginSituation,
  campaignDice,
  choose,
  crossroadsFor,
  dangerHere,
  dangerOf,
  freeMembers,
  isClimax,
  replay,
  seasonOf,
  situationById,
  skillBreakdown,
  startCampaign,
  startSeasonOf,
  startState,
  step,
} from './campaign';
import { placeName, renderDecision, renderEntry } from './campaignText';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const T = CAMPAIGN.tuning;

const company = (size: number, seed = 'company'): Character[] =>
  withSeededRandom(seed, () =>
    Array.from({ length: size }, () => generateRandomCharacter()),
  );

const setup = (size = 3, seed = 'seed', extra: Partial<Campaign> = {}) => {
  const campaign = { ...startCampaign(company(size), seed), ...extra };
  return { campaign, state: startState(campaign) };
};

/** The same, on the fixed thresholds arcs had before graded rules (rules < 12). */
const fixed = (size = 3, seed = 'seed') => {
  const { campaign, state } = setup(size, seed);
  delete state.graded;
  return { campaign, state };
};

const forceRoll = (value: number) =>
  vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
    ...createRandom(seed),
    roll: () => value,
  }));

/** Plays the first available option until the predicate holds. */
const playUntil = (
  campaign: Campaign,
  state: CampaignState,
  done: (s: CampaignState) => boolean,
  limit = 300,
) => {
  let current = { campaign, state };
  for (let i = 0; i < limit && !done(current.state); i++) {
    if (!current.state.pending) break;
    const option = onward(current.state.pending.options);
    current = choose(current.campaign, current.state, option.index);
  }
  return current;
};

const announced = (state: CampaignState) =>
  state.log.filter((e) => e.kind === 'announcement').map((e) => e.announce);

afterEach(() => vi.restoreAllMocks());

describe('campaign time (spec 018 US1d)', () => {
  it('turns the seasons every 90 days from the starting one', () => {
    const { campaign } = setup(1, 'seed', { startSeason: 3 });
    expect(seasonOf(campaign, 1)).toBe('winter');
    expect(seasonOf(campaign, T.seasonDays)).toBe('winter');
    expect(seasonOf(campaign, T.seasonDays + 1)).toBe('spring');
    expect(seasonOf(campaign, 4 * T.seasonDays + 1)).toBe('winter');
    // Older campaigns, stored without a season, get the same draw.
    const fresh = startCampaign(company(1), 'old');
    expect(fresh.startSeason).toBe(startSeasonOf('old'));
    const older: Campaign = { ...fresh, startSeason: undefined };
    expect(seasonOf(older, 1)).toBe(seasonOf(fresh, 1));
  });

  it('eats one ration per free member and per day, and tells a new season', () => {
    const { campaign, state } = setup(3, 'seed', { startSeason: 0 });
    state.day = T.seasonDays - 1;
    const supplies = state.supplies;
    const applied = applyEffects(state, campaign, [{ days: 2 }]);
    expect(state.day).toBe(T.seasonDays + 1);
    expect(state.supplies).toBe(supplies - 6);
    expect(applied).toContainEqual({ kind: 'days', value: 2 });
    expect(announced(state)).toContain('season-summer');
  });

  it('starves the company: hunger, then a penalty, then ailments, until it eats (rules < 12)', () => {
    const { campaign, state } = fixed(2);
    const [a] = state.order;
    state.supplies = 0;
    applyEffects(state, campaign, [{ days: 1 }]);
    expect(state.members[a].hunger).toBe(1);
    expect(
      skillBreakdown(state, a, 'melee').modifiers.map((m) => m.source),
    ).not.toContain('hunger');
    applyEffects(state, campaign, [{ days: 1 }]);
    expect(skillBreakdown(state, a, 'melee').modifiers).toContainEqual({
      source: 'hunger',
      value: -5,
    });
    expect(announced(state)).toContain('hungry');
    const starving = applyEffects(state, campaign, [
      { days: T.starveFrom - 2 },
    ]);
    expect(starving).toContainEqual({
      kind: 'ailment',
      ailment: 'exhausted',
      member: a,
    });
    expect(starving).toContainEqual({ kind: 'hunger', value: T.starveFrom });
    // Never death by hunger alone, and the penalty stops at −20.
    applyEffects(state, campaign, [{ days: 20 }]);
    expect(freeMembers(state)).toHaveLength(2);
    expect(skillBreakdown(state, a, 'melee').modifiers).toContainEqual({
      source: 'hunger',
      value: -20,
    });
    const ate = applyEffects(state, campaign, [{ supplies: 10 }]);
    expect(ate).toContainEqual({ kind: 'ate' });
    expect(state.members[a].hunger).toBe(0);
  });

  it('tires a member who loses a fight, and rest clears it', () => {
    const { campaign, state } = setup(1);
    const [a] = state.order;
    beginSituation(state, campaign, 'wolves');
    const fight = state.pending!.options.find((o) => o.id === 'fight')!;
    forceRoll(89);
    const after = step(state, campaign, fight.index);
    expect(after.members[a].fatigue).toBeGreaterThan(0);
    expect(after.log.at(-1)!.effects).toContainEqual(
      expect.objectContaining({ kind: 'fatigue', member: a }),
    );
    applyEffects(after, campaign, [{ rest: true }]);
    expect(after.members[a].fatigue).toBe(0);
  });

  it('reads the season in options: bonuses, and options only in their season', () => {
    const winter = setup(1, 'seed', { startSeason: 3 });
    beginSituation(winter.state, winter.campaign, 'wolves');
    const fight = winter.state.pending!.options.find((o) => o.id === 'fight')!;
    expect(fight.modifiers).toContainEqual({ source: 'season', value: -10 });
    beginSituation(winter.state, winter.campaign, 'forage');
    const berries = winter.state.pending!.options.find(
      (o) => o.id === 'berries',
    )!;
    expect(berries).toMatchObject({ available: false, reason: 'season' });
    const autumn = setup(1, 'seed', { startSeason: 2 });
    beginSituation(autumn.state, autumn.campaign, 'forage');
    expect(
      autumn.state.pending!.options.find((o) => o.id === 'berries')!.available,
    ).toBe(true);
  });

  it("advances the villain's plan with the days, and hardens the climax (rules < 12)", () => {
    const { campaign, state } = fixed(2);
    applyEffects(state, campaign, [{ supplies: 100 }]);
    applyEffects(state, campaign, [{ days: T.villainDays[0] }]);
    expect(state.villainStage).toBe(1);
    applyEffects(state, campaign, [{ villain: T.villainDays.at(-1)! }]);
    expect(state.villainStage).toBe(T.villainDays.length);
    expect(announced(state)).toEqual(
      T.villainDays.map((_, i) => `villain-${i + 1}`),
    );
    beginSituation(state, campaign, 'climax-tower');
    expect(state.pending!.options[0].modifiers).toContainEqual({
      source: 'villain',
      value: -T.villainPenalty * T.villainDays.length,
    });
  });

  it('rewards a company that reaches the climax before the villain is ready', () => {
    // A drawn arc length (rules before spec 021) brings the climax on time; paced arcs get there by the story.
    const base = setup(3, 'swift');
    const campaign = {
      ...base.campaign,
      arcs: base.campaign.arcs.map((a, i) =>
        i === 0 ? { ...a, rules: 5 } : a,
      ),
    };
    const state = startState(campaign);
    state.length = 2;
    const gold = state.gold;
    const done = playUntil(
      campaign,
      state,
      (s) => !!s.situation && isClimax(situationById(s.situation.id)!),
    );
    const swift = done.state.log.find((e) => e.announce === 'swift');
    expect(swift?.effects).toContainEqual({
      kind: 'gold',
      value: T.swiftReward.gold,
    });
    expect(done.state.gold).toBeGreaterThanOrEqual(gold);
    expect(renderEntry(swift!, done.state, done.campaign, 'fr')).not.toBe('');
  });

  it('restocks between arcs, and replays time exactly', () => {
    const { campaign, state } = setup(4, 'arcs');
    forceRoll(5);
    const ended = playUntil(
      campaign,
      state,
      (s) => s.pending?.kind === 'arcEnd',
    );
    const next = choose(ended.campaign, { ...ended.state, supplies: 0 }, 0);
    expect(next.state.day).toBe(ended.state.day + T.arcGapDays);
    expect(next.state.supplies).toBe(
      T.restockDays * freeMembers(next.state).length,
    );
    vi.restoreAllMocks();
    const played = playUntil(
      campaign,
      startState(campaign),
      (s) => s.index >= 30,
    );
    expect(replay(played.campaign)).toEqual(played.state);
  });
});

describe('campaign roads (spec 018 US1g)', () => {
  const atCrossroads = (seed = 'roads') => {
    const { campaign, state } = setup(3, seed);
    return playUntil(campaign, state, (s) => s.pending?.kind === 'crossroads');
  };

  it('offers 2–3 destinations of distinct kinds, with travel days and danger', () => {
    const { state, campaign } = atCrossroads();
    expect(state.pending?.kind).toBe('crossroads');
    const ways = state.pending!.options.filter((o) => o.destination);
    expect(ways.length).toBeGreaterThanOrEqual(2);
    expect(ways.length).toBeLessThanOrEqual(3);
    const kinds = ways.map((o) => o.destination!.place.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
    for (const o of ways) {
      const [min, max] = CAMPAIGN.places[o.destination!.place.kind].travel;
      expect(o.cost!.days).toBeGreaterThanOrEqual(min);
      expect(o.cost!.days).toBeLessThanOrEqual(max);
      expect(o.danger).toBe(CAMPAIGN.places[o.destination!.place.kind].danger);
    }
    const rendered = renderDecision(state, campaign, 'en')!;
    expect(rendered.kind).toBe('crossroads');
    expect(rendered.text).not.toBe('');
  });

  it('travels to the place chosen, names it, and draws a situation that fits it', () => {
    const { state, campaign } = atCrossroads();
    const way = state.pending!.options.find((o) => o.destination)!;
    const after = choose(campaign, state, way.index);
    const place = way.destination!.place;
    expect(after.state.place).toEqual(place);
    expect(after.state.places).toContainEqual(place);
    expect(after.state.day).toBe(state.day + way.cost!.days!);
    const entry = after.state.log.find((e) => e.kind === 'crossroads')!;
    expect(renderEntry(entry, after.state, after.campaign, 'en')).toContain(
      placeName(place, 'en'),
    );
    expect(renderEntry(entry, after.state, after.campaign, 'fr')).toContain(
      placeName(place, 'fr'),
    );
    expect(after.state.pending?.kind).toBe('situation');
  });

  it('brings known places back by name', () => {
    let found = false;
    for (let i = 0; i < 40 && !found; i++) {
      const { campaign, state } = setup(3, `known:${i}`);
      const played = playUntil(
        campaign,
        state,
        (s) =>
          s.pending?.kind === 'crossroads' &&
          s.pending.options.some((o) => o.destination?.known),
      );
      const known = played.state.pending?.options.find(
        (o) => o.destination?.known,
      );
      if (!known) continue;
      found = true;
      expect(played.state.places).toContainEqual(known.destination!.place);
    }
    expect(found).toBe(true);
  });

  it('hardens every roll where the company is, after a road that never tires (maintainer feedback)', () => {
    let checked = 0;
    for (let i = 0; i < 40 && checked < 3; i++) {
      const { state, campaign } = atCrossroads(`danger:${i}`);
      const way = state.pending?.options.find(
        (o) => o.destination && o.danger === 'high',
      );
      if (!way) continue;
      let after = step(state, campaign, way.index);
      for (const id of state.order) {
        expect(after.members[id].fatigue).toBeLessThanOrEqual(
          state.members[id].fatigue,
        );
      }
      expect(dangerOf(after.place)).toBe('high');
      // Every scene while the company stays there, not only the first one.
      for (let scenes = 0; scenes < 4; scenes++) {
        if (after.pending?.kind !== 'situation' || after.situation?.inTown) {
          break;
        }
        if (dangerOf(after.place) !== 'high') break;
        const rolled = after.pending.options.filter(
          (o) => o.chance !== undefined,
        );
        for (const o of rolled) {
          expect(o.modifiers).toContainEqual({
            source: 'danger',
            value: T.dangerDifficulty.high,
          });
        }
        checked++;
        after = step(after, campaign, onward(after.pending.options).index);
      }
    }
    expect(checked).toBeGreaterThan(1);
  });

  it('leaves rolls alone in quiet places and in town', () => {
    let seen = 0;
    // Several seeds: harsher failures (spec 021 stage 3) change where one company wanders.
    for (const seed of ['quiet', 'calm', 'still', 'hush']) {
      let { campaign, state } = setup(3, seed);
      for (let i = 0; i < 80; i++) {
        const pending = state.pending;
        if (!pending) break;
        if (
          pending.kind === 'situation' &&
          (dangerHere(state) === 'low' || state.situation?.inTown)
        ) {
          seen++;
          for (const o of pending.options) {
            expect(o.modifiers.map((m) => m.source)).not.toContain('danger');
          }
        }
        ({ campaign, state } = choose(
          campaign,
          state,
          onward(pending.options).index,
        ));
      }
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('offers a day of camp to a tired company', () => {
    const { state, campaign } = atCrossroads();
    const [a] = state.order;
    const tired = structuredClone(state);
    tired.members[a].fatigue = 3;
    tired.pending = crossroadsFor(tired, campaign);
    const camp = tired.pending.options.find((o) => o.id === 'camp')!;
    expect(camp.cost).toEqual({ days: 1 });
    const after = step(tired, campaign, camp.index);
    expect(after.members[a].fatigue).toBe(0);
    expect(after.place).toEqual(tired.place);
    expect(after.day).toBe(tired.day + 1);
    expect(
      crossroadsFor(state, campaign).options.some((o) => o.id === 'camp'),
    ).toBe(state.order.some((id) => state.members[id].fatigue >= 2));
  });

  it("starts the first arc in the party hook's place, and ignores unknown ones", () => {
    const hooked = startCampaign(
      company(2),
      'hook',
      undefined,
      'hook-place-marsh',
    );
    expect(startState(hooked).place.kind).toBe('marsh');
    const odd = startCampaign(company(2), 'hook', undefined, 'no-such-place');
    expect(() => startState(odd)).not.toThrow();
  });
});
