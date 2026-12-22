/**
 * Varied quests and camp talks (spec 025, rules 32): campaigns played with random choices, once on rules 31 and once
 * on the current rules. Measures shared quest scenes (SC-001), repeated camp talks (SC-002), the counts and endings
 * (SC-003), first arcs going cold before any clue (SC-004) and traitors unmasked by people never met (SC-005).
 */
import { describe, expect, it } from 'vitest';
import type { Campaign, CampaignState } from '../types/campaign';
import { choose, startCampaign, startState } from './campaign';
import { PLOT_RULES } from './campaignPlot';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const ARCS = 4;
// Endings are compared within a twentieth: fewer campaigns than this, and chance alone moves them that much.
const CAMPAIGNS = 400;

const pinned = (campaign: Campaign, rules: number): Campaign => ({
  ...campaign,
  arcs: campaign.arcs.map((a) => ({ ...a, rules })),
});

const play = (i: number, rules: number) => {
  const random = createRandom(`variety:${i}`);
  const company = withSeededRandom(`variety:company:${i}`, () =>
    Array.from({ length: 2 + random.int(5) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = pinned(
    startCampaign(company, `variety:seed:${i}`),
    rules,
  );
  let state: CampaignState = startState(campaign);
  state.rules = rules;
  for (let guard = 0; guard < 1500 && !state.ending && state.pending; guard++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= ARCS) break;
      ({ campaign, state } = choose(campaign, state, 0));
      campaign = pinned(campaign, rules);
      state.rules = rules;
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.4 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return { campaign, state };
};

const isCamp = (id?: string) => !!id && id.startsWith('camp-');

const measure = (rules: number) => {
  const tally = {
    campaigns: 0,
    sharedQuest: 0,
    repeatedTalk: 0,
    quests: 0,
    talks: 0,
    victories: 0,
    arcs: 0,
    firstCold: 0,
    laterCold: 0,
    laterArcs: 0,
    traitors: 0,
    unmet: 0,
  };
  for (let i = 0; i < CAMPAIGNS; i++) {
    const { state } = play(i, rules);
    tally.campaigns++;
    const { history } = state;
    // Quest scenes lived by different members.
    const livedBy = new Map<string, Set<string>>();
    for (const e of history) {
      if (e.kind !== 'situation' || !e.quest || !e.situationId) continue;
      const set = livedBy.get(e.situationId) ?? new Set<string>();
      set.add(e.quest.member);
      livedBy.set(e.situationId, set);
    }
    if ([...livedBy.values()].some((s) => s.size > 1)) tally.sharedQuest++;
    tally.quests += history.filter(
      (e, n) =>
        e.kind === 'situation' &&
        !!e.quest &&
        history[n - 1]?.situationId !== e.situationId,
    ).length;
    // Camp talks: a talk starts where an entry of a camp scene follows another scene.
    const started = new Map<string, number>();
    history.forEach((e, n) => {
      if (!isCamp(e.situationId)) return;
      if (history[n - 1]?.situationId === e.situationId) return;
      started.set(e.situationId!, (started.get(e.situationId!) ?? 0) + 1);
    });
    if ([...started.values()].some((n) => n > 1)) tally.repeatedTalk++;
    tally.talks += [...started.values()].reduce((a, b) => a + b, 0);
    for (const end of state.arcEnds) {
      tally.arcs++;
      if (end.ending === 'victory') tally.victories++;
      const clueless = (state.cluesFound[end.arc] ?? []).length === 0;
      if (end.arc === 0) {
        if (end.ending === 'cold' && clueless) tally.firstCold++;
      } else {
        tally.laterArcs++;
        if (end.ending === 'cold') tally.laterCold++;
      }
    }
    history.forEach((e, n) => {
      if (e.kind !== 'announcement' || e.announce !== 'traitor' || !e.cast)
        return;
      tally.traitors++;
      // The scene that unmasks them names them too: look before it began.
      let start = n - 1;
      while (
        start > 0 &&
        history[start - 1].situationId === history[n - 1]?.situationId
      )
        start--;
      const met = history
        .slice(0, start)
        .some((b) => b.cast === e.cast && b.kind !== 'announcement');
      if (!met) tally.unmet++;
    });
  }
  return tally;
};

describe('varied quests and camp talks (spec 025)', () => {
  const baseline = measure(31);
  const current = measure(PLOT_RULES);
  const share = (n: number, of: number) => n / Math.max(1, of);

  it('reports the measured shares', () => {
    console.info(JSON.stringify({ baseline, current }));
    expect(current.campaigns).toBe(CAMPAIGNS);
  });

  it('rarely gives two members the same quest scene (SC-001)', () => {
    expect(share(current.sharedQuest, current.campaigns)).toBeLessThan(0.15);
    expect(current.sharedQuest).toBeLessThan(baseline.sharedQuest);
  });

  it('rarely repeats a camp talk (SC-002)', () => {
    expect(share(current.repeatedTalk, current.campaigns)).toBeLessThan(0.1);
  });

  it('keeps as many quests and talks, and the same endings (SC-003)', () => {
    expect(current.quests).toBeGreaterThanOrEqual(baseline.quests * 0.9);
    expect(current.quests).toBeLessThanOrEqual(baseline.quests * 1.1);
    expect(current.talks).toBeGreaterThanOrEqual(baseline.talks * 0.9);
    expect(current.talks).toBeLessThanOrEqual(baseline.talks * 1.1);
    expect(
      Math.abs(
        share(current.victories, current.arcs) -
          share(baseline.victories, baseline.arcs),
      ),
    ).toBeLessThanOrEqual(0.05);
  });

  it('lets fewer first arcs go cold before any clue (SC-004)', () => {
    expect(current.firstCold).toBeLessThanOrEqual(baseline.firstCold / 2);
    expect(
      Math.abs(
        share(current.laterCold, current.laterArcs) -
          share(baseline.laterCold, baseline.laterArcs),
      ),
    ).toBeLessThanOrEqual(0.05);
  });

  it('never unmasks a traitor nobody met (SC-005)', () => {
    expect(baseline.unmet).toBeGreaterThan(0);
    expect(current.traitors).toBeGreaterThan(0);
    expect(current.unmet).toBe(0);
  });
}, 600_000);
