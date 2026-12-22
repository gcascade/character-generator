/** Camp conversations (spec 023 stage 2): events between members, the draw, the talk, its end and the rules gate. */
import { describe, expect, it } from 'vitest';
import { campCampaign, playedCampaign } from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState, Entry } from '../types/campaign';
import { CAMP_KINDS } from '../types/campaign';
import { bondOf, choose, situationById } from './campaign';
import {
  campDrawn,
  campEvents,
  campKind,
  campPair,
  notable,
} from './campaignCamp';
import { renderDecision, renderEntry } from './campaignText';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const CAMPS = CAMPAIGN.situations.filter((s) => s.camp);

const entry = (partial: Partial<Entry>): Entry => ({
  kind: 'situation',
  chosen: 0,
  outcome: 'auto',
  effects: [],
  index: 0,
  day: 0,
  ...partial,
});

const none = () => 0;

/** Plays the cards that leave the talk, until it is over. */
const leaveTalk = (campaign: Campaign, state: CampaignState) => {
  let played = { campaign, state };
  for (let i = 0; i < 6 && played.state.situation?.camp; i++) {
    const options = played.state.pending!.options;
    const out =
      options.find((o) => o.id === 'rest' || o.id.endsWith('-leave')) ??
      options[0];
    played = choose(played.campaign, played.state, out.index);
  }
  return played;
};

