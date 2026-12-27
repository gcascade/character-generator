/** Spec 024 stage 2: introduction cards. */
import { describe, expect, it } from 'vitest';
import {
  castCampaign,
  onward,
  storyCampaign,
} from '../../test/stubs/Campaign.stubs';
import {
  eiraKragnir,
  eryndorThorne,
  korvusBlackiron,
} from '../../test/stubs/Character.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import { castMember, choose, startCampaign, startState } from './campaign';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { handOf } from './campaignHand';
import { introOf, meetingsOf, meetingsSince } from './campaignIntros';
import { chronicleHtml, chronicleOf, chronicleText } from './campaignChronicle';
import { createRandom } from './random';

/** Plays a campaign with seeded choices among the open options. */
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
  const snapshots: { campaign: Campaign; state: CampaignState }[] = [];
  for (let i = 0; i < decisions && state.pending && !state.ending; i++) {
    const open = state.pending.options.filter((o) => o.available);
    // The story goes on at an arc's end (retiring would end it before anyone is met).
    const option =
      state.pending.kind === 'town' || state.pending.kind === 'service'
        ? onward(state.pending.options)
        : state.pending.kind === 'arcEnd'
          ? open[0]
          : open[random.int(open.length)];
    ({ campaign, state } = choose(campaign, state, option.index));
    snapshots.push({ campaign, state });
  }
  return snapshots;
};

describe('introduction cards', () => {
  const runs = ['intro-a', 'intro-b', 'intro-c'].map((seed) => play(seed, 160));

  it('meets each person once, in the order of the tale, and keeps earlier meetings as the story goes on', () => {
    for (const snapshots of runs) {
      let previous: string[] = [];
      for (const { campaign, state } of snapshots) {
        const meetings = meetingsOf(campaign, state);
        const keys = meetings.map((m) => m.key);
        expect(new Set(keys).size).toBe(keys.length);
        const ats = meetings.map((m) => m.at);
        expect([...ats].sort((a, b) => a - b)).toEqual(ats);
        // Earlier cards stay where they were (people in the pending scene may only be added).
        const settled = previous.filter(
          (k) => meetings.find((m) => m.key === k)!.at < state.history.length,
        );
        for (const key of settled) expect(keys).toContain(key);
        previous = keys;
      }
      const { campaign, state } = snapshots.at(-1)!;
      const kinds = new Set(meetingsOf(campaign, state).map((m) => m.kind));
      expect(kinds).toContain('villain');
      expect(kinds).toContain('cast');
    }
  }, 60_000);

  it('never introduces the mastermind before it is named, nor paints or names it as a villain', () => {
    for (const snapshots of runs) {
      for (const { campaign, state } of snapshots) {
        const meetings = meetingsOf(campaign, state);
        const hand = handOf(campaign).id;
        expect(
          meetings.some((m) => m.kind === 'villain' && m.id === hand),
        ).toBe(false);
        const named = state.history.findIndex(
          (e) => e.announce === 'hand-named',
        );
        const card = meetings.find((m) => m.kind === 'hand');
        if (card) expect(named).toBeGreaterThanOrEqual(0);
        if (card) expect(card.at).toBeGreaterThanOrEqual(named);
      }
    }
  }, 60_000);

  it('fills every card in both languages, in words only', () => {
    for (const snapshots of runs) {
      const { campaign, state } = snapshots.at(-1)!;
      for (const meeting of meetingsOf(campaign, state))
        for (const locale of ['en', 'fr'] as const) {
          const intro = introOf(campaign, state, meeting, locale)!;
          expect(intro).toBeDefined();
          for (const text of [
            intro.name,
            intro.look,
            intro.known,
            intro.manner ?? '',
            intro.rumoured ?? '',
          ]) {
            expect(text).not.toMatch(/\{|\}|\d/);
          }
          expect(intro.look.length).toBeGreaterThan(0);
        }
    }
  }, 60_000);

  it('shows a traitor as an ally until unmasked, then as what it is', () => {
    const { campaign, state } = castCampaign();
    const traitor = campaign.arcs[0].cast!.find((c) => c.role === 'traitor')!;
    const meeting = {
      key: `cast:${traitor.id}`,
      kind: 'cast' as const,
      id: traitor.id,
      arc: 0,
      at: 0,
    };
    const hidden = structuredClone(state);
    hidden.revealed = hidden.revealed.filter((r) => r !== `cast:${traitor.id}`);
    expect(introOf(campaign, hidden, meeting, 'en')!.role).toBe('ally');
    const unmasked = structuredClone(hidden);
    unmasked.revealed.push(`cast:${traitor.id}`);
    expect(introOf(campaign, unmasked, meeting, 'en')!.role).toBe('traitor');
    expect(castMember(campaign, traitor.id)).toBeDefined();
  });

  it('lists the people met under each arc in the chronicles', () => {
    const { campaign, state } = runs[0].at(-1)!;
    const chronicle = chronicleOf(campaign, state, 'en');
    const villain = meetingsOf(campaign, state)[0];
    const name = introOf(campaign, state, villain, 'en')!.name;
    expect(chronicle.arcs[0].met?.[0]).toContain(name);
    expect(chronicleText(chronicle)).toContain(`### ${chronicle.labels.met}`);
    expect(chronicleHtml(chronicle)).toContain(chronicle.labels.met);
  });

  it('gives only the meetings told since a point', () => {
    const { campaign, state } = runs[0].at(-1)!;
    const all = meetingsOf(campaign, state);
    const from = all[Math.floor(all.length / 2)].at;
    expect(meetingsSince(campaign, state, from)).toEqual(
      all.filter((m) => m.at >= from),
    );
  });
});

