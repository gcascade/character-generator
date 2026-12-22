import { describe, expect, it } from 'vitest';
import { choose, situationById, startCampaign, startState } from './campaign';
import { shownEffects } from './campaignEffects';
import { PLOT_RULES } from './campaignPlot';
import { sceneSky } from './campaignSky';
import {
  exitOf,
  leavingLine,
  renderEntryScene,
  settingOf,
  skyCounted,
} from './campaignText';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';
import type { AppliedEffect, Campaign, CampaignState } from '../types/campaign';

/** Second playtest (rules 33): duels, skies and repetitions, over whole campaigns played at random. */
const play = (i: number, arcs: number) => {
  const random = createRandom(`playtest2:${i}`);
  const company = withSeededRandom(`playtest2:c:${i}`, () =>
    Array.from({ length: 4 }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `playtest2:s:${i}`);
  let state: CampaignState = startState(campaign);
  for (let g = 0; g < 500 && !state.ending && state.pending; g++) {
    if (state.pending.kind === 'arcEnd' && state.arc >= arcs - 1) break;
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find((o) => o.id === 'leave' || o.id === 'back');
    const pick = leave && random.next() < 0.7 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, pick.index));
  }
  return { campaign, state };
};
const runs = Array.from({ length: 40 }, (_, i) => play(i, 2));
const failed = (outcome: string) =>
  outcome === 'failure' || outcome === 'critical-failure';

describe('second playtest (rules 33)', () => {
  it('stamps the rules on new arcs', () => {
    expect(PLOT_RULES).toBeGreaterThanOrEqual(33);
  });

  it('never returns to the approach of a climax, nor ends a duel on its first blow or on a missed one', () => {
    let duels = 0;
    let grounds = 0;
    for (const { state } of runs) {
      const fights = new Map<string, typeof state.history>();
      let arc = 0;
      for (const entry of state.history) {
        if (entry.kind === 'arcEnd') arc += 1;
        if (!entry.duel || !entry.situationId) continue;
        const key = `${arc}:${entry.situationId}`;
        fights.set(key, [...(fights.get(key) ?? []), entry]);
      }
      for (const exchanges of fights.values()) {
        duels += 1;
        const situation = situationById(exchanges[0].situationId!)!;
        const nodes = exchanges.map((e) => e.node!);
        const reached = nodes.findIndex((n) => n !== situation.start);
        if (situation.kind === 'climax' && reached >= 0)
          expect(nodes.slice(reached), situation.id).not.toContain(
            situation.start,
          );
        grounds += nodes.filter((n) => situation.nodes[n].ground).length;
      }
      state.history.forEach((entry, i) => {
        const next = state.history[i + 1];
        if (
          entry.duel &&
          failed(entry.outcome) &&
          next?.kind === 'announcement'
        )
          expect(next.announce).not.toMatch(/duel-surrender/);
      });
    }
    expect(duels).toBeGreaterThan(20);
    expect(grounds).toBeGreaterThan(10);
  });

  it('draws no sky for a talk by the fire, and one that agrees with the scene elsewhere', () => {
    let camps = 0;
    let agreed = 0;
    for (const { state } of runs) {
      for (const entry of state.history) {
        const situation = situationById(entry.situationId ?? '');
        if (situation?.camp) {
          camps += 1;
          expect(entry.sky, situation.id).toBeUndefined();
        }
        if (situation?.sky?.times && entry.sky) {
          agreed += 1;
          expect(situation.sky.times, situation.id).toContain(entry.sky.time);
        }
      }
    }
    expect(camps).toBeGreaterThan(5);
    expect(agreed).toBeGreaterThan(10);
  });

  it('keeps to the weathers of the season when a scene asks for one it does not have', () => {
    const { campaign } = runs[0];
    for (let i = 0; i < 40; i++) {
      const fits = { weathers: ['snow' as const] };
      expect(sceneSky(campaign, 0, `${i}`, 'winter', fits).weather).toBe(
        'snow',
      );
      expect(sceneSky(campaign, 0, `${i}`, 'summer', fits).weather).not.toBe(
        'snow',
      );
    }
  });

  it('tells a place, a setting and a farewell once', () => {
    for (const { campaign, state } of runs.slice(0, 15)) {
      const told = new Set<string>();
      let arc = 0;
      let last: string | undefined;
      state.history.forEach((entry, i) => {
        if (entry.kind === 'arcEnd') arc += 1;
        if (entry.duel) {
          const key = `${arc}:${entry.situationId}:${entry.node}`;
          expect(
            renderEntryScene(entry, state, campaign, 'fr', arc) !== '',
            key,
          ).toBe(!told.has(key));
          told.add(key);
        }
        const setting = settingOf(campaign, state, i, 'fr');
        if (setting) {
          expect(setting).not.toBe(last);
          last = setting;
        }
        const situation = situationById(entry.situationId ?? '');
        if (situation?.when?.thread || situation?.camp)
          expect(leavingLine(campaign, state, i, 'fr')).toBeUndefined();
      });
    }
  });

  it('adds up a member’s fatigue in one line', () => {
    const effects: AppliedEffect[] = [
      { kind: 'fatigue', member: 'm1', value: 1 },
      { kind: 'fatigue', member: 'm2', value: 1 },
      { kind: 'fatigue', member: 'm1', value: 1 },
    ];
    expect(shownEffects(effects)).toEqual([
      { kind: 'fatigue', member: 'm1', value: 2 },
      { kind: 'fatigue', member: 'm2', value: 1 },
    ]);
  });

  it('tells the sky only when it went the way of the outcome', () => {
    let told = 0;
    for (const { state } of runs) {
      for (const entry of state.history) {
        for (const m of skyCounted(entry)) {
          told += 1;
          expect(m.value > 0).toBe(!failed(entry.outcome));
        }
      }
    }
    expect(told).toBeGreaterThan(10);
  });

  it('never says twice that the company moves on', () => {
    for (const { campaign, state } of runs.slice(0, 15)) {
      state.history.forEach((_, i) => {
        const exit = exitOf(state, campaign, i, 'en');
        if (!exit || !leavingLine(campaign, state, i, 'en')) return;
        expect(exit).not.toBe('The company goes its own way.');
        expect(exit).not.toBe('The company takes to the road again.');
      });
    }
  });
});
