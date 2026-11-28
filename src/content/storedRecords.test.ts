import { arenaSetup } from '@Test/stubs/Arena.stubs';
import { simulate, summarize } from './arena';
import { addMatch, emptyRecords, parseStoredRecords } from './storedRecords';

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

  it('ignores contestants who are not saved characters', () => {
    expect(addMatch(emptyRecords(), arenaSetup, simulate(arenaSetup))).toEqual(
      emptyRecords(),
    );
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
});
