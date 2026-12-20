/** Spec 024 stage 3: narration beats (a member's reaction, the stake), rendering only. */
import { describe, expect, it } from 'vitest';
import { onward } from '../../test/stubs/Campaign.stubs';
import {
  eiraKragnir,
  eryndorThorne,
  korvusBlackiron,
} from '../../test/stubs/Character.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import { CharacterClasses } from '../types/character';
import {
  characterOf,
  choose,
  freeMembers,
  startCampaign,
  startState,
} from './campaign';
import { beatsAt, pendingBeats, presentAt } from './campaignBeats';
import { CAMPAIGN_TEXTS } from './data';
import fragments from '../data/content/fragments.json';
import { createRandom } from './random';

type Snapshot = {
  campaign: Campaign;
  state: CampaignState;
  pending: ReturnType<typeof pendingBeats>;
  at: number;
};

/** Plays seeded choices; keeps, before each choice, the beats of the scene waiting and where its entry will go. */
const play = (seed: string, decisions: number) => {
  let campaign = startCampaign(
    [
      { ...korvusBlackiron, id: 'korvus' },
      { ...eryndorThorne, id: 'eryndor' },
      { ...eiraKragnir, id: 'eira' },
    ],
    seed,
  );
  let state: CampaignState = startState(campaign);
  const random = createRandom(`${seed}:test`);
  const seen: Snapshot[] = [];
  for (let i = 0; i < decisions && state.pending && !state.ending; i++) {
    if (state.pending.kind === 'situation')
      seen.push({
        campaign,
        state,
        pending: pendingBeats(campaign, state, 'en'),
        at: state.history.length,
      });
    const open = state.pending.options.filter((o) => o.available);
    const option =
      state.pending.kind === 'town' || state.pending.kind === 'service'
        ? onward(state.pending.options)
        : open[random.int(open.length)];
    ({ campaign, state } = choose(campaign, state, option.index));
  }
  return { campaign, state, seen };
};

describe('narration beats', () => {
  const runs = ['beat-a', 'beat-b', 'beat-c', 'beat-d'].map((seed) =>
    play(seed, 180),
  );

  it('knows who is with the company, as the engine does', () => {
    for (const { seen } of runs)
      for (const { campaign, state } of seen)
        expect(presentAt(campaign, state, state.history.length)).toEqual(
          freeMembers(state),
        );
  }, 60_000);

  it('tells the same words when the scene waits and when the journal tells it later', () => {
    for (const { campaign, state, seen } of runs) {
      let told = 0;
      for (const snapshot of seen) {
        expect(beatsAt(campaign, state, snapshot.at, 'en')).toEqual(
          snapshot.pending,
        );
        if (snapshot.pending.reaction || snapshot.pending.stake) told++;
      }
      expect(told).toBeGreaterThan(5);
    }
  }, 60_000);

  it('names a member present in each reaction, and tells no number nor placeholder', () => {
    for (const { seen } of runs)
      for (const { campaign, state, pending } of seen) {
        if (pending.reaction) {
          const names = freeMembers(state).map(
            (id) => characterOf(campaign, id)!.firstName,
          );
          expect(names.some((n) => pending.reaction!.includes(n))).toBe(true);
        }
        for (const text of [pending.reaction ?? '', pending.stake ?? ''])
          expect(text).not.toMatch(/[{}\d]/);
      }
  }, 60_000);

  it('gives every opening scene a beat, and continues a scene without one', () => {
    for (const { campaign, state } of runs) {
      state.history.forEach((entry, at) => {
        if (entry.kind !== 'situation' || at === 0) return;
        const before = state.history
          .slice(0, at)
          .findLast((e) => e.kind !== 'announcement');
        if (
          before?.kind === 'situation' &&
          before.situationId === entry.situationId
        )
          expect(beatsAt(campaign, state, at, 'fr')).toEqual({});
      });
    }
  }, 60_000);
});

describe('beat texts', () => {
  const ids = (category: string) =>
    (fragments as { id: string; category: string }[])
      .filter((f) => f.category === category)
      .map((f) => f.id);

  it('cover every trait, weakness and class in both languages, naming the member', () => {
    for (const locale of ['en', 'fr'] as const) {
      const beats = CAMPAIGN_TEXTS[locale].beats!;
      const groups = [
        [beats.trait, ids('trait')],
        [beats.weakness, ids('weakness')],
        [beats.class, Object.values(CharacterClasses) as string[]],
      ] as [Record<string, string[]>, string[]][];
      for (const [lines, keys] of groups)
        for (const key of keys) {
          expect(lines[key]?.length, `${locale} ${key}`).toBeGreaterThanOrEqual(
            2,
          );
          for (const line of lines[key]) expect(line).toContain('{name}');
        }
    }
  });

  it('say the stake of each kind of scene the same way in both languages', () => {
    const en = CAMPAIGN_TEXTS.en.beats!;
    const fr = CAMPAIGN_TEXTS.fr.beats!;
    for (const kind of [
      'social',
      'encounter',
      'discovery',
      'investigation',
      'rest',
      'journey',
      'twist',
      'recruit',
    ]) {
      expect(en.stakes[kind].length).toBeGreaterThanOrEqual(3);
      expect(fr.stakes[kind]).toHaveLength(en.stakes[kind].length);
    }
    for (const group of ['trait', 'weakness', 'class'] as const)
      for (const [key, lines] of Object.entries(en[group]))
        expect(fr[group][key], key).toHaveLength(lines.length);
  });
});
