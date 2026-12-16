/** Conversations on the road (spec 022 stage 2): mood, replies, routes, endings and the rules gate. */
import { describe, expect, it } from 'vitest';
import { talkCampaign, playedCampaign } from '../../test/stubs/Campaign.stubs';
import { choose, situationById } from './campaign';
import { CAMPAIGN } from './data';
import { clampMood, moodWord, nextOf, openingMood } from './campaignTalk';
import { renderDecision, renderEntry, talkReply } from './campaignText';
import type { Campaign, CampaignState } from '../types/campaign';

/** A French spoken line: « … » with narrow no-break spaces. */
const FR_QUOTED = new RegExp('^«\\u202f.*\\u202f»$');

const TALKS = CAMPAIGN.situations.filter((s) => s.talk);

const pick = (campaign: Campaign, state: CampaignState, id: string) => {
  const view = state.pending?.options.find((o) => o.id === id);
  if (!view) throw new Error(`no option ${id}`);
  return choose(campaign, state, view.index);
};

describe('conversations (spec 022 stage 2)', () => {
  it('replaces six one-roll scenes for newer arcs only', () => {
    expect(TALKS.length).toBeGreaterThanOrEqual(6);
    for (const s of TALKS) {
      expect(s.since, s.id).toBe(16);
      const start = s.nodes[s.start];
      const opener = start.options.find(
        (o) => o.outcomes.auto?.next === 'open',
      );
      expect(opener, s.id).toBeTruthy();
      // The older scene keeps its single roll for older arcs.
      const older = CAMPAIGN.situations.find(
        (x) =>
          x.until === 16 &&
          x.nodes[x.start].options.some((o) => o.id === opener!.id) &&
          x.kind === s.kind,
      );
      expect(older, s.id).toBeTruthy();
    }
  });

  it('gives every exchange a way out and ends every path', () => {
    for (const s of TALKS) {
      for (const node of ['open', 'guarded', 'tells']) {
        const options = s.nodes[node].options;
        expect(
          options.some((o) => o.reply === 'leave'),
          `${s.id}.${node}`,
        ).toBe(true);
        expect(
          options.every((o) => o.reply),
          `${s.id}.${node}`,
        ).toBe(true);
      }
    }
  });

  it('reads moods in words and clamps them', () => {
    expect(moodWord(-2)).toBe('hostile');
    expect(moodWord(0)).toBe('wary');
    expect(moodWord(2)).toBe('friendly');
    expect(clampMood(5)).toBe(2);
    expect(clampMood(-5)).toBe(-2);
    const result = { effects: [], next: 'x', nextBy: { friendly: 'tells' } };
    expect(nextOf(result, 1)).toBe('tells');
    expect(nextOf(result, 0)).toBe('x');
    expect(nextOf(result, undefined)).toBe('x');
  });

  it('opens with a side character’s attitude, or a stranger’s drawn humour', () => {
    const { campaign, state } = playedCampaign(0);
    const cast = campaign.arcs[0].cast![0].id;
    state.attitudes[cast] = 3;
    expect(openingMood(campaign, state, cast)).toBe(2);
    const moods = new Set<number>();
    for (let index = 0; index < 60; index++) {
      moods.add(openingMood(campaign, { ...state, index }, undefined));
    }
    expect([...moods].sort()).toEqual([-1, 0, 1]);
  });

  it('opens the conversation without a roll, and replies route by mood', () => {
    const start = talkCampaign('talk-hermit', 'start', 0);
    expect(start.state.situation?.mood).toBe(0);
    const opened = talkCampaign('talk-hermit', 'open', 0);
    expect(opened.state.situation?.node).toBe('open');
    expect(opened.state.history.at(-1)?.outcome).toBe('auto');
    expect(opened.state.pending?.kind).toBe('situation');
    expect(opened.state.pending?.options.map((o) => o.id)).toEqual([
      't-ask',
      't-flatter',
      't-threaten',
      't-leave',
    ]);
    // A question to someone wary meets a guarded face; flattery warms them enough to talk.
    const asked = pick(opened.campaign, structuredClone(opened.state), 't-ask');
    expect(asked.state.situation?.node).toBe('guarded');
    const flattered = pick(
      opened.campaign,
      structuredClone(opened.state),
      't-flatter',
    );
    expect(flattered.state.situation?.node).toBe('tells');
    expect(flattered.state.situation?.mood).toBe(1);
  });

  it('ends the conversation on leaving, and tells the secret when listening', () => {
    const { campaign, state } = talkCampaign('talk-hermit', 'open', 0);
    const left = pick(campaign, structuredClone(state), 't-leave');
    expect(left.state.situation?.id).not.toBe('talk-hermit');
    const told = talkCampaign('talk-hermit', 'tells', 1);
    expect(told.state.situation?.node).toBe('tells');
    const heard = pick(told.campaign, told.state, 'x-listen');
    const entry = heard.state.history.findLast((e) => e.option === 'x-listen')!;
    expect(entry.outcome).toBe('auto');
    expect(entry.effects.some((e) => e.kind === 'clue')).toBe(true);
  });

  it('never makes a reply cost more than the talk', () => {
    for (const s of TALKS) {
      for (const node of ['open', 'guarded', 'tells']) {
        for (const o of s.nodes[node].options)
          expect(o.costs, `${s.id}.${o.id}`).toBeUndefined();
      }
    }
    const { campaign, state } = talkCampaign('talk-hermit', 'guarded', -1);
    for (let i = 0; i < 20; i++) {
      const played = pick(
        campaign,
        structuredClone({ ...state, index: state.index + i }),
        'g-press',
      );
      expect(played.state.history.at(-1)?.cost, `${i}`).toBeUndefined();
    }
  });

  it('shows the replies on the cards, quoted, and tells what was said in the journal', () => {
    const { campaign, state } = talkCampaign('talk-hermit', 'open', 0);
    for (const locale of ['en', 'fr'] as const) {
      const decision = renderDecision(state, campaign, locale)!;
      expect(decision.dialogue?.length).toBeGreaterThan(0);
      for (const o of decision.options)
        expect(o.label).toMatch(locale === 'en' ? /^“.*”$/ : FR_QUOTED);
    }
    const asked = pick(campaign, structuredClone(state), 't-ask');
    const entry = asked.state.history.findLast((e) => e.option === 't-ask')!;
    const said = talkReply(entry, asked.state, asked.campaign, 'en');
    expect(said?.speaker).toBe('actor');
    expect(said?.text).toMatch(/^“/);
    expect(renderEntry(entry, asked.state, asked.campaign, 'en')).toContain(
      `${said!.name}: ${said!.text}`,
    );
    expect(
      renderEntry(
        entry,
        asked.state,
        asked.campaign,
        'en',
        asked.state.arc,
        'classic',
        false,
      ),
    ).not.toContain(said!.text);
  });

  it('moves a side character’s attitude with the mood the talk ended on', () => {
    const { campaign, state } = talkCampaign('talk-informant', 'open', 0);
    expect(state.situation?.id).toBe('talk-informant');
    const cast = state.situation!.cast!;
    const before = state.attitudes[cast] ?? 0;
    state.situation!.mood = 1;
    const left = pick(campaign, state, 't-leave');
    expect(left.state.attitudes[cast]).toBe(before + 1);
  });

  it('draws conversations only in arcs on the new rules', () => {
    const older = playedCampaign(0, 15);
    const newer = playedCampaign(0);
    const pool = (rules: number) =>
      CAMPAIGN.situations.filter(
        (s) =>
          (s.since ?? 0) <= rules && (s.until === undefined || rules < s.until),
      );
    expect(pool(15).some((s) => s.talk)).toBe(false);
    expect(pool(15).some((s) => s.id === 'clue-hermit')).toBe(true);
    expect(pool(16).some((s) => s.id === 'clue-hermit')).toBe(false);
    expect(pool(16).some((s) => s.id === 'talk-hermit')).toBe(true);
    expect(older.campaign.arcs[0].rules).toBe(15);
    expect(newer.campaign.arcs[0].rules).toBe(16);
    expect(situationById('talk-hermit')?.talk).toBe(true);
  });
});
