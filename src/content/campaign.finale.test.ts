/** Spec 029 (rules 43): the letters, the last road and the finale at the end of it. */
import {
  finaleCampaign,
  playArc,
  retireThrough,
  storyCampaign,
} from '@Test/stubs/Campaign.stubs';
import { arcEndDecision, choose, replay, startState } from './campaign';
import { endingWords } from './campaignBook';
import { chronicleOf, chronicleText } from './campaignChronicle';
import { epilogueChapters } from './campaignEpilogue';
import { FINALES, finaleAt, lastRoadOpen, storiesTold } from './campaignFinale';
import { PLOT_RULES } from './campaignPlot';
import { questOf } from './campaignQuest';
import { renderEntry } from './campaignText';
import { CAMPAIGN } from './data';
import { decodeCampaignArc, encodeCampaignArc } from './share';
import { storyShare } from './campaignStoryShare';
import { storyOf } from './campaignStory';
import type { Campaign, CampaignState } from '../types/campaign';

const LOCALES = ['en', 'fr'] as const;
const ORDINARY = CAMPAIGN.stories.filter((s) => !s.finale);
type Played = { campaign: Campaign; state: CampaignState };

/** Goes on from an arc's end to the next story of the list. */
const goOn = ({ campaign, state }: Played, n: number, seed: string): Played => {
  const story = ORDINARY[n];
  const preset = {
    ...campaign,
    arcs: [
      ...campaign.arcs,
      { ...campaign.arcs[0], villainId: story.villain, goalId: story.goal },
    ],
  };
  return playArc(choose(preset, state, 0), `${seed}:${n}`);
};

/** A campaign played story after story until the last road opens. */
const untilRoad = () => {
  for (let i = 0; i < 20; i++) {
    const seed = `road:${i}`;
    let played: Played = storyCampaign(undefined, seed, ORDINARY[0]);
    const before: Played[] = [];
    for (let n = 1; played.state.pending?.kind === 'arcEnd'; n++) {
      if (lastRoadOpen(played.campaign, played.state))
        return { ...played, before };
      before.push(played);
      if (n === 6) break;
      played = goOn(played, n, seed);
    }
  }
  throw new Error('no last road');
};