describe('introduction texts', () => {
  it("leaves no placeholder on the cards of a story's people, in both languages", () => {
    for (const story of CAMPAIGN.stories) {
      const { campaign, state } = storyCampaign(() => true, 'intro', story);
      const foe = meetingsOf(campaign, state).find(
        (m) => m.kind === 'villain',
      )!;
      for (const locale of ['en', 'fr'] as const) {
        const card = introOf(campaign, state, foe, locale)!;
        for (const text of Object.values(card))
          expect(text ?? '', `${story.id} ${locale}`).not.toMatch(/[{}]|\[\[/);
        // The lieutenants' words are told as they are written.
        for (const [who, words] of Object.entries(
          CAMPAIGN_TEXTS[locale].stories[story.id].intros,
        ))
          if (who !== 'villain')
            expect(Object.values(words).join(' '), who).not.toMatch(/\{\w+\}/);
      }
    }
  });

  it('describe every villain and painted face, with the same placeholders in both languages', () => {
    const en = CAMPAIGN_TEXTS.en.intros!;
    const fr = CAMPAIGN_TEXTS.fr.intros!;
    for (const villain of CAMPAIGN.villains) {
      // Spec 029: a finale's adversary is described by its story.
      const story =
        villain.finale &&
        CAMPAIGN.stories.find((s) => s.villain === villain.id);
      for (const texts of [CAMPAIGN_TEXTS.en, CAMPAIGN_TEXTS.fr])
        expect(
          story
            ? texts.stories[story.id].intros?.villain?.look
            : texts.intros!.villains[villain.id],
          villain.id,
        ).toBeTruthy();
    }
    for (const face of [
      'captain',
      'spy',
      'knight',
      'courtier',
      'cultist',
      'brute',
    ]) {
      expect(en.faces[face]).toBeTruthy();
      expect(fr.faces[face]).toBeTruthy();
    }
    const holes = (s: string) =>
      [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
    for (const part of ['manner', 'rumoured'] as const)
      for (const [kind, list] of Object.entries(en[part])) {
        const other = fr[part][kind as keyof (typeof fr)[typeof part]];
        expect(other.length).toBe(list.length);
        list.forEach((s, i) => expect(holes(other[i])).toEqual(holes(s)));
      }
    for (const [kind, s] of Object.entries(en.known))
      expect(holes(fr.known[kind as keyof typeof fr.known])).toEqual(holes(s));
    // French: never a name after an elidable word.
    for (const list of Object.values(fr.rumoured))
      for (const s of list)
        expect(s).not.toMatch(/\b(de|que|le|la|ne|se|du|d'|qu')\s*\{name\}/i);
  });
});
