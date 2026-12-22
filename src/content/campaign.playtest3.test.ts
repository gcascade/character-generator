import { describe, expect, it } from 'vitest';
import {
  finishedCampaign,
  playedCampaign,
  townPlayed,
} from '../../test/stubs/Campaign.stubs';
import type { AppliedEffect, Campaign, CampaignState } from '../types/campaign';
import { choose, isClimax, situationById, startCampaign } from './campaign';
import { lieutenantFace } from './campaignArt';
import { beatsAt } from './campaignBeats';
import { effectText, shownEffects } from './campaignEffects';
import { epilogueChapters, epilogueOf } from './campaignEpilogue';
import { factsTold } from './campaignFacts';
import { PLOT_RULES, hasFreshScenes } from './campaignPlot';
import { startState } from './campaignStart';
import { exitOf, leavingLine, renderEntry } from './campaignText';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';
import { translate, type MessageKey } from '../i18n';

const start = (seed: string, rules = PLOT_RULES) => {
  const company = withSeededRandom(`co:${seed}`, () =>
    Array.from({ length: 4 }, () => generateRandomCharacter()),
  );
  const campaign = startCampaign(company, seed);
  campaign.arcs[0].rules = rules;
  return campaign;
};

/** A campaign played at random for `arcs` arcs. */
const play = (seed: string, arcs: number, rules = PLOT_RULES) => {
  let campaign: Campaign = start(seed, rules);
  let state: CampaignState = startState(campaign);
  const random = createRandom(`play:${seed}`);
  for (let n = 0; n < 700 && state.pending && !state.ending; n++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= arcs) break;
      ({ campaign, state } = choose(campaign, state, 0));
      campaign.arcs[state.arc].rules = rules;
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    ({ campaign, state } = choose(campaign, state, random.pick(open).index));
  }
  return { campaign, state };
};

const PLAYED = Array.from({ length: 24 }, (_, i) => play(`third-${i}`, 3));

describe('the third playtest (rules 36)', () => {
  it('never faces an adversary who waits in a town on a mountain or in a forest', () => {
    let inTown = 0;
    for (const { state } of PLAYED) {
      state.history.forEach((entry, i) => {
        if (entry.announce !== 'lair-town') return;
        const fight = state.history
          .slice(i)
          .find((e) => e.kind === 'situation');
        const scene = situationById(fight?.situationId ?? '');
        if (!scene || !isClimax(scene)) return;
        inTown += 1;
        expect(scene.wild, scene.id).toBeUndefined();
      });
    }
    expect(inTown).toBeGreaterThan(3);
    expect(CAMPAIGN.situations.filter((s) => s.wild)).toHaveLength(3);
    // Older arcs keep the confrontation they had.
    expect(hasFreshScenes(start('old', 35), 0)).toBe(false);
  });

  it('seldom tells an ordinary scene again two arcs running', () => {
    const again = (played: typeof PLAYED) => {
      let n = 0;
      for (const { state } of played) {
        const arcs = new Map<string, number>();
        let arc = 0;
        for (const e of state.history) {
          if (e.kind === 'arcEnd') arc += 1;
          const scene =
            e.kind === 'situation' && situationById(e.situationId ?? '');
          if (!scene || scene.when || scene.kind === 'town') continue;
          const before = arcs.get(scene.id);
          if (before !== undefined && before !== arc) n += 1;
          arcs.set(scene.id, arc);
        }
      }
      return n;
    };
    const older = Array.from({ length: 24 }, (_, i) =>
      play(`third-${i}`, 3, 35),
    );
    expect(again(PLAYED)).toBeLessThan(again(older));
  });
});

describe('the epilogue tells the dead as dead', () => {
  const { campaign, state } = finishedCampaign();
  const id = state.order[0];
  const name = campaign.company[0].character.firstName;
  const withStatus = (status: 'dead' | 'captured' | 'free') => ({
    ...state,
    members: {
      ...state.members,
      [id]: { ...state.members[id], status },
    },
    marks: {
      ...state.marks,
      injuries: { [id]: [{ id: 'scar' as const, arc: 0 }] },
    },
    threads: {
      ...state.threads,
      [id]: { ...state.threads![id], state: 'open' as const },
    },
  });
  const said = (status: 'dead' | 'captured' | 'free') =>
    epilogueOf(campaign, withStatus(status) as CampaignState, 'en').find(
      (e) => e.member === id,
    )!.parts;
  const scars = CAMPAIGN_TEXTS.en.injuries.scar.epilogue.map((l) =>
    l.replaceAll('{name}', name),
  );

  it('keeps old scars for those who grow old', () => {
    expect(said('free').some((l) => scars.includes(l))).toBe(true);
    for (const status of ['dead', 'captured'] as const)
      expect(said(status).some((l) => scars.includes(l))).toBe(false);
  });

  it('tells a quest cut short in its own words', () => {
    const kind = state.threads![id].kind;
    const cut = CAMPAIGN_TEXTS.en.threads!.epilogue[kind].cut.map((l) =>
      l.replaceAll('{name}', name),
    );
    expect(said('dead').some((l) => cut.includes(l))).toBe(true);
    expect(said('free').some((l) => cut.includes(l))).toBe(false);
  });

  it("always tells what became of the last arc's adversary", () => {
    for (const played of PLAYED) {
      const over = { ...played.state, ending: 'retired' as const };
      const villain = CAMPAIGN.villains.find(
        (v) => v.id === played.campaign.arcs[over.arc].villainId,
      )!;
      if (villain.hand) continue;
      const adversaries = factsTold(played.campaign, over).find(
        (c) => c.chapter === 'adversaries',
      )!;
      expect(adversaries.facts.map((f) => f.subject)).toContain(villain.id);
      expect(
        epilogueChapters(played.campaign, over, 'fr').length,
      ).toBeGreaterThan(0);
    }
  });
});

