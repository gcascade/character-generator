import { CharacterClasses, CharacterRaces } from '../types/character';
import { contrastRatio } from './contrast';
import {
  BADGE_TEXT,
  CAMPAIGN_UI,
  classColor,
  type Mode,
  OUTCOME,
  raceColor,
  TOKENS,
} from './palette';

const AA = 4.5;

describe.each(['light', 'dark'] as Mode[])('%s palette (WCAG AA)', (mode) => {
  const t = TOKENS[mode];

  it.each([
    ['text on paper', t.text, t.paper],
    ['text on background', t.text, t.background],
    ['secondary text on paper', t.textSecondary, t.paper],
    ['secondary text on background', t.textSecondary, t.background],
    ['accent on paper', t.accent, t.paper],
    ['primary on paper', t.primary, t.paper],
    ['primary on background', t.primary, t.background],
    ['button text on primary', t.onPrimary, t.primary],
    ['menu text', t.onMenu, t.menu],
    // Spec 020 stage 6: the play page.
    ['game bar text', CAMPAIGN_UI[mode].onBar, CAMPAIGN_UI[mode].bar],
    ['book page text', CAMPAIGN_UI[mode].onPage, CAMPAIGN_UI[mode].page],
    ['secondary text on the page', t.textSecondary, CAMPAIGN_UI[mode].page],
    ['primary on the page', t.primary, CAMPAIGN_UI[mode].page],
    ['text on the fog', t.text, CAMPAIGN_UI[mode].fog],
  ])('%s', (_, foreground, background) => {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(AA);
  });

  it.each(Object.values(CharacterRaces))('%s badge', (race) => {
    const { main, contrastText } = raceColor(race, mode);
    expect(contrastRatio(contrastText, main)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(main, t.paper)).toBeGreaterThanOrEqual(3);
  });

  it.each(Object.values(CharacterClasses))('%s badge', (characterClass) => {
    const { main, contrastText } = classColor(characterClass, mode);
    expect(contrastRatio(contrastText, main)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(main, t.paper)).toBeGreaterThanOrEqual(3);
  });

  it('draws the trail where it can be seen', () => {
    expect(
      contrastRatio(CAMPAIGN_UI[mode].trail, t.background),
    ).toBeGreaterThanOrEqual(3);
  });

  it.each(Object.keys(OUTCOME[mode]))('%s outcome badge', (outcome) => {
    const main = OUTCOME[mode][outcome as keyof (typeof OUTCOME)['light']];
    expect(contrastRatio(BADGE_TEXT[mode], main)).toBeGreaterThanOrEqual(AA);
    expect(contrastRatio(main, t.paper)).toBeGreaterThanOrEqual(3);
  });
});
