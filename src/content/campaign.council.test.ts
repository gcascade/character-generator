/** Councils by the fire and remarks on the arc (rules 24): the kind, its draw, the ideas and the words. */
import { describe, expect, it } from 'vitest';
import { campCampaign } from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState, Entry } from '../types/campaign';
import { choose } from './campaign';
import {
  type CampPerson,
  campDrawn,
  campKind,
  councilWeight,
} from './campaignCamp';
import {
  campRemark,
  renderDecision,
  renderEntry,
  renderEntryScene,
} from './campaignText';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { createRandom } from './random';

const COUNCILS = CAMPAIGN.situations.filter((s) => s.camp === 'council');
const person: CampPerson = { cls: 'Mage', parts: [] };

const entry = (partial: Partial<Entry>): Entry => ({
  kind: 'situation',
  chosen: 0,
  outcome: 'auto',
  effects: [],
  index: 0,
  day: 0,
  ...partial,
});

/** Plays a council to its last exchange (warm words first) and takes the given card there. */
const council = (last: string) => {
  let { campaign, state } = campCampaign('council');
  const prefer = ['talk', 'o-warm', 'g-promise', 'g-silent'];
  for (let i = 0; i < 6 && state.situation?.node !== 'tells'; i++) {
    const options = state.pending!.options;
    const pick = prefer
      .map((id) => options.find((o) => o.id === id))
      .find(Boolean)!;
    ({ campaign, state } = choose(campaign, state, pick.index));
  }
  expect(state.situation?.node).toBe('tells');
  const card = state.pending!.options.find((o) => o.id === last)!;
  const before = state;
  ({ campaign, state } = choose(campaign, state, card.index));
  return { campaign, state, before };
};

const told = (campaign: Campaign, state: CampaignState) => {
  const last = state.history.at(-1)!;
  return renderEntry(last, state, campaign, 'en');
};

describe('councils by the fire (rules 24)', () => {
  it('has council talks for new arcs only, with ideas behind their cards', () => {
    expect(COUNCILS.length).toBeGreaterThanOrEqual(2);
    for (const s of COUNCILS) {
      // Spec 025: more talks from rules 32.
      expect([24, 32], s.id).toContain(s.since);
      const tells = s.nodes.tells.options;
      const effects = (id: string) =>
        JSON.stringify(tells.find((o) => o.id === id)!.outcomes);
      expect(effects('x-listen')).toContain('"hint":"lead"');
      expect(effects('x-share')).toContain('"hint":"timing"');
      expect(effects('x-probe')).toContain('"clue":"any"');
    }
  });

  it('wants a council more as the hunt stalls, and never before rules 24 weights it', () => {
    expect(councilWeight(0, 0)).toBeLessThan(councilWeight(3, 0));
    expect(councilWeight(0, 0)).toBeLessThan(councilWeight(0, 2));
    const kinds = (council: number) =>
      Array.from({ length: 400 }, (_, i) =>
        campKind([], 0, person, person, false, createRandom(`k:${i}`), council),
      );
    expect(kinds(0)).not.toContain('council');
    const stalled = kinds(councilWeight(4, 2)).filter((k) => k === 'council');
    expect(stalled.length).toBeGreaterThan(100);
    expect(stalled.length).toBeLessThan(400);
    // The draw: a stalled hunt makes a talk likelier, never certain.
    const drawn = (council: number) =>
      Array.from({ length: 400 }, (_, i) =>
        campDrawn(`d:${i}`, [], council),
      ).filter(Boolean).length;
    expect(drawn(councilWeight(4, 2))).toBeGreaterThan(drawn(0));
    expect(drawn(councilWeight(8, 2))).toBeLessThan(400);
  });

  it('opens on what the member makes of the arc, spoken across the fire', () => {
    const { campaign, state } = campCampaign('council');
    const talk = state.pending!.options.find((o) => o.id === 'talk')!;
    const opened = choose(campaign, state, talk.index);
    const decision = renderDecision(opened.state, opened.campaign, 'en')!;
    const remark = decision.dialogue!.at(-1)!;
    expect(remark.speaker).toBe('other');
    expect(remark.side).toBe('left');
    expect(decision.text).toContain(`${remark.name}: ${remark.text}`);
    expect(remark.text).not.toMatch(/[{}\d]/);
  });

  it('gives a lead to a clue still unknown, which its scenes then favour', () => {
    const { campaign, state, before } = council('x-listen');
    const last = state.history.at(-1)!;
    const hint = last.effects.find((e) => e.kind === 'hint');
    expect(hint).toBeDefined();
    if (hint?.kind === 'hint' && hint.hint === 'lead') {
      expect(state.leads).toContain(hint.clue);
      expect(before.leads ?? []).not.toContain(hint.clue);
    }
    const view = told(campaign, state);
    expect(view.length).toBeGreaterThan(0);
    expect(view).not.toMatch(/[{}\d]/);
    expect(
      Object.values(CAMPAIGN_TEXTS.en.camp!.hints.timing)
        .flat()
        .concat(
          Object.values(CAMPAIGN_TEXTS.en.camp!.hints.lead).flatMap((f) =>
            Object.values(f).flat(),
          ),
        )
        .some((line) =>
          view.includes(line.split('{other}').at(-1)!.split('{villain}')[0]),
        ),
    ).toBe(true);
  });

  it('gives an opinion on when to strike', () => {
    const { campaign, state } = council('x-share');
    const hint = state.history.at(-1)!.effects.find((e) => e.kind === 'hint');
    expect(hint?.kind === 'hint' && hint.hint).toBe('timing');
    expect(told(campaign, state)).not.toMatch(/[{}\d]/);
  });
});

describe('remarks on the arc (rendering only)', () => {
  const { campaign, state } = campCampaign('council');
  const texts = CAMPAIGN_TEXTS.en.camp!.remarks;

  it('speaks of the adversary, or of what is still missing, when nothing else happened', () => {
    const quiet = [...texts.villain, ...Object.values(texts.missing).flat()];
    for (let i = 0; i < 20; i++) {
      const remark = campRemark(campaign, [], 5 + i, state.arc, 'en');
      expect(quiet).toContain(remark!.text);
    }
  });

  it('recalls the adversary’s last move of this arc, never one of an earlier arc', () => {
    const moved = [entry({ index: 1, move: 'ward', kind: 'announcement' })];
    const lines = Array.from(
      { length: 60 },
      (_, i) => campRemark(campaign, moved, 10 + i, state.arc, 'en')!.text,
    );
    expect(lines.some((l) => texts.move.ward.includes(l))).toBe(true);
    const ended = [...moved, entry({ index: 2, kind: 'arcEnd' })];
    for (let i = 0; i < 60; i++) {
      const text = campRemark(campaign, ended, 10 + i, state.arc, 'en')!.text;
      expect(texts.move.ward).not.toContain(text);
    }
  });

  it('is the same on the page and in the journal', () => {
    const { campaign: c, state: s } = campCampaign('council');
    const talk = s.pending!.options.find((o) => o.id === 'talk')!;
    const opened = choose(c, s, talk.index);
    const page = renderDecision(opened.state, opened.campaign, 'en')!.text;
    const leave = opened.state.pending!.options.find(
      (o) => o.id === 'o-leave',
    )!;
    const after = choose(opened.campaign, opened.state, leave.index);
    const answered = after.state.history.find(
      (e) => e.index === opened.state.index,
    )!;
    expect(answered.node).toBe('open');
    expect(renderEntryScene(answered, after.state, after.campaign, 'en')).toBe(
      page,
    );
  });
});
