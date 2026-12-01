import { z } from 'zod';
import type { ArenaSetup, Match } from '../types/arena';
import { summarize } from './arena';
import { ARENA } from './data';

/** Arena results of saved characters (spec 014 FR-008). */
export const RECORDS_KEY = 'arenaRecords';

/** Matches remembered as counted, so that a replay never counts twice. */
const MAX_COUNTED = 500;

export type ArenaRecord = { matches: number; wins: number; defeats: number };

/** What eliminations came from, for the statistics (maintainer feedback). */
export const KILL_CAUSES = [
  'fights',
  'magic',
  'hazards',
  'beasts',
  'hunger',
  'other',
] as const;
export type KillCause = (typeof KILL_CAUSES)[number];

/** Statistics over all one's finished matches. */
export type ArenaStats = {
  matches: number;
  /** Contestants who took part, and who won, by class and by race. */
  plays: Record<string, number>;
  wins: Record<string, number>;
  kills: Partial<Record<KillCause, number>>;
};

export type ArenaRecords = {
  records: Record<string, ArenaRecord>;
  counted: string[];
  stats: ArenaStats;
};

const emptyStats = (): ArenaStats => ({
  matches: 0,
  plays: {},
  wins: {},
  kills: {},
});

const FIGHTING = [
  'fight',
  'ambush',
  'finish',
  'finale',
  'revenge',
  'melee',
  'gang',
  'betray',
  'rampage',
  'protect',
  'sacrifice',
  'arrival',
  'relic-steal',
  'social',
];

/** The cause of eliminations in an event. */
export const killCause = (eventId: string): KillCause => {
  const kind = ARENA.events.find((k) => k.id === eventId);
  if (!kind) return 'other';
  if (kind.skill === 'magic') return 'magic';
  if (FIGHTING.includes(kind.type)) return 'fights';
  if (['hazard', 'arena', 'group-hazard'].includes(kind.type)) return 'hazards';
  if (
    ['beast', 'tame', 'companion-attack', 'stray-revenge', 'monster'].includes(
      kind.type,
    )
  )
    return 'beasts';
  if (kind.type === 'hunger') return 'hunger';
  return 'other';
};

const count = z.number().int().min(0).max(1_000_000);

const recordsSchema = z.object({
  version: z.literal(1),
  records: z.record(
    z.string().max(220),
    z.object({ matches: count, wins: count, defeats: count }),
  ),
  counted: z.array(z.string().max(4000)).max(MAX_COUNTED),
  stats: z
    .object({
      matches: count,
      plays: z.record(z.string().max(60), count),
      wins: z.record(z.string().max(60), count),
      kills: z.partialRecord(z.enum(KILL_CAUSES), count),
    })
    .catch(emptyStats),
});

export const emptyRecords = (): ArenaRecords => ({
  records: {},
  counted: [],
  stats: emptyStats(),
});

export const parseStoredRecords = (raw: string | null): ArenaRecords => {
  if (!raw) return emptyRecords();
  try {
    const parsed = recordsSchema.safeParse(JSON.parse(raw));
    return parsed.success
      ? {
          records: parsed.data.records,
          counted: parsed.data.counted,
          stats: parsed.data.stats,
        }
      : emptyRecords();
  } catch {
    return emptyRecords();
  }
};

export const saveRecords = (records: ArenaRecords) => {
  try {
    localStorage.setItem(
      RECORDS_KEY,
      JSON.stringify({ version: 1, ...records }),
    );
  } catch {
    // Storage full or blocked: the record simply won't be kept.
  }
};

/** A match is the same when its seed and its roster are. */
export const matchKey = (setup: ArenaSetup) =>
  [
    setup.seed,
    ...setup.contestants.map(
      (c) =>
        `${c.id}:${c.sourceId ?? ''}:${c.perks.join('+')}:${c.items.join('+')}`,
    ),
  ].join('|');

/** Adds a finished match to the records of the saved characters in it, once. */
export const addMatch = (
  current: ArenaRecords,
  setup: ArenaSetup,
  match: Match,
): ArenaRecords => {
  const key = matchKey(setup);
  if (current.counted.includes(key)) return current;
  const saved = setup.contestants.filter((c) => c.sourceId);
  const { winners } = summarize(setup, match);
  // Statistics over every finished match, saved characters or not.
  const stats: ArenaStats = {
    matches: current.stats.matches + 1,
    plays: { ...current.stats.plays },
    wins: { ...current.stats.wins },
    kills: { ...current.stats.kills },
  };
  const bump = (map: Record<string, number>, key: string) =>
    (map[key] = (map[key] ?? 0) + 1);
  for (const c of setup.contestants) {
    const { characterClass, race } = c.character;
    bump(stats.plays, `class.${characterClass}`);
    bump(stats.plays, `race.${race}`);
    if (winners.includes(c.id)) {
      bump(stats.wins, `class.${characterClass}`);
      bump(stats.wins, `race.${race}`);
    }
  }
  for (const e of match.rounds.flatMap((r) => r.events)) {
    for (let k = 0; k < e.defeated.length; k++) {
      const cause = killCause(e.eventId);
      stats.kills[cause] = (stats.kills[cause] ?? 0) + 1;
    }
  }
  const records = { ...current.records };
  for (const c of saved) {
    const before = records[c.sourceId!] ?? { matches: 0, wins: 0, defeats: 0 };
    records[c.sourceId!] = {
      matches: before.matches + 1,
      wins: before.wins + (winners.includes(c.id) ? 1 : 0),
      defeats: before.defeats + match.fighters[c.id].defeats,
    };
  }
  return {
    records,
    counted: [...current.counted, key].slice(-MAX_COUNTED),
    stats,
  };
};

/** Titles earned in the arena (maintainer feedback: heritage), from the record. */
export const TITLES = [
  { id: 'crown', test: (r: ArenaRecord) => r.wins >= 1 && r.wins < 3 },
  { id: 'triple-crown', test: (r: ArenaRecord) => r.wins >= 3 && r.wins < 10 },
  { id: 'legend', test: (r: ArenaRecord) => r.wins >= 10 },
  { id: 'terror', test: (r: ArenaRecord) => r.defeats >= 10 },
  { id: 'regular', test: (r: ArenaRecord) => r.matches >= 10 },
] as const;

export const titlesOf = (record?: ArenaRecord) =>
  record ? TITLES.filter((t) => t.test(record)).map((t) => t.id) : [];
