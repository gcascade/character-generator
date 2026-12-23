import { describe, expect, it } from 'vitest';
import {
  finishedCampaign,
  surrenderCampaign,
  tollCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { AppliedEffect, Campaign, CampaignState } from '../types/campaign';
import { bondOf, choose, situationById, startCampaign } from './campaign';
import { beatsAt } from './campaignBeats';
import { chronicleOf, chronicleText } from './campaignChronicle';
import { shownEffects } from './campaignEffects';
import { epilogueOf } from './campaignEpilogue';
import { PLOT_RULES } from './campaignPlot';
import { castFor, startState } from './campaignStart';
import { askedLine, fateLine } from './campaignText';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const LOCALES = ['en', 'fr'] as const;

/** A campaign of one arc, played at random or, half the time, by the likeliest option. */
const play = (seed: string, arcs = 1) => {
  const company = withSeededRandom(`co:${seed}`, () =>
    Array.from({ length: 4 }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, seed);
  let state: CampaignState = startState(campaign);
  const random = createRandom(`play:${seed}`);
  for (let n = 0; n < 700 && state.pending && !state.ending; n++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= arcs) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    const best = open.toSorted((a, b) => (b.chance ?? 50) - (a.chance ?? 50));
    const taken = random.next() < 0.5 ? best[0] : random.pick(open);
    ({ campaign, state } = choose(campaign, state, taken.index));
  }
  return { campaign, state };
};

const PLAYED = Array.from({ length: 90 }, (_, i) => play(`fourth-${i}`));

describe('the fourth playtest, endings (rules 40)', () => {
  it('runs on the rules it needs', () => {
    expect(PLOT_RULES).toBeGreaterThanOrEqual(40);
  });

  it('takes whoever ran and was caught', () => {
    let caught = 0;
    for (const { state } of PLAYED) {
      const last = state.history.findLast((e) => e.duel);
      const node = situationById(last?.situationId ?? '')?.nodes[
        last?.node ?? ''
      ];
      if (!last?.duel?.chase || !node?.chase) continue;
      if (!last.outcome.endsWith('success')) continue;
      caught += 1;
      expect(state.arcEnds[0]?.fate).toBe('taken');
    }
    expect(caught).toBeGreaterThan(0);
  });

  it('seldom ends a confrontation in a blow or two', () => {
    const fights = PLAYED.map(
      ({ state }) => state.history.filter((e) => e.duel).length,
    ).filter((n) => n > 0);
    expect(fights.length).toBeGreaterThan(60);
    const short = fights.filter((n) => n <= 2).length;
    // Measured over 400 campaigns: 18% before, 5% now, with as many victories.
    expect(short / fights.length).toBeLessThan(0.14);
  });

  it('never praises the haste of a company that took its time', () => {
    let praised = 0;
    for (const { state } of PLAYED) {
      const at = state.history.findIndex((e) => e.announce === 'swift');
      if (at < 0) continue;
      praised += 1;
      const before = state.history.slice(0, at);
      expect(before.some((e) => e.option === 'prepare')).toBe(false);
      expect(before.some((e) => e.announce === 'scheme-complete')).toBe(false);
    }
    expect(praised).toBeGreaterThan(0);
  });

  it('gives the people of an arc faces and first names of their own', () => {
    const alike = (rules: number) =>
      Array.from({ length: 200 }, (_, i) =>
        castFor(`faces-${i}`, 0, [], {}, rules),
      ).filter(
        (cast) =>
          new Set(cast.map((c) => c.npc.content.look)).size < cast.length ||
          new Set(cast.map((c) => c.npc.firstName)).size < cast.length,
      ).length;
    expect(alike(39)).toBeGreaterThan(0);
    expect(alike(40)).toBe(0);
  });
});

describe('the fourth playtest, words', () => {
  it('names a lieutenant alike in the clue about them and on the road', () => {
    for (const locale of LOCALES) {
      const { clues, lieutenants } = CAMPAIGN_TEXTS[locale];
      for (const [id, clue] of Object.entries(clues!)) {
        if (!id.endsWith('-lieutenant')) continue;
        const villain = id.slice('clue-'.length, -'-lieutenant'.length);
        const names = [1, 2].map((n) =>
          lieutenants![`lt-${villain}-${n}`]?.name.toLowerCase(),
        );
        expect(
          names.some((n) => n && clue.found.toLowerCase().includes(n)),
          `${locale} ${id}`,
        ).toBe(true);
      }
    }
  });

  it('tells what became of a hostage once the arc is over, unless freed on the way', () => {
    let told = 0;
    for (const { campaign, state } of PLAYED) {
      const taken = state.history.find((e) => e.move === 'hostage');
      const ending = state.endings[0];
      if (!taken || !ending) continue;
      const won = ending === 'victory' || ending === 'bittersweet';
      const freed = state.history.some(
        (e) =>
          situationById(e.situationId ?? '')?.when?.move === 'hostage' &&
          (e.outcome === 'success' || e.outcome === 'critical-success'),
      );
      const name = campaign.arcs[0].cast!.find((c) => c.id === taken.cast)!.npc
        .firstName;
      for (const locale of LOCALES) {
        const line = fateLine(state, campaign, 0, locale);
        const own = CAMPAIGN_TEXTS[locale].hostage[won ? 'freed' : 'lost'].map(
          (x) => x.replaceAll('{npc}', name),
        );
        expect(own.some((x) => line.includes(x))).toBe(!freed);
      }
      if (!freed) told += 1;
    }
    expect(told).toBeGreaterThan(0);
  });

  it('adds the gold found to the rest of the gold', () => {
    const effects: AppliedEffect[] = [
      { kind: 'loot', size: 'small', gold: 8 },
      { kind: 'gold', value: 18 },
    ];
    expect(shownEffects(effects)).toEqual([{ kind: 'gold', value: 26 }]);
    const sold: AppliedEffect = {
      kind: 'loot',
      size: 'small',
      item: 'item-dagger',
      sold: true,
      gold: 5,
    };
    expect(shownEffects([sold, effects[1]])).toEqual([sold, effects[1]]);
  });

  it('shares out the lines of a class between its members', () => {
    const base = finishedCampaign(30);
    const company = base.campaign.company.map((m) => ({
      ...m,
      character: { ...m.character, characterClass: 'Bard' as const },
    }));
    const campaign = { ...base.campaign, company };
    const lines = CAMPAIGN_TEXTS.en.beats!.class.Bard!;
    const by = new Map<string, Set<string>>();
    base.state.history.forEach((_, at) => {
      const { reaction } = beatsAt(campaign, base.state, at, 'en');
      for (const { id, character } of company) {
        const line = lines.find(
          (l) => l.replaceAll('{name}', character.firstName) === reaction,
        );
        if (line) by.set(line, (by.get(line) ?? new Set()).add(id));
      }
    });
    expect(by.size).toBeGreaterThan(0);
    for (const members of by.values()) expect(members.size).toBe(1);
  });

  it('tells what was asked before an answer in the chronicle', () => {
    for (const stub of [tollCampaign, surrenderCampaign]) {
      const before = stub();
      const open = before.state.pending!.options.find((o) => o.available)!;
      const { campaign, state } = choose(
        before.campaign,
        before.state,
        open.index,
      );
      const entry = state.history.find(
        (e) => e.kind === 'toll' || e.kind === 'surrender',
      )!;
      for (const locale of LOCALES) {
        const asked = askedLine(entry, campaign, locale, state.arc);
        expect(asked).not.toBe('');
        expect(
          chronicleText(chronicleOf(campaign, state, locale, 'classic')),
        ).toContain(asked);
      }
    }
  });

  it('never calls close the two who parted coldly on the last evening', () => {
    const { campaign, state } = finishedCampaign();
    const [a, b] = state.order;
    const bonds = { ...state.bonds };
    for (const key of Object.keys(bonds)) bonds[key] = 0;
    const cold: CampaignState = {
      ...state,
      bonds: { ...bonds, [[a, b].sort().join('|')]: 3 },
      closing: { ...state.closing!, tone: 'cold', pair: [a, b] },
    };
    expect(bondOf(cold, a, b)).toBe(3);
    const warm: CampaignState = {
      ...cold,
      closing: { ...cold.closing!, tone: 'warm' },
    };
    const said = (s: CampaignState) =>
      epilogueOf(campaign, s, 'en')
        .map((e) => e.parts.length)
        .reduce((x, y) => x + y, 0);
    expect(said(cold)).toBe(said(warm) - 1);
  });

  it('has a shared line for anyone, whatever they fight with', () => {
    const { narrator } = CAMPAIGN_TEXTS.en;
    for (const voice of ['classic', 'epic', 'sarcastic'] as const) {
      const lines = narrator[voice]!['announce-duel-surrender']!;
      for (const line of lines) expect(line).not.toMatch(/blade|sword/i);
    }
    expect(CAMPAIGN.tuning.duel.lasting!.start).toBeLessThan(1);
  });
});
