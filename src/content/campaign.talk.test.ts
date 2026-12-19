/** Conversations on the road (spec 022 stage 2): mood, replies, routes, endings and the rules gate. */
import { describe, expect, it } from 'vitest';
import {
  livingTownCampaign,
  playedCampaign,
  talkCampaign,
} from '../../test/stubs/Campaign.stubs';
import { beginSituation, choose, situationById } from './campaign';
import { CAMPAIGN } from './data';
import {
  clampMood,
  isTownTalk,
  moodWord,
  nextOf,
  openingMood,
} from './campaignTalk';
import { factionKey, factionsOf, regardValue } from './campaignTowns';
import { renderDecision, renderEntry, talkReply } from './campaignText';
import type { Campaign, CampaignState } from '../types/campaign';

/** A French spoken line: « … » with narrow no-break spaces. */
const FR_QUOTED = new RegExp('^«\\u202f.*\\u202f»$');

/** Conversations with people met (camp talks between members are spec 023's, tested apart). */
const TALKS = CAMPAIGN.situations.filter((s) => s.talk && !s.camp);

const pick = (campaign: Campaign, state: CampaignState, id: string) => {
  const view = state.pending?.options.find((o) => o.id === id);
  if (!view) throw new Error(`no option ${id}`);
  return choose(campaign, state, view.index);
};

describe('conversations (spec 022 stage 2)', () => {
  it('replaces six one-roll scenes for newer arcs only', () => {
    expect(TALKS.length).toBeGreaterThanOrEqual(6);
    for (const s of TALKS) {
      expect([16, 17, 19, 20], s.id).toContain(s.since);
      const start = s.nodes[s.start];
      const opener = start.options.find(
        (o) => o.outcomes.auto?.next === 'open',
      );
      expect(opener, s.id).toBeTruthy();
      // The older scene keeps its single roll for older arcs.
      const older = CAMPAIGN.situations.find(
        (x) =>
          x.until === s.since &&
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
    expect(newer.campaign.arcs[0].rules).toBeGreaterThanOrEqual(16);
    expect(situationById('talk-hermit')?.talk).toBe(true);
  });
});

describe('conversations in town (spec 022 stage 3)', () => {
  const TOWN = TALKS.filter((s) => s.since === 17);

  it('turns the guild, temple, house, audience and market scenes into conversations held where they were', () => {
    expect(TOWN.map((s) => s.id).sort()).toEqual([
      'talk-audience',
      'talk-guild',
      'talk-house',
      'talk-market',
      'talk-temple',
    ]);
    for (const s of TOWN) {
      expect(isTownTalk(s), s.id).toBe(true);
      const older = CAMPAIGN.situations.find(
        (x) =>
          x.until === 17 &&
          x.kind === s.kind &&
          x.when?.townFaction === s.when?.townFaction,
      );
      expect(older, s.id).toBeTruthy();
      const lists = [
        CAMPAIGN.streets,
        ...Object.values(CAMPAIGN.buildings).map((b) => b.situations ?? []),
      ];
      for (const list of lists) {
        if (list.includes(older!.id)) expect(list, s.id).toContain(s.id);
      }
      // A town conversation moves how the town sees the company.
      const effects = Object.values(s.nodes).flatMap((n) =>
        n.options.flatMap((o) =>
          Object.values(o.outcomes).flatMap((r) => r?.effects ?? []),
        ),
      );
      expect(
        effects.some((e) => 'regard' in e || 'standing' in e),
        s.id,
      ).toBe(true);
    }
  });

  it('meets warmer people where the company is liked, colder where it is hated', () => {
    const { campaign, state } = playedCampaign(0);
    const mean = (regard: number) => {
      let sum = 0;
      for (let index = 0; index < 400; index++) {
        sum += openingMood(campaign, { ...state, index }, undefined, regard);
      }
      return sum / 400;
    };
    expect(mean(2)).toBeGreaterThan(mean(0));
    expect(mean(0)).toBeGreaterThan(mean(-2));
    // Never certain: a liked company still meets cold faces, a hated one warm ones.
    const moods = (regard: number) =>
      new Set(
        Array.from({ length: 200 }, (_, index) =>
          openingMood(campaign, { ...state, index }, undefined, regard),
        ),
      );
    expect(moods(2).has(-1)).toBe(true);
    expect(moods(-2).has(1)).toBe(true);
  });

  /** A guild conversation in a town that has a guild, on the given rules. */
  const guildTalk = (rules: number, offset: number) => {
    for (let name = 0; name < 18; name++) {
      const guild = factionsOf({ kind: 'town', name }).find(
        (f) => f.kind === 'guild',
      );
      if (!guild) continue;
      const { campaign: town, state } = livingTownCampaign(name);
      const campaign = {
        ...town,
        arcs: town.arcs.map((a) => ({ ...a, rules })),
      };
      state.index += offset;
      beginSituation(state, campaign, 'talk-guild', state.order[0], true);
      return {
        campaign,
        state,
        key: factionKey(state.situation!.faction ?? guild.id),
      };
    }
    throw new Error('no town with a guild');
  };

  it('may move the guild’s regard when the talk ends warmer, never against the mood, and not on older rules', () => {
    const moved: number[] = [];
    for (let offset = 0; offset < 30; offset++) {
      const { campaign, state, key } = guildTalk(17, offset);
      expect(state.situation?.faction).toBeTruthy();
      const before = regardValue(state, key);
      state.situation!.moodFrom = 0;
      state.situation!.mood = 1;
      const opened = talkAt(campaign, state);
      const left = pick(opened.campaign, opened.state, 't-leave');
      moved.push(regardValue(left.state, key) - before);
    }
    expect(moved.every((m) => m === 0 || m === 1)).toBe(true);
    expect(moved).toContain(1);
    expect(moved).toContain(0);
    for (let offset = 0; offset < 10; offset++) {
      const { campaign, state, key } = guildTalk(16, offset);
      const before = regardValue(state, key);
      const opened = talkAt(campaign, state);
      opened.state.situation!.moodFrom = 0;
      opened.state.situation!.mood = 1;
      const left = pick(opened.campaign, opened.state, 't-leave');
      expect(regardValue(left.state, key)).toBe(before);
    }
  });
});

/** Opens a conversation begun at its start: its talk option leads to the first exchange. */
const talkAt = (campaign: Campaign, state: CampaignState) => {
  const situation = situationById(state.situation!.id)!;
  const opener = situation.nodes[situation.start].options.find(
    (o) => o.outcomes.auto?.next === 'open',
  )!;
  state.situation!.node = situation.start;
  const mood = state.situation!.mood;
  const moodFrom = state.situation!.moodFrom;
  const opened = pick(campaign, state, opener.id);
  if (mood !== undefined) opened.state.situation!.mood = mood;
  if (moodFrom !== undefined) opened.state.situation!.moodFrom = moodFrom;
  return opened;
};
