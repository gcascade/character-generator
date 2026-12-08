/** Campaign texts (maintainer feedback): company names, risk words, skill words, item descriptions. */
import { playedCampaign } from '../../test/stubs/Campaign.stubs';
import {
  companyNameOf,
  itemDescription,
  riskOf,
  skillLevelOf,
} from './campaignText';
import { CAMPAIGN_TEXTS } from './data';

describe('campaign texts', () => {
  const { campaign } = playedCampaign();

  it('draws a company name from the seed, the same in every locale', () => {
    const en = companyNameOf(campaign, 'en');
    const fr = companyNameOf(campaign, 'fr');
    expect(CAMPAIGN_TEXTS.en.companyNames).toContain(en);
    expect(CAMPAIGN_TEXTS.en.companyNames.indexOf(en)).toBe(
      CAMPAIGN_TEXTS.fr.companyNames.indexOf(fr),
    );
    expect(companyNameOf({ ...campaign }, 'en')).toBe(en);
    expect(companyNameOf({ ...campaign, name: '  Mine ' }, 'fr')).toBe('Mine');
    expect(CAMPAIGN_TEXTS.fr.companyNames).toHaveLength(
      CAMPAIGN_TEXTS.en.companyNames.length,
    );
  });

  it('tells chances and skills in words', () => {
    expect([90, 75, 74, 50, 49, 30, 29, 10].map(riskOf)).toEqual([
      'favourable',
      'favourable',
      'uncertain',
      'uncertain',
      'risky',
      'risky',
      'desperate',
      'desperate',
    ]);
    expect([5, 25, 45, 65, 80, 95].map(skillLevelOf)).toEqual([
      'poor',
      'fair',
      'good',
      'strong',
      'superb',
      'superb',
    ]);
  });

  it('describes items without their arena numbers', () => {
    expect(itemDescription('item-sword', 'en')).toBe('A trusty blade.');
    expect(itemDescription('item-sword', 'fr')).not.toMatch(/\(/);
  });
});