describe('the last road (spec 029)', () => {
  const road = untilRoad();

  it('opens only for a company that knows there is somebody', () => {
    const { campaign, state } = road;
    expect(state.hand!.understood).toBeDefined();
    expect(state.hand!.hints.length).toBeGreaterThan(1);
    expect(state.pending!.options.map((o) => o.id)).toEqual([
      'next',
      'retire',
      'last',
    ]);
    // Never before: the ends of arcs that came earlier did not speak of it.
    for (const { state: earlier } of road.before)
      expect(earlier.pending!.options.map((o) => o.id)).not.toContain('last');
    for (const locale of LOCALES)
      expect(questOf(campaign, state, locale).hand).toMatchObject({
        understood: true,
      });
  });

  it('tells how the company understood, once, without a number', () => {
    const { campaign, state } = road;
    const told = state.history.filter((e) => e.announce === 'letters-compared');
    expect(told).toHaveLength(1);
    for (const locale of LOCALES)
      expect(
        renderEntry(told[0], state, campaign, locale, state.arc),
      ).not.toMatch(/[{}\d[\]]/);
  });

  it('stays open when the company would rather go on', () => {
    const { campaign, state } = goOn(road, 9, 'later');
    if (state.pending?.kind !== 'arcEnd') return;
    expect(state.pending.options.map((o) => o.id)).toContain('last');
    expect(lastRoadOpen(campaign, state)).toBe(true);
  });

  it('leads to a finale, and is replayed exactly', () => {
    const { campaign, state } = choose(road.campaign, road.state, 2);
    expect(finaleAt(campaign, state.arc)).toBeDefined();
    expect(campaign.arcs[state.arc].rules).toBe(PLOT_RULES);
    expect(replay(campaign)).toEqual(state);
    // It calls some of the stories told, and knows the sign of the letters.
    const trials = Object.keys(state.world!).filter((f) =>
      f.startsWith('trial:'),
    );
    expect(trials.length).toBeGreaterThan(0);
    for (const flag of trials)
      expect(
        storiesTold(road.campaign, road.state).map((t) => t.story.id),
      ).toContain(flag.slice('trial:'.length));
    expect(
      Object.keys(state.world!).filter((f) => /^sign:/.test(f)),
    ).toHaveLength(1);
  });

  it('is never drawn as an ordinary story', () => {
    for (const { campaign, state } of [...road.before, road])
      expect(finaleAt(campaign, state.arc)).toBeUndefined();
  });

  it('is all that is left once every story has been told', () => {
    Object.assign(storyShare, { ordinary: false });
    try {
      const { campaign, state: first } = road.before.at(-1)!;
      const state = structuredClone(first);
      for (const s of ORDINARY) state.foes[s.villain] = 'beaten';
      state.pending = arcEndDecision(state, campaign, 'victory');
      expect(state.pending.options.map((o) => o.id)).toEqual([
        'retire',
        'last',
      ]);
      const { campaign: after, state: opened } = choose(campaign, state, 2);
      expect(finaleAt(after, opened.arc)).toBeDefined();
      // Whatever the company had not understood yet is told as it opens.
      expect(opened.hand!.understood).toBeDefined();
    } finally {
      Object.assign(storyShare, { ordinary: true });
    }
  });

  it('is not offered in a campaign that told no story', () => {
    const { campaign } = storyCampaign(() => true);
    expect(lastRoadOpen(campaign, startState(campaign))).toBe(false);
  });
});

describe.each(FINALES.map((s) => [s.id, s] as const))(
  'the finale "%s" (spec 029)',
  (_, finale) => {
    const played = ['one', 'two', 'three', 'four', 'five', 'six']
      .map((seed) =>
        finaleCampaign(undefined, `end:${seed}`, ORDINARY.slice(0, 2), finale),
      )
      .filter(({ campaign, state }) =>
        state.arcEnds.some((e) => finaleAt(campaign, e.arc)),
      );

    it('ends the campaign: nothing comes after it', () => {
      expect(played.length).toBeGreaterThan(1);
      for (const { state } of played) {
        if (state.ending) continue;
        expect(state.pending!.options.map((o) => o.id)).toEqual(['end']);
      }
    });

    it('never goes cold', () => {
      for (const { state } of played)
        expect(state.arcEnds.at(-1)!.ending).not.toBe('cold');
    });

    it('tells its last evening, its own last word and how it all ended', () => {
      for (const { campaign, state } of played) {
        if (state.ending) continue;
        const end = retireThrough(campaign, state);
        expect(end.state.ending).toBe('retired');
        expect(endingWords(end.campaign, end.state)).toMatch(/finale/);
        const { fate, arc } = end.state.arcEnds.at(-1)!;
        expect(storyOf(end.campaign, arc)).toBe(finale);
        for (const locale of LOCALES) {
          const text = chronicleText(
            chronicleOf(end.campaign, end.state, locale, 'classic'),
          );
          expect(text, `${fate}`).not.toMatch(/[{}]|\[\[|\]\]|::/);
          expect(
            epilogueChapters(end.campaign, end.state, locale).map((c) => c.id),
          ).toContain('adversaries');
        }
      }
    });

    it('travels in a link', async () => {
      const { campaign, state } = played.find((p) => !p.state.ending)!;
      const shared = (await decodeCampaignArc(
        await encodeCampaignArc(campaign, state.arc),
      )) as { campaign: Campaign };
      const again = replay(shared.campaign);
      expect(again.arcEnds).toEqual(state.arcEnds);
      expect(again.world).toEqual(state.world);
    });
  },
);
