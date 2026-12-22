/**
 * Spec 026 stage 2: campaigns played after others are finished. Measures that most of them meet a trace of an earlier
 * one while such scenes stay rare (SC-005), and that nothing is met when nothing was finished.
 */
import { writeFileSync } from 'node:fs';
import type { Campaign, CampaignState } from '../types/campaign';
import {
  choose,
  retire,
  situationById,
  startCampaign,
  startState,
} from './campaign';
import { traceOf, tracesOf, type Finished } from './campaignLegacy';
import { renderDecision, renderEntry, renderEntryScene } from './campaignText';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const EARLIER = 24;
const LATER = 90;
const ARCS = 3;

const play = (seed: string, arcs: number, finished: Finished[] = []) => {
  const random = createRandom(`legacy:${seed}`);
  const company = withSeededRandom(`legacy:company:${seed}`, () =>
    Array.from({ length: 3 + random.int(3) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = {
    ...startCampaign(company, seed, undefined, undefined, [], [], {}, finished),
    id: seed,
  };
  let state: CampaignState = startState(campaign);
  const unfilled: string[] = [];
  for (let n = 0; n < 1500 && !state.ending && state.pending; n++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= arcs) break;
      ({ campaign, state } = choose(
        campaign,
        state,
        0,
        [],
        [],
        {},
        () => finished,
      ));
      continue;
    }
    if (state.situation?.trace)
      for (const locale of ['en', 'fr'] as const) {
        const told = JSON.stringify(renderDecision(state, campaign, locale));
        if (/\{\w+\}/.test(told)) unfilled.push(told);
      }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.4 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return { campaign, state, unfilled };
};

const finish = ({ campaign, state }: ReturnType<typeof play>) => {
  while (!state.ending)
    ({ campaign, state } =
      state.pending?.kind === 'closing' || state.closing
        ? choose(campaign, state, 0)
        : retire(campaign, state));
  return { campaign, state };
};

describe('traces of finished campaigns (spec 026 stage 2)', () => {
  const finished = Array.from({ length: EARLIER }, (_, i) => {
    const { campaign, state } = finish(play(`earlier-${i}`, 1 + (i % 3)));
    return { id: campaign.id, traces: tracesOf(campaign, state) };
  });
  // Each later campaign follows one to three finished ones.
  const later = Array.from({ length: LATER }, (_, i) =>
    play(
      `later-${i}`,
      ARCS,
      Array.from(
        { length: 1 + (i % 3) },
        (_, k) => finished[(i + k * 7) % EARLIER],
      ),
    ),
  );
  const long = later.filter((p) => p.state.arc + 1 >= ARCS);
  const scenesOf = (state: CampaignState) => {
    const scenes: { id: string; trace?: string }[] = [];
    for (const e of state.history)
      if (e.kind === 'situation' && scenes.at(-1)?.id !== e.situationId)
        scenes.push({ id: e.situationId!, trace: e.trace });
    return scenes;
  };

  it('is met in most campaigns of several arcs, and stays rare (SC-005)', () => {
    const met = long.filter((p) => p.state.history.some((e) => e.trace));
    const scenes = long.flatMap((p) => scenesOf(p.state));
    const traces = scenes.filter((s) => s.trace);
    const kinds: Record<string, number> = {};
    for (const p of later)
      for (const id of new Set(p.state.history.map((e) => e.trace)))
        if (id) {
          const { kind } = traceOf(p.campaign, id)!;
          kinds[kind] = (kinds[kind] ?? 0) + 1;
        }
    if (process.env.MEASURE)
      writeFileSync(
        process.env.MEASURE,
        JSON.stringify([
          long.length,
          met.length,
          scenes.length,
          traces.length,
          kinds,
        ]),
      );
    expect(long.length).toBeGreaterThan(40);
    expect(met.length / long.length).toBeGreaterThan(0.6);
    // Never a certainty either.
    expect(met.length).toBeLessThan(long.length);
    expect(traces.length / scenes.length).toBeLessThan(0.1);
    for (const kind of ['tale', 'veteran', 'grave', 'town', 'foe'])
      expect(kinds[kind], kind).toBeGreaterThan(0);
  });

  it('leaves no hole in its texts, in both languages', () => {
    for (const { campaign, state, unfilled } of later) {
      expect(unfilled).toEqual([]);
      for (const e of state.history.filter((x) => x.trace))
        for (const locale of ['en', 'fr'] as const) {
          const told = `${renderEntryScene(e, state, campaign, locale)} ${renderEntry(e, state, campaign, locale)}`;
          expect(told.length, e.situationId).toBeGreaterThan(20);
          expect(told, e.situationId).not.toMatch(/\{\w+/);
        }
    }
  });

  it('meets each trace once, and never one of a person who is here', () => {
    for (const { campaign, state } of later) {
      const told = scenesOf(state).flatMap((s) => s.trace ?? []);
      expect(new Set(told).size).toBe(told.length);
      for (const id of told) {
        const { member } = traceOf(campaign, id)!;
        if (!member) continue;
        for (const m of campaign.company)
          expect(
            m.character.firstName === member.firstName &&
              m.character.lastName === member.lastName,
          ).toBe(false);
      }
    }
  });

  it('meets nothing when no campaign was finished', () => {
    for (let i = 0; i < 12; i++) {
      const { campaign, state } = play(`alone-${i}`, 2);
      expect(campaign.arcs.some((a) => a.legacy)).toBe(false);
      expect(
        state.history.some(
          (e) => e.trace || situationById(e.situationId ?? '')?.when?.trace,
        ),
      ).toBe(false);
    }
  });
});