describe('what a choice changed, told once', () => {
  const t = (key: MessageKey, values?: Record<string, string | number>) =>
    translate('fr', key, values);
  const campaign = start('effects');

  it('adds up gold, rations and reputation of the same sign, and an ailment caught twice', () => {
    const effects: AppliedEffect[] = [
      { kind: 'gold', value: -20 },
      { kind: 'ailment', ailment: 'sick', member: 'm1' },
      { kind: 'gold', value: -10 },
      { kind: 'gold', value: 5 },
      { kind: 'ailment', ailment: 'sick', member: 'm1' },
      { kind: 'ailment', ailment: 'sick', member: 'm2' },
      { kind: 'reputation', value: -1 },
      { kind: 'reputation', value: -1 },
    ];
    expect(shownEffects(effects)).toEqual([
      { kind: 'gold', value: -30 },
      { kind: 'ailment', ailment: 'sick', member: 'm1' },
      { kind: 'gold', value: 5 },
      { kind: 'ailment', ailment: 'sick', member: 'm2' },
      { kind: 'reputation', value: -2 },
    ]);
  });

  it('agrees with one', () => {
    const label = (value: number) =>
      effectText({ kind: 'supplies', value }, campaign, t, 'fr').label;
    expect(label(-1)).toBe('-1 ration');
    expect(label(-2)).toBe('-2 rations');
  });
});

describe('scenes end where they were', () => {
  const { street, town } = CAMPAIGN_TEXTS.en.leavings;

  it('only closes a door behind a company that had gone through one', () => {
    const doors = new Set(town);
    const streets = new Set(street);
    let outside = 0;
    for (const { campaign, state } of PLAYED) {
      state.history.forEach((entry, i) => {
        if (!entry.inTown || entry.kind !== 'situation') return;
        const line = leavingLine(campaign, state, i, 'en');
        if (!line) return;
        const before = state.history
          .slice(0, i)
          .findLast(
            (e) =>
              e.kind !== 'announcement' && e.situationId !== entry.situationId,
          );
        if (doors.has(line)) expect(before?.building).toBeTruthy();
        if (streets.has(line)) {
          outside += 1;
          expect(before?.building).toBeFalsy();
        }
      });
    }
    expect(outside).toBeGreaterThan(0);
  });

  it('never tells an outcome again as its exit', () => {
    for (const { campaign, state } of PLAYED)
      state.history.forEach((entry, i) => {
        if (entry.kind !== 'situation') return;
        const exit = exitOf(state, campaign, i, 'en');
        if (exit)
          expect(renderEntry(entry, state, campaign, 'en')).not.toBe(exit);
      });
  });

  it('sends a member on an errand without leaving the town', () => {
    const { campaign, state } = townPlayed();
    const entry = {
      ...state.history.at(-1)!,
      kind: 'town' as const,
      building: undefined,
      option: 'errand',
      service: 'errand' as const,
      member: 'm1',
      place: { kind: 'town' as const, name: 0 },
    };
    const view = renderEntry(entry, state, campaign, 'en');
    const name = campaign.company[0].character.firstName;
    expect(
      CAMPAIGN_TEXTS.en.towns.errand.map((l) => l.replaceAll('{member}', name)),
    ).toContain(view);
  });
});

describe('people do not repeat themselves', () => {
  it('has a member go through their habits before coming back to one', () => {
    for (const { campaign, state } of PLAYED.slice(0, 8)) {
      const said: Record<string, number> = {};
      state.history.forEach((_, i) => {
        const { reaction } = beatsAt(campaign, state, i, 'en');
        if (reaction) said[reaction] = (said[reaction] ?? 0) + 1;
      });
      expect(Math.max(0, ...Object.values(said))).toBeLessThanOrEqual(4);
    }
    // The same words whether the scene is told now or later.
    const { campaign, state } = playedCampaign(12);
    const early = { ...state, history: state.history.slice(0, 6) };
    for (let i = 0; i < 6; i++)
      expect(beatsAt(campaign, early, i, 'fr')).toEqual(
        beatsAt(campaign, state, i, 'fr'),
      );
  });

  it('gives an adversary two lieutenants with different faces', () => {
    for (const { lieutenants = [] } of CAMPAIGN.villains)
      expect(new Set(lieutenants.map(lieutenantFace)).size).toBe(
        lieutenants.length,
      );
  });
});
