/**
 * Personal quests (spec 023 stage 1): drawn from each member's depth, moved by their own scenes, never on a fixed
 * count, told in words.
 */
import { describe, expect, it } from 'vitest';
import {
  playedCampaign,
  threadCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { CampaignState, Thread } from '../types/campaign';
import { choose, situationById, startCampaign, startState } from './campaign';
import { epilogueOf, titlesIn } from './campaignEpilogue';
import { personalQuestsOf } from './campaignQuest';
import { renderDecision, renderEntry } from './campaignText';
import {
  moveThread,
  threadEnd,
  threadFits,
  threadFor,
} from './campaignThreads';
import { CAMPAIGN } from './data';
import { withDepth } from './depth';
import { generateRandomCharacter } from './generate';
import { withSeededRandom } from './random';

const characters = withSeededRandom('threads:test', () =>
  Array.from({ length: 30 }, () => generateRandomCharacter()),
);

const open = (thread: Thread): CampaignState =>
  ({
    situations: 4,
    index: 7,
    arc: 0,
    threads: { m1: thread },
  }) as unknown as CampaignState;

describe('threadFor (spec 023 stage 1)', () => {
  it('draws a quest from the character’s own secret, weakness or goal, the same every time', () => {
    for (const [i, character] of characters.entries()) {
      const a = threadFor('seed', `m${i}`, character, false, 0, 0);
      expect(threadFor('seed', `m${i}`, character, false, 0, 0)).toEqual(a);
      const depth = withDepth(character, character.content!);
      const ref = {
        past: depth.secretId,
        weakness: depth.weaknessId,
        goal: character.content!.goalId,
      }[a.kind];
      expect(a.ref).toBe(ref);
      expect(a.motif).toBe(CAMPAIGN.threads!.byFragment[ref!]);
      expect(CAMPAIGN.threads!.motifs[a.kind]).toContain(a.motif);
      expect(a.state).toBe('dormant');
    }
  });

  it('never starts from a secret already out', () => {
    for (const [i, character] of characters.entries())
      expect(threadFor('s', `m${i}`, character, true, 0, 0).kind).not.toBe(
        'past',
      );
  });

  it('draws every kind across characters', () => {
    const kinds = new Set(
      characters.map((c, i) => threadFor(`k${i}`, 'm1', c, false, 0, 0).kind),
    );
    expect([...kinds].sort()).toEqual(['goal', 'past', 'weakness']);
  });
});

describe('moving a quest', () => {
  const fresh = (): Thread => ({
    kind: 'goal',
    motif: 'seek',
    figure: 0,
    title: 0,
    state: 'dormant',
    progress: 0,
    arc: 0,
    skills: {},
  });

  it('opens on meeting, moves on steps, loses ground on setbacks', () => {
    const thread = fresh();
    const state = open(thread);
    expect(threadFits(state, 'm1', { family: 'meet' })).toBe(true);
    expect(threadFits(state, 'm1', { family: 'step' })).toBe(false);
    moveThread(state, 'seed', 'm1', 'met', false, 'lore');
    expect(thread.state).toBe('open');
    expect(thread.skills.lore).toBe(1);
    expect(threadFits(state, 'm1', { family: 'meet' })).toBe(false);
    expect(threadFits(state, 'm1', { family: 'step' })).toBe(true);
    const before = thread.progress;
    moveThread(state, 'seed', 'm1', 'advanced', true);
    expect(thread.progress).toBe(before + 2);
    thread.due = true;
    moveThread(state, 'seed', 'm1', 'setback', false);
    expect(thread.progress).toBe(before + 1);
    expect(thread.due).toBeUndefined();
    expect(threadFits(state, 'm1', { family: 'resolve' })).toBe(false);
  });

  it('lets its end come only through a graded draw, never on a fixed count', () => {
    // Over many seeds, the number of steps before the end may come varies.
    const steps = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const thread = fresh();
      const state = open(thread);
      moveThread(state, `s${i}`, 'm1', 'met', false);
      let n = 0;
      while (!thread.due && n < 30) {
        state.index += 1;
        moveThread(state, `s${i}`, 'm1', 'advanced', false);
        n++;
      }
      steps.add(n);
    }
    expect(steps.size).toBeGreaterThanOrEqual(3);
  });

  it('ends seen through, betrayed or let go, and stays ended', () => {
    for (const change of ['resolved', 'betrayed', 'abandoned'] as const) {
      const thread = { ...fresh(), state: 'open' as const };
      const state = open(thread);
      moveThread(state, 'seed', 'm1', change, false);
      expect(thread.state).toBe(change);
      expect(thread.ended).toBe(0);
      expect(moveThread(state, 'seed', 'm1', 'advanced', false)).toBe(
        undefined,
      );
      expect(threadEnd(thread)).toBe(change);
    }
  });

  it('is unfinished when its member can no longer walk it, or when the campaign is over', () => {
    const thread = { ...fresh(), state: 'open' as const };
    expect(threadEnd(thread, 'free')).toBeUndefined();
    expect(threadEnd(thread, 'captured')).toBeUndefined();
    expect(threadEnd(thread, 'dead')).toBe('unfinished');
    expect(threadEnd(thread, 'gone')).toBe('unfinished');
    expect(threadEnd(thread, 'free', true)).toBe('unfinished');
  });
});

