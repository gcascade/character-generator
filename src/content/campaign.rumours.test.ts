/** Rumours that lead somewhere (maintainer feedback, rules 26): a place, a road, a scene; talk of the adversary. */
import { describe, expect, it } from 'vitest';
import { playedCampaign } from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import {
  applyEffects,
  choose,
  crossroadsFor,
  samePlace,
  startCampaign,
  startState,
} from './campaign';
import { questOf } from './campaignQuest';
import { renderEntry } from './campaignText';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const placed = CAMPAIGN.rumours.filter((r) =>
  CAMPAIGN.situations.some(
    (s) => s.when?.rumour === r && s.places?.some((k) => k !== 'town'),
  ),
);

/** A played campaign on the current rules where the company has just heard a rumour (as a scene's effect). */
const heard = (rumour: string, decisions = 2) => {
  const { campaign, state } = playedCampaign(decisions);
  const copy = structuredClone(state);
  applyEffects(copy, campaign, [{ rumour }]);
  return { campaign, state: copy };
};

describe('rumours that lead somewhere (rules 26)', () => {
  it('gives a rumour a place of the kind its scene is found in, and lists it as a side lead', () => {
    for (const rumour of placed) {
      const { campaign, state } = heard(rumour);
      const place = state.rumourPlaces?.[rumour];
      expect(place, rumour).toBeTruthy();
      const kinds = CAMPAIGN.situations
        .filter((s) => s.when?.rumour === rumour)
        .flatMap((s) => s.places ?? []);
      expect(kinds).toContain(place!.kind);
      for (const locale of ['en', 'fr'] as const) {
        const side = questOf(campaign, state, locale).sideQuests.filter(
          (q) => q.kind === 'rumour',
        );
        expect(side).toHaveLength(1);
        expect(side[0].text).not.toMatch(/[{}\d]/);
      }
    }
  });

  it('shows the rumour’s place among the roads, marked, until the company goes there', () => {
    for (const rumour of placed) {
      const { campaign, state } = heard(rumour);
      const roads = crossroadsFor(state, campaign);
      const marked = roads.options.filter((o) => o.rumour === rumour);
      expect(marked, rumour).toHaveLength(1);
      expect(
        samePlace(marked[0].destination!.place, state.rumourPlaces![rumour]),
      ).toBe(true);
      // Still distinct kinds of road.
      const kinds = roads.options.flatMap((o) =>
        o.destination ? [o.destination.place.kind] : [],
      );
      expect(new Set(kinds).size).toBe(kinds.length);
    }
  });

  it('plays the rumour’s scene there most of the time, else says it led nowhere', () => {
    let played = 0;
    let cold = 0;
    for (let i = 0; i < placed.length * 4; i++) {
      const rumour = placed[i % placed.length];
      const { campaign, state } = heard(
        rumour,
        2 + Math.floor(i / placed.length),
      );
      const roads = crossroadsFor(state, campaign);
      const road = roads.options.find((o) => o.rumour === rumour)!;
      const at: CampaignState = { ...structuredClone(state), pending: roads };
      const next = choose(campaign, at, road.index).state;
      if (
        next.situation &&
        CAMPAIGN.situations.find((s) => s.id === next.situation!.id)?.when
          ?.rumour === rumour
      ) {
        played++;
        expect(next.rumours).not.toContain(rumour);
      } else {
        const told = next.history.find((e) => e.announce === 'rumour-cold');
        if (told) {
          cold++;
          for (const locale of ['en', 'fr'] as const)
            expect(
              String(renderEntry(told, next, campaign, locale)),
            ).toBeTruthy();
          expect(next.rumours).not.toContain(rumour);
        }
      }
      expect(next.rumourPlaces?.[rumour]).toBeUndefined();
    }
    expect(played).toBeGreaterThan(cold);
    expect(played + cold).toBe(placed.length * 4);
  });

  it('keeps older arcs free of it: no place, no marked road', () => {
    const { campaign, state } = playedCampaign(2, 25);
    const copy = structuredClone(state);
    applyEffects(copy, campaign, [{ rumour: placed[0] }]);
    expect(copy.rumourPlaces).toBeUndefined();
    expect(crossroadsFor(copy, campaign).options.some((o) => o.rumour)).toBe(
      false,
    );
  });
});

