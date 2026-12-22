import {
  finishedCampaign,
  handCampaign,
} from '../../test/stubs/Campaign.stubs';
import { translate } from '../i18n';
import type { Campaign, CampaignState } from '../types/campaign';
import { arcEndingKey, endingWords } from './campaignBook';
import { chronicleOf } from './campaignChronicle';
import { CAMPAIGN } from './data';

const { campaign, state } = finishedCampaign(8);
const ended = (over: Partial<CampaignState>): CampaignState => ({
  ...state,
  ...over,
});
const words = (s: CampaignState, c: Campaign = campaign) =>
  endingWords(c, s).replace('campaign.book.end.', '');

describe('how a finished campaign ended, in words (spec 026 stage 3)', () => {
  it('follows how the last arc ended when the company parted', () => {
    const last = (ending?: CampaignState['endings'][number]) =>
      words(ended({ arc: 0, endings: ending ? [ending] : [] }));
    expect(last()).toBe('unfinished');
    expect(last('victory')).toBe('victory');
    expect(last('bittersweet')).toBe('bitter');
    for (const e of ['defeat', 'late', 'forestalled'] as const)
      expect(last(e)).toBe('defeat');
    for (const e of ['cold', 'escape'] as const)
      expect(last(e)).toBe('escapedLast');
    expect(words(ended({ ending: 'gameover' }))).toBe('fallen');
  });

  it('names the mastermind only when the company faced them', () => {
    const hand = CAMPAIGN.villains.find((v) => v.hand)!;
    const final: Campaign = {
      ...campaign,
      arcs: [{ ...campaign.arcs[0], villainId: hand.id }],
    };
    const faced = (ending: CampaignState['endings'][number], fate?: string) =>
      words(
        ended({
          endings: [ending],
          arcEnds: [{ arc: 0, ending, fate }] as CampaignState['arcEnds'],
        }),
        final,
      );
    expect(faced('victory', 'slain')).toBe('overthrown');
    expect(faced('bittersweet', 'bargained')).toBe('escaped');
    expect(faced('defeat')).toBe('triumphant');
    // Parted on the way there, or lost there.
    expect(words(ended({ endings: [], arcEnds: [] }), final)).toBe(
      'unfinished',
    );
    expect(
      words(ended({ ending: 'gameover', endings: [], arcEnds: [] }), final),
    ).toBe('triumphant');
    // Known by their traces only: an ordinary ending.
    const known = handCampaign(true);
    expect(
      words({ ...known.state, ending: 'retired' }, known.campaign),
    ).not.toMatch(/overthrown|escaped$|triumphant/);
  });

  it('tells an arc left on the way, or cut short', () => {
    expect(arcEndingKey(ended({ endings: ['victory'] }), 0)).toMatch(
      /^arcEnd\.title\.victory/,
    );
    expect(arcEndingKey(ended({ endings: [] }), 0)).toBe(
      'campaign.book.arc.unfinished',
    );
    expect(arcEndingKey(ended({ endings: [], ending: 'gameover' }), 0)).toBe(
      'campaign.book.arc.fallen',
    );
  });

  it('is on the exported chronicle, with the last act and the epilogue', () => {
    for (const locale of ['en', 'fr'] as const) {
      const c = chronicleOf(campaign, state, locale);
      expect(c.subtitle).toBe(translate(locale, endingWords(campaign, state)));
      expect(c.lastAct?.lines.length).toBeGreaterThan(0);
      expect(c.epilogue.length).toBeGreaterThan(0);
    }
  });
});