describe('personal quests in play', () => {
  it('gives every member a quest in new arcs, none in older ones', () => {
    const { state } = playedCampaign(0);
    expect(Object.keys(state.threads!).sort()).toEqual([...state.order].sort());
    expect(playedCampaign(0, 21).state.threads).toBeUndefined();
  });

  it('names the member, the figure and their own phrase, with no placeholder left', () => {
    const { campaign, state } = threadCampaign('meet');
    expect(state.situation?.quest?.member).toBe(state.situation?.actor);
    for (const locale of ['en', 'fr'] as const) {
      const decision = renderDecision(state, campaign, locale)!;
      expect(decision.text).not.toMatch(/\{/);
      for (const o of decision.options) expect(o.label).not.toMatch(/\{/);
    }
  });

  it('leaves the hunt where it was: a quest scene is not an arc turn', () => {
    const { campaign, state } = threadCampaign('meet');
    const option = state.pending!.options.find((o) => o.available)!;
    const after = choose(campaign, state, option.index).state;
    expect(after.turn).toBe(state.turn);
    expect(after.pace?.scenes).toBe(state.pace?.scenes);
  });

  it('tells each step in the journal’s words, never how far it has gone', () => {
    let { campaign, state } = threadCampaign('meet');
    const member = state.situation!.quest!.member;
    for (let n = 0; n < 6 && state.situation?.quest; n++) {
      const option = state.pending!.options.find((o) => o.available)!;
      ({ campaign, state } = choose(campaign, state, option.index));
    }
    for (const locale of ['en', 'fr'] as const) {
      const quest = personalQuestsOf(campaign, state, locale).find(
        (q) => q.member === member,
      )!;
      expect(quest.title).not.toBe('');
      expect(quest.sentence).not.toMatch(/\{|\d/);
      expect(quest.notebook.length).toBeGreaterThanOrEqual(1);
      for (const n of quest.notebook) expect(n.text).not.toMatch(/\{|\d/);
      const entry = state.history.find((e) => e.quest?.member === member)!;
      expect(renderEntry(entry, state, campaign, locale)).not.toMatch(/\{/);
    }
  });

  it('gives a quest seen through its title and an epilogue line', () => {
    const { campaign, state } = threadCampaign('meet');
    const copy = structuredClone(state);
    const member = copy.situation!.quest!.member;
    copy.threads![member].state = 'resolved';
    copy.ending = 'retired';
    const kind = copy.threads![member].kind;
    expect(titlesIn(campaign, copy, member)).toContain(`resolved:${kind}`);
    for (const locale of ['en', 'fr'] as const) {
      const epilogue = epilogueOf(campaign, copy, locale).find(
        (e) => e.member === member,
      )!;
      expect(epilogue.parts.join(' ')).not.toMatch(/\{/);
      expect(epilogue.parts.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('only draws quest scenes on rules 22 or later', () => {
    const campaign = startCampaign(characters.slice(0, 3), 'old');
    campaign.arcs[0].rules = 21;
    const state = startState(campaign);
    expect(state.threads).toBeUndefined();
    for (const s of CAMPAIGN.situations.filter((x) => x.when?.thread))
      // Spec 025: more quest scenes from rules 32.
      expect([22, 32]).toContain(situationById(s.id)!.since);
  });
});