/** Plays random choices, always listening at the tavern and taking the road a rumour points to. */
const listener = (i: number) => {
  const random = createRandom(`rumour:${i}`);
  const company = withSeededRandom(`rumour:company:${i}`, () =>
    Array.from({ length: 4 }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `rumour:seed:${i}`);
  let state = startState(campaign);
  for (let guard = 0; guard < 2500 && !state.ending && state.pending; guard++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc >= 2) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    const pick =
      open.find((o) => o.service === 'rumour') ??
      open.find((o) => o.rumour) ??
      (random.next() < 0.5 ? open.find((o) => o.id === 'tavern') : undefined) ??
      (open.find((o) => o.service === 'leave' || o.service === 'back') &&
      random.next() < 0.4
        ? open.find((o) => o.service === 'leave' || o.service === 'back')!
        : random.pick(open));
    ({ campaign, state } = choose(campaign, state, pick.index));
  }
  return { campaign, state };
};

describe('rumours over whole campaigns (rules 26)', () => {
  it('leads a listener to most rumours’ scenes, and gives leads on the adversary', () => {
    let side = 0;
    let reached = 0;
    let leads = 0;
    // Rumours heard late in an arc can never be followed: enough campaigns to measure the share, not the luck of a few
    // seeds (measured on rules 31: 45% over 80 campaigns, 52% over 160, 61% over 300).
    for (let i = 0; i < 160; i++) {
      const { state } = listener(i);
      for (const e of state.history) {
        if (e.kind !== 'service' || !e.rumour) continue;
        if (e.rumour.startsWith('adversary:')) {
          leads++;
          continue;
        }
        side++;
        const scenes = CAMPAIGN.situations
          .filter((s) => s.when?.rumour === e.rumour)
          .map((s) => s.id);
        if (
          state.history.some(
            (h) => h.index > e.index && scenes.includes(h.situationId ?? ''),
          )
        )
          reached++;
      }
    }
    process.stdout.write(
      `rumours: side ${side}, reached ${reached}, adversary leads ${leads}\n`,
    );
    expect(leads).toBeGreaterThan(0);
    // Talk of the adversary is told in words, with its name and no number.
    const { campaign, state } = listener(0);
    const lead = Array.from({ length: 40 }, (_, i) => listener(i)).flatMap(
      ({ campaign: c, state: s }) =>
        s.history
          .filter((e) => e.rumour?.startsWith('adversary:'))
          .map((e) => ({ c, s, e })),
    )[0];
    expect(lead).toBeTruthy();
    expect(campaign && state).toBeTruthy();
    for (const locale of ['en', 'fr'] as const) {
      const text = String(renderEntry(lead.e, lead.s, lead.c, locale));
      expect(text).not.toMatch(/[{}\d]/);
      expect(text.length).toBeGreaterThan(40);
    }
    expect(lead.e.effects.some((x) => x.kind === 'hint')).toBe(true);
    expect(reached).toBeGreaterThan(side * 0.4);
  }, 120_000);
});

describe('content fixes kept off newer arcs (rules 26)', () => {
  it('takes the audience’s banquet once in new arcs, twice in older ones as it was', () => {
    const gold = (rules?: number) => {
      const { campaign, state } = playedCampaign(0, rules);
      const copy = structuredClone(state);
      const before = copy.gold;
      applyEffects(copy, campaign, [{ gold: -10, until: 26 }]);
      return before - copy.gold;
    };
    expect(gold()).toBe(0);
    expect(gold(25)).toBeGreaterThan(0);
  });
});
