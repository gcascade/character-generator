import { z } from 'zod';
import {
  MAX_TOURNAMENT,
  MIN_TOURNAMENT,
  type ArenaSetup,
} from '../types/arena';
import { ARENA } from './data';
import { VOICE_CHOICES, type VoiceChoice } from './storedPlayback';

/** A choice drawn from the seed for each match. */
export const RANDOM = 'random';

/**
 * How an arena is set up, apart from its roster (maintainer feedback): arena,
 * season (an id, `random` or none), single match or tournament, narrator.
 */
export type ArenaConfig = {
  theme?: string;
  season?: string;
  /** Two or more for a tournament. */
  matches?: number;
  voice: VoiceChoice;
};

export type Preset = { id: string; name?: string; config: ArenaConfig };

/** Ready-made setups; their names are `arena.preset.<id>` in ui.json. */
export const PRESETS: Preset[] = [
  { id: 'classic', config: { voice: 'classic' } },
  {
    id: 'surprise',
    config: { theme: RANDOM, season: RANDOM, voice: RANDOM },
  },
  {
    id: 'grand-tournament',
    config: { theme: RANDOM, season: RANDOM, matches: 5, voice: 'epic' },
  },
  {
    id: 'werewolf-night',
    config: { theme: 'jungle', season: 'fullmoon', voice: 'epic' },
  },
  {
    id: 'long-winter',
    config: { theme: 'frozen', season: 'eclipse', voice: 'classic' },
  },
];

/** The configuration of a setup, with the narrator's voice. */
export const configOf = (
  setup: ArenaSetup,
  voice: VoiceChoice,
): ArenaConfig => {
  const theme =
    setup.randomTheme || setup.tournament?.randomArena ? RANDOM : setup.theme;
  const season = setup.randomSeason ? RANDOM : setup.season;
  return {
    ...(theme && { theme }),
    ...(season && { season }),
    ...(setup.tournament && { matches: setup.tournament.matches }),
    voice,
  };
};

/** The setup with this configuration (the roster stays, the match starts again). */
export const withConfig = (
  setup: ArenaSetup,
  config: ArenaConfig,
): ArenaSetup => {
  const next: ArenaSetup = { ...setup, shownRounds: 0 };
  delete next.theme;
  delete next.season;
  delete next.randomTheme;
  delete next.randomSeason;
  delete next.tournament;
  if (config.theme === RANDOM) next.randomTheme = true;
  else if (config.theme) next.theme = config.theme;
  if (config.season === RANDOM) next.randomSeason = true;
  else if (config.season) next.season = config.season;
  if (config.matches) next.tournament = { matches: config.matches, current: 0 };
  return next;
};

export const sameConfig = (a: ArenaConfig, b: ArenaConfig) =>
  a.theme === b.theme &&
  a.season === b.season &&
  a.matches === b.matches &&
  a.voice === b.voice;

// --- Saved presets ------------------------------------------------------------

export const PRESETS_KEY = 'arenaPresets';
export const MAX_PRESETS = 20;

const choice = (ids: string[]) =>
  z
    .enum([RANDOM, ...ids] as [string, ...string[]])
    .optional()
    .catch(undefined);

const presetSchema = z.object({
  id: z.string().min(1).max(60),
  name: z.string().trim().min(1).max(60),
  config: z.object({
    theme: choice(ARENA.themes.map((t) => t.id)),
    season: choice(ARENA.seasons.map((s) => s.id)),
    matches: z
      .number()
      .int()
      .min(MIN_TOURNAMENT)
      .max(MAX_TOURNAMENT)
      .optional()
      .catch(undefined),
    voice: z.enum(VOICE_CHOICES).catch(RANDOM),
  }),
});

const presetsSchema = z.object({
  version: z.literal(1),
  presets: z.array(z.unknown()).max(MAX_PRESETS),
});

/** Saved presets; unreadable ones are dropped one by one. */
export const parseStoredPresets = (raw: string | null): Preset[] => {
  if (!raw) return [];
  try {
    const parsed = presetsSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return [];
    return parsed.data.presets.flatMap((p) => {
      const preset = presetSchema.safeParse(p);
      if (!preset.success) return [];
      const { theme, season, matches, voice } = preset.data.config;
      return [
        {
          id: preset.data.id,
          name: preset.data.name,
          config: {
            ...(theme && { theme }),
            ...(season && { season }),
            ...(matches && { matches }),
            voice,
          },
        },
      ];
    });
  } catch {
    return [];
  }
};

export const savePresets = (presets: Preset[]) => {
  try {
    localStorage.setItem(
      PRESETS_KEY,
      JSON.stringify({ version: 1, presets: presets.slice(0, MAX_PRESETS) }),
    );
  } catch {
    // Storage full or disabled: presets only live for the session.
  }
};
