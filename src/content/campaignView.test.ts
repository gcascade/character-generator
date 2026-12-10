import {
  clueCampaign,
  marksCampaign,
  playedCampaign,
} from '../../test/stubs/Campaign.stubs';
import { translate, type MessageKey } from '../i18n';
import {
  conditionsOf,
  daysWord,
  isQuiet,
  keyOf,
  keyedOptions,
  newsOf,
  previousScene,
  reputationWord,
} from './campaignView';

describe('campaign view helpers (spec 020 stage 6)', () => {
  it.each(['en', 'fr'] as const)(
    'says reputations and days in words, never digits (%s)',
    (locale) => {
      const t = (key: MessageKey) => translate(locale, key);
      for (let value = -5; value <= 5; value++) {
        const word = t(reputationWord(value));
        expect(word).not.toMatch(/\d/);
        expect(word).not.toBe(reputationWord(value));
      }
      for (let days = 1; days <= 20; days++) {
        expect(daysWord(days, t)).not.toMatch(/\d/);
      }
      expect(daysWord(2, t)).toBe(locale === 'en' ? 'two days' : 'deux jours');
    },
  );

  it('clamps the reputation to its words', () => {
    expect(reputationWord(-5)).toBe('campaign.reputation.word.-3');
    expect(reputationWord(5)).toBe('campaign.reputation.word.3');
    expect(reputationWord(0)).toBe('campaign.reputation.word.0');
  });

  it('folds the scene before the outcome to its place and text', () => {
    const { campaign, state } = playedCampaign(2);
    const previous = previousScene(campaign, state, 'en');
    expect(previous?.place).toBeTruthy();
    expect(previous?.text.length).toBeGreaterThan(10);
  });

  it('has no scene before the first one', () => {
    const { campaign, state } = playedCampaign(0);
    expect(previousScene(campaign, state, 'en')).toBeUndefined();
  });

  it('lists conditions in a fixed order', () => {
    const { state } = marksCampaign('injury');
    const copy = structuredClone(state);
    const [first] = copy.order;
    copy.members[first].hunger = 2;
    copy.members[first].fatigue = 1;
    copy.members[first].wounds = ['leg'];
    expect(conditionsOf(copy, first)).toEqual([
      'wound',
      'fatigue',
      'injury',
      'hunger',
    ]);
    expect(conditionsOf(copy, 'nobody')).toEqual([]);
  });

  it('finds nothing new between identical states', () => {
    const { state } = playedCampaign(2);
    expect(isQuiet(newsOf(state, structuredClone(state)))).toBe(true);
  });

  it('finds each change', () => {
    const { state } = playedCampaign(2);
    const after = structuredClone(state);
    const [first, second] = after.order;
    after.gold += 5;
    after.supplies -= 1;
    after.reputation -= 1;
    after.members[first].wounds.push('arm');
    after.members[second].status = 'away';
    after.marks.debts.push({
      creditor: 'creditor:hesper',
      size: 'small',
      arc: 0,
      state: 'open',
    });
    const news = newsOf(state, after);
    expect(news).toMatchObject({
      gold: 'up',
      supplies: 'down',
      reputation: 'down',
      hurt: [first],
      members: true,
      leads: true,
    });
  });

  it('finds a new clue', () => {
    const before = clueCampaign('none').state;
    const after = structuredClone(before);
    after.clues = [...after.clues, 'weakness'];
    expect(newsOf(before, after).clues).toEqual(['weakness']);
  });
});

describe('keys of the options (spec 020 stage 6)', () => {
  it('numbers the available options in display order', () => {
    const options = [
      { index: 0, available: true },
      { index: 1, available: false },
      { index: 2, available: true },
    ];
    expect(keyedOptions(options).map((o) => o.index)).toEqual([0, 2]);
    expect(keyOf(options, options[2])).toBe('2');
    expect(keyOf(options, options[1])).toBeUndefined();
  });
});
