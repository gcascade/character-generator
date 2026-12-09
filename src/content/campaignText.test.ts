/** Campaign texts (maintainer feedback): company names, item descriptions. */
import {
  playedCampaign,
  travelledCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { Outcome } from '../types/campaign';
import { isClimax, situationById } from './campaign';
import {
  companyNameOf,
  exitLine,
  exitOf,
  itemDescription,
  leavingLine,
  placeAt,
  sceneEnded,
  settingLine,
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

  it('describes items without their arena numbers', () => {
    expect(itemDescription('item-sword', 'en')).toBe('A trusty blade.');
    expect(itemDescription('item-sword', 'fr')).not.toMatch(/\(/);
  });
});

describe('campaign texts, stage 3 (spec 020): exits, leavings, settings', () => {
  const { campaign, state } = travelledCampaign(3, 'texts');

  it('uses an option’s own exit line first', () => {
    const situations = CAMPAIGN_TEXTS.en.situations;
    const [id, texts] = Object.entries(situations).find(
      ([, t]) =>
        t.exits && Object.values(t.exits).some((v) => typeof v === 'object'),
    )!;
    const [option, own] = Object.entries(texts.exits!).find(
      ([, v]) => typeof v === 'object',
    ) as [string, Partial<Record<Outcome, string>>];
    const outcome = (Object.keys(own) as Outcome[])[0];
    expect(exitLine(id, option, outcome, 'en')).toBe(own[outcome]);
    expect(exitLine(id, 'no-such-option', 'success', 'en')).toBe(
      texts.exits!.success,
    );
  });

  it('tells exits and leavings only where a scene ends, never after a climax', () => {
    let told = 0;
    state.history.forEach((entry, index) => {
      const exit = exitOf(state, campaign, index, 'en');
      const leaving = leavingLine(campaign, state, index, 'en');
      if (!sceneEnded(state, index)) {
        expect(exit).toBeUndefined();
        expect(leaving).toBeUndefined();
        return;
      }
      const situation = situationById(entry.situationId!)!;
      if (isClimax(situation)) {
        expect(exit).toBeUndefined();
        expect(leaving).toBeUndefined();
        return;
      }
      if (leaving) told += 1;
      expect(leaving ?? '').not.toMatch(/[{}]/);
      expect(exit ?? '').not.toMatch(/[{}]/);
      expect(leavingLine(campaign, state, index, 'en')).toBe(leaving);
      expect(exitOf(state, campaign, index, 'fr')).toBe(
        exitOf(state, campaign, index, 'fr'),
      );
    });
    expect(told).toBeGreaterThan(3);
  });

  it('finds where the company stood at each entry', () => {
    expect(placeAt(state, state.history.length)).toEqual(state.place);
    state.history.forEach((entry, index) => {
      if (entry.kind === 'crossroads' && entry.place) {
        expect(placeAt(state, index + 1)).toEqual(entry.place);
      }
    });
    const { campaign: c, state: s } = travelledCampaign(1, 'here');
    expect(c.arcs.length).toBeGreaterThan(0);
    expect(placeAt(s, 0)).toEqual(s.trail[0].place);
  });

  it('names the sky in the setting line', () => {
    const place = state.place;
    expect(settingLine(undefined, place, 'en')).toBeUndefined();
    const line = settingLine(
      { time: 'night', weather: 'fog' },
      place,
      'en',
      'k',
    )!;
    expect(line).toMatch(/night|dark|fog|mist|stars|moon/i);
    expect(line).not.toMatch(/[{}]/);
    expect(
      settingLine({ time: 'night', weather: 'fog' }, place, 'en', 'k'),
    ).toBe(line);
  });
});
