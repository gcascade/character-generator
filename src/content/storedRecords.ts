import { z } from 'zod';
import type { ArenaSetup, Match } from '../types/arena';
import { summarize } from './arena';

/** Arena results of saved characters (spec 014 FR-008). */
export const RECORDS_KEY = 'arenaRecords';

/** Matches remembered as counted, so that a replay never counts twice. */
const MAX_COUNTED = 500;

export type ArenaRecord = { matches: number; wins: number; defeats: number };

export type ArenaRecords = {
  records: Record<string, ArenaRecord>;
  counted: string[];
};

const count = z.number().int().min(0).max(1_000_000);

const recordsSchema = z.object({
  version: z.literal(1),
  records: z.record(
    z.string().max(220),
    z.object({ matches: count, wins: count, defeats: count }),
  ),
  counted: z.array(z.string().max(4000)).max(MAX_COUNTED),
});

export const emptyRecords = (): ArenaRecords => ({ records: {}, counted: [] });

export const parseStoredRecords = (raw: string | null): ArenaRecords => {
  if (!raw) return emptyRecords();
  try {
    const parsed = recordsSchema.safeParse(JSON.parse(raw));
    return parsed.success
      ? { records: parsed.data.records, counted: parsed.data.counted }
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
  if (!saved.length) return current;
  const { winners } = summarize(setup, match);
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
  };
};