describe('camp conversations (spec 023 stage 2)', () => {
  it('has conversations of every kind, new arcs only, never drawn among scenes', () => {
    for (const kind of CAMP_KINDS) {
      expect(
        CAMPS.filter((s) => s.camp === kind).length,
        kind,
      ).toBeGreaterThanOrEqual(2);
    }
    for (const s of CAMPS) {
      // Spec 025: more talks from rules 32.
      // Spec 026: the last evening's farewells, from rules 34.
      expect(
        s.camp === 'farewell' ? [34] : [s.camp === 'council' ? 24 : 23, 32],
        s.id,
      ).toContain(s.since);
      expect(s.talk, s.id).toBe(true);
      expect(s.scope, s.id).toBe('personal');
      // Every exchange has a way out, every reply is a reply.
      const nodes =
        s.camp === 'farewell'
          ? Object.keys(s.nodes)
          : ['open', 'guarded', 'tells'];
      for (const node of nodes) {
        const options = s.nodes[node].options;
        // A farewell is two exchanges at most, and ends by itself.
        if (s.camp !== 'farewell')
          expect(
            options.some((o) => o.reply === 'leave'),
            s.id,
          ).toBe(true);
        expect(
          options.every((o) => o.reply),
          s.id,
        ).toBe(true);
      }
    }
  });

  it('counts what happened between two members: an offence, a rescue, a friend lost, a quarrel, a silence', () => {
    const bond = (a: string, b: string) =>
      [a, b].sort().join() === 'a,c' ? 2 : 0;
    const entries = [
      entry({ actor: 'a', effects: [{ kind: 'offended', member: 'b' }] }),
      entry({ actor: 'b', effects: [{ kind: 'rescued', member: 'a' }] }),
      entry({ effects: [{ kind: 'death', member: 'c' }] }),
      entry({
        effects: [{ kind: 'bond', member: 'b', other: 'a', value: -1 }],
      }),
    ];
    expect(campEvents(entries, 'a', 'b', bond).sort()).toEqual(
      ['grief', 'offence', 'quarrel', 'rescue', 'silence'].sort(),
    );
    // Someone else's offence is not theirs; a shared scene breaks the silence.
    const other = [
      entry({ actor: 'c', effects: [{ kind: 'offended', member: 'b' }] }),
      entry({ actor: 'a', other: 'b' }),
    ];
    expect(campEvents(other, 'a', 'b', none)).toEqual([]);
    expect(notable(['silence'])).toBe(false);
    expect(notable(['silence', 'rescue'])).toBe(true);
  });

  it('picks the pair with most to say, and nobody alone', () => {
    const entries = [
      entry({ actor: 'b', effects: [{ kind: 'offended', member: 'c' }] }),
    ];
    const random = createRandom('pair');
    expect(campPair(['a'], entries, none, none, random)).toBeUndefined();
    const found = campPair(['a', 'b', 'c'], entries, none, none, random)!;
    expect([...found.pair].sort()).toEqual(['b', 'c']);
    expect(found.events).toContain('offence');
  });

  it('talks more often after something happened, never certainly', () => {
    const rate = (events: Parameters<typeof campDrawn>[1]) =>
      Array.from({ length: 2000 }, (_, i) =>
        campDrawn(`k:${i}`, events),
      ).filter(Boolean).length / 2000;
    const quiet = rate([]);
    const offended = rate(['offence']);
    expect(quiet).toBeGreaterThan(0);
    expect(quiet).toBeLessThan(0.4);
    expect(offended).toBeGreaterThan(0.6);
    expect(rate(['offence', 'offence', 'rescue', 'grief'])).toBeLessThan(1);
  });

  it('leans the kind on what happened, the bond and who they are', () => {
    const count = (
      events: Parameters<typeof campKind>[0],
      bond: number,
      same = false,
    ) => {
      const seen: Record<string, number> = {};
      for (let i = 0; i < 1000; i++) {
        const kind = campKind(
          events,
          bond,
          { cls: 'Warrior', parts: ['lawful', 'good'] },
          { cls: same ? 'Warrior' : 'Mage', parts: ['chaotic', 'good'] },
          false,
          createRandom(`kind:${i}`),
        );
        seen[kind] = (seen[kind] ?? 0) + 1;
      }
      return seen;
    };
    const offended = count(['offence', 'offence'], 0);
    expect(offended.disagreement).toBeGreaterThan(offended.confidence);
    const estranged = count([], -3);
    expect(estranged.reconciliation).toBeGreaterThan(
      count([], 0).reconciliation ?? 0,
    );
    expect(count([], 0, true).rivalry).toBeGreaterThan(count([], 0).rivalry);
    expect(count(['rescue', 'grief'], 2).confidence).toBeGreaterThan(
      count([], 0).confidence,
    );
  });

  it('opens a talk at a vigil, between two free members, and the watch follows', () => {
    const { campaign, state } = campCampaign();
    const current = state.situation!;
    expect(current.camp).toBeTruthy();
    expect(current.actor).toBeTruthy();
    expect(current.other).toBeTruthy();
    expect(current.other).not.toBe(current.actor);
    const vigil = state.history.findLast((e) => e.kind === 'vigil')!;
    if (current.camp!.act) {
      expect(vigil.campTalk).toBe(situationById(current.id)!.camp);
      expect(renderEntry(vigil, state, campaign, 'en')).not.toMatch(/\d/);
    }
    const before = bondOf(state, current.actor!, current.other!);
    const after = leaveTalk(campaign, state);
    const told = after.state.history.filter((e) =>
      e.situationId?.startsWith('camp-'),
    );
    // The talk is over: the pair's bond moved, and the night goes on.
    expect(
      told.some((e) =>
        e.effects.some(
          (x) =>
            x.kind === 'bond' &&
            [x.member, x.other].sort().join() ===
              [current.actor, current.other].sort().join(),
        ),
      ),
    ).toBe(true);
    expect(bondOf(after.state, current.actor!, current.other!)).not.toBe(
      before,
    );
    expect(after.state.pending?.kind).toBe(
      current.camp!.act ? 'watch' : 'situation',
    );
  });

  it('shows the member spoken to across the fire, and says nothing in numbers', () => {
    let { campaign, state } = campCampaign();
    const talk = state.pending!.options.find((o) => o.id === 'talk')!;
    ({ campaign, state } = choose(campaign, state, talk.index));
    const decision = renderDecision(state, campaign, 'en')!;
    expect(decision.dialogue?.length).toBeGreaterThan(0);
    for (const line of decision.dialogue!) {
      expect(line.speaker).toBe('other');
      expect(line.side).toBe('left');
      expect(line.member).toBe(state.situation!.other);
    }
    for (const locale of ['en', 'fr'] as const) {
      const text = renderDecision(state, campaign, locale)!;
      for (const line of text.dialogue!) {
        expect(line.name + line.text).not.toMatch(/\d/);
      }
      expect(text.text).not.toMatch(/\d/);
    }
  });

  it('never talks by the fire in older arcs', () => {
    let { campaign, state } = playedCampaign(0, 22);
    for (let i = 0; i < 400 && state.pending && !state.ending; i++) {
      if (state.arc > 0) break;
      const open = state.pending.options.filter((o) => o.available);
      ({ campaign, state } = choose(campaign, state, open[0].index));
    }
    expect(state.history.some((e) => e.situationId?.startsWith('camp-'))).toBe(
      false,
    );
    expect(state.history.some((e) => e.campTalk)).toBe(false);
  });
});
