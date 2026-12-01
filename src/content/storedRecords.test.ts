import { arenaSetup } from '@Test/stubs/Arena.stubs';
import { simulate, summarize } from './arena';
import {
  addMatch,
  emptyRecords,
  parseStoredRecords,
  titlesOf,
} from './storedRecords';

const saved = {
  ...arenaSetup,
  contestants: arenaSetup.contestants.map((c) => ({
    ...c,
    sourceId: `saved-${c.id}`,
  })),
};

describe('arena records (spec 014 FR-008)', () => {
  it('counts a finished match for every saved character, once', () => {
    const match = simulate(saved);
    const { winners } = summarize(saved, match);
    const once = addMatch(emptyRecords(), saved, match);
    for (const c of saved.contestants) {
      expect(once.records[c.sourceId]).toEqual({
        matches: 1,
        wins: winners.includes(c.id) ? 1 : 0,
        defeats: match.fighters[c.id].defeats,
      });
    }
    // Watching the same match again changes nothing.
    expect(addMatch(once, { ...saved, shownRounds: 3 }, match)).toBe(once);
    // A new draw is a new match.
    const other = { ...saved, seed: 'another' };
    const twice = addMatch(once, other, simulate(other));
    expect(twice.records['saved-korvus'].matches).toBe(2);
  });

  it('keeps no record for unsaved contestants, but counts the match in the statistics', () => {
    const match = simulate(arenaSetup);
    const next = addMatch(emptyRecords(), arenaSetup, match);
    expect(next.records).toEqual({});
    expect(next.stats.matches).toBe(1);
    const plays = Object.entries(next.stats.plays)
      .filter(([k]) => k.startsWith('class.'))
      .reduce((n, [, v]) => n + v, 0);
    expect(plays).toBe(arenaSetup.contestants.length);
    const kills = Object.values(next.stats.kills).reduce((n, v) => n + v, 0);
    const defeated = match.rounds
      .flatMap((r) => r.events)
      .reduce((n, e) => n + e.defeated.length, 0);
    expect(kills).toBe(defeated);
  });

  it('reads stored records, and starts afresh from anything unreadable', () => {
    const records = addMatch(emptyRecords(), saved, simulate(saved));
    expect(
      parseStoredRecords(JSON.stringify({ version: 1, ...records })),
    ).toEqual(records);
    expect(parseStoredRecords('{oops')).toEqual(emptyRecords());
    expect(parseStoredRecords(JSON.stringify({ version: 2 }))).toEqual(
      emptyRecords(),
    );
  });

  it('gives titles from the record (heritage)', () => {
    expect(titlesOf()).toEqual([]);
    expect(titlesOf({ matches: 1, wins: 1, defeats: 2 })).toEqual(['crown']);
    expect(titlesOf({ matches: 12, wins: 4, defeats: 15 })).toEqual([
      'triple-crown',
      'terror',
      'regular',
    ]);
    expect(titlesOf({ matches: 30, wins: 10, defeats: 3 })).toEqual([
      'legend',
      'regular',
    ]);
  });
});
