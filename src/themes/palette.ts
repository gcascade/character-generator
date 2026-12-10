import type { CharacterClass, CharacterRace } from '../types/character';

export type Mode = 'light' | 'dark';

/** Colour tokens per mode, from the validated mock-ups (spec 005). */
export const TOKENS = {
  light: {
    background: '#EFE4CC', // parchment
    paper: '#FBF5E6',
    text: '#2B2118',
    textSecondary: '#5E4D3B',
    primary: '#6B3F1F', // leather brown
    onPrimary: '#FFF8EA',
    accent: '#86590C', // gold, dark enough for text
    divider: '#D8C7A3',
    menu: '#3A2717',
    onMenu: '#F3E6C8',
  },
  dark: {
    background: '#17120D', // candle-lit night
    paper: '#231B14',
    text: '#EEE3CE',
    textSecondary: '#C2B095',
    primary: '#E0B567', // gold
    onPrimary: '#21170D',
    accent: '#E0B567',
    divider: '#4A3B2A',
    menu: '#120E0A',
    onMenu: '#E8D9BB',
  },
} as const satisfies Record<Mode, Record<string, string>>;

export type BadgeColor = { main: string; contrastText: string };

export const RACE: Record<Mode, Record<CharacterRace, string>> = {
  light: {
    Human: '#3E5A7A',
    Elf: '#2F5D3A',
    Dwarf: '#8A3F12',
    Orc: '#4F5B1E',
    Halfling: '#7A4B26',
    Gnome: '#1F6168',
    'Half-elf': '#3D6B4F',
    'Dark elf': '#5A3A78',
    Ashborn: '#9A2E1C',
  },
  dark: {
    Human: '#8DB4DE',
    Elf: '#7FC28E',
    Dwarf: '#E99A63',
    Orc: '#B9C76A',
    Halfling: '#E0B38A',
    Gnome: '#7FD0D6',
    'Half-elf': '#9ED6B0',
    'Dark elf': '#C7A6E8',
    Ashborn: '#F29A7E',
  },
};

export const CLASS: Record<Mode, Record<CharacterClass, string>> = {
  light: {
    Warrior: '#8E2424',
    Mage: '#3B3F8C',
    Rogue: '#3A3A3A',
    Cleric: '#7A5A0C',
    Ranger: '#3F5E2A',
    Paladin: '#2E5482',
    Bard: '#8A2F68',
    Druid: '#4A6420',
    Barbarian: '#8A3A1A',
  },
  dark: {
    Warrior: '#F08A80',
    Mage: '#A9ADF2',
    Rogue: '#C9C9C9',
    Cleric: '#E6C25E',
    Ranger: '#A8CF8A',
    Paladin: '#9CC3F0',
    Bard: '#EFA3D3',
    Druid: '#C6DC7C',
    Barbarian: '#EFA07A',
  },
};

/** Roll outcomes in the campaign (spec 018): badges with `BADGE_TEXT`. */
export const OUTCOME: Record<
  Mode,
  Record<
    'critical-success' | 'success' | 'failure' | 'critical-failure' | 'auto',
    string
  >
> = {
  light: {
    'critical-success': '#6E4F00',
    success: '#2E6B34',
    failure: '#8A4B12',
    'critical-failure': '#9B1C1C',
    auto: '#5E4D3B',
  },
  dark: {
    'critical-success': '#E8C35A',
    success: '#7FC98A',
    failure: '#E8A06A',
    'critical-failure': '#F08A8A',
    auto: '#C2B095',
  },
};

/** Spec 020 stage 6: the play page (game bar, book page, trail, map fog). */
export const CAMPAIGN_UI: Record<
  Mode,
  Record<'bar' | 'onBar' | 'page' | 'onPage' | 'trail' | 'fog', string>
> = {
  light: {
    bar: '#3A2717',
    onBar: '#F3E6C8',
    page: '#FCF8EE',
    onPage: '#2B2118',
    trail: '#6B4A2B',
    fog: '#E9DDC3',
  },
  dark: {
    bar: '#120E0A',
    onBar: '#E8D9BB',
    page: '#2A2119',
    onPage: '#EEE3CE',
    trail: '#C9A46A',
    fog: '#17120D',
  },
};

export const BADGE_TEXT: Record<Mode, string> = {
  light: '#FFFFFF',
  dark: '#17120D',
};

export const raceColor = (race: CharacterRace, mode: Mode): BadgeColor => ({
  main: RACE[mode][race],
  contrastText: BADGE_TEXT[mode],
});

export const classColor = (
  characterClass: CharacterClass,
  mode: Mode,
): BadgeColor => ({
  main: CLASS[mode][characterClass],
  contrastText: BADGE_TEXT[mode],
});

/** Theme key of a race or class: "Dark elf" → "Darkelf" (CSS variables take no spaces). */
export const tokenKey = (value: string) => value.replace(/[^A-Za-z]/g, '');

const byToken = (colors: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(colors).map(([key, color]) => [tokenKey(key), color]),
  );

export const raceTokens = (mode: Mode) => byToken(RACE[mode]);
export const classTokens = (mode: Mode) => byToken(CLASS[mode]);
export const outcomeTokens = (mode: Mode) => byToken(OUTCOME[mode]);

/** sx colour of a roll outcome, e.g. `outcome.criticalsuccess`. */
export const outcomeToken = (outcome: keyof (typeof OUTCOME)['light']) =>
  `outcome.${tokenKey(outcome)}`;

/** sx colour of a race, e.g. `race.Darkelf`. */
export const raceToken = (race: CharacterRace) => `race.${tokenKey(race)}`;

/** sx colour of a class, e.g. `characterClass.Mage`. */
export const classToken = (characterClass: CharacterClass) =>
  `characterClass.${tokenKey(characterClass)}`;
