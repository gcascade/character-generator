import {
  addCharacter,
  addParty,
  addRandom,
  canStart,
  contestantSkills,
  emptySetup,
  fillRoster,
  isAnnouncement,
  matchSetup,
  MAX_CONTESTANTS,
  MONSTER_PERIODS,
  playedSetup,
  randomLoadouts,
  removeContestant,
  roundLimit,
  setItems,
  setPerks,
  simulate,
  summarize,
  tournamentMatch,
  tournamentStandings,
} from './arena';
import { renderEvent } from './arenaText';
import { ARENA } from './data';
import { generateRandomCharacter } from './generate';
import { generateParty } from './party';
import { assignRoles } from './partyDepth';
import {
  CharacterClasses,
  type CharacterAlignment,
  type CharacterClass,
} from '../types/character';
import type { Party } from '../types/party';
import { createRandom } from './random';

/**
 * A roster drawn entirely from a seed (character generation uses Math.random),
 * so that counts over many matches are the same on every run.
 */
const seededRoster = (
  target: number,
  shape: Parameters<typeof fillRoster>[2],
  locale: 'en' | 'fr',
  seed: string,
) => {
  const random = createRandom(seed);
  const spy = vi.spyOn(Math, 'random').mockImplementation(() => random.next());
  // Contestant ids seed their skills: draw them from the seed too.
  const ids = vi
    .spyOn(crypto, 'getRandomValues')
    .mockImplementation((array) => {
      const bytes = new Uint8Array(array.buffer);
      for (let i = 0; i < bytes.length; i++) bytes[i] = random.int(256);
      return array;
    });
  try {
    return fillRoster(emptySetup(), target, shape, locale, createRandom(seed));
  } finally {
    spy.mockRestore();
    ids.mockRestore();
  }
};

// Hundreds of simulated matches per test: slower on CI runners than locally.
vi.setConfig({ testTimeout: 60_000 });

describe('arena roster (spec 012 US1)', () => {
  it('adds solo contestants, never the same saved character twice', () => {
    const saved = { ...generateRandomCharacter(), id: 'saved-1' };
    let setup = addCharacter(emptySetup(), saved);
    setup = addCharacter(setup, saved);
    expect(setup.contestants).toHaveLength(1);
    expect(setup.contestants[0].character.id).toBeUndefined();
    expect(setup.sides).toEqual([
      { id: setup.contestants[0].sideId, kind: 'solo', ties: [] },
    ]);
  });

  it('adds a party as one team with its roles and ties', () => {
    const party = generateParty({ size: 4 });
    const setup = addParty(emptySetup(), party, 'en');
    expect(setup.sides).toHaveLength(1);
    const [side] = setup.sides;
    expect(side.kind).toBe('team');
    expect(side.name).toBeTruthy();
    expect(setup.contestants.every((c) => c.sideId === side.id)).toBe(true);
    expect(setup.contestants.map((c) => c.role)).toEqual(
      party.members.map((m) => m.role),
    );
    const ids = setup.contestants.map((c) => c.id);
    for (const tie of side.ties) {
      expect(ids).toContain(tie.from);
      expect(ids).toContain(tie.to);
    }
    expect(side.ties).toHaveLength(party.ties?.length ?? 0);
    expect(addParty(setup, party, 'en')).toBe(setup);
  });

  it('stops at 48 contestants', () => {
    const setup = addRandom(emptySetup(), 60);
    expect(setup.contestants).toHaveLength(MAX_CONTESTANTS);
    expect(addRandom(setup, 1)).toBe(setup);
  });

  it('turns a team of one into a solo and drops empty sides', () => {
    const party = generateParty({ size: 2 });
    let setup = addParty(emptySetup(), party, 'en');
    setup = removeContestant(setup, setup.contestants[0].id);
    expect(setup.sides[0].kind).toBe('solo');
    expect(setup.sides[0].ties).toEqual([]);
    setup = removeContestant(setup, setup.contestants[0].id);
    expect(setup.sides).toEqual([]);
  });

  it('needs two sides to start', () => {
    const team = addParty(emptySetup(), generateParty({ size: 3 }), 'en');
    expect(canStart(team)).toEqual({ ok: false, reason: 'too-few-sides' });
    expect(canStart(addRandom(team, 1))).toEqual({ ok: true });
  });

  it('rolls skills from the seed and the contestant only', () => {
    const setup = addRandom(emptySetup(), 2);
    const [first, second] = setup.contestants;
    const before = contestantSkills(setup, first.id);
    const more = addRandom(removeContestant(setup, second.id), 5);
    expect(contestantSkills(more, first.id)).toEqual(before);
    expect(contestantSkills({ ...setup, seed: 'other' }, first.id)).not.toEqual(
      before,
    );
  });

  it('keeps one known perk and one known flaw, and three items', () => {
    const setup = addRandom(emptySetup(), 1);
    const id = setup.contestants[0].id;
    const withPerks = setPerks(setup, id, [
      'perk-lucky',
      'perk-lucky',
      'perk-unknown',
      'perk-brute',
      'flaw-clumsy',
      'flaw-loud',
    ]);
    expect(withPerks.contestants[0].perks).toEqual([
      'perk-lucky',
      'flaw-clumsy',
    ]);
    expect(
      setPerks(setup, id, ['flaw-loud', 'perk-tough']).contestants[0].perks,
    ).toEqual(['perk-tough', 'flaw-loud']);
    const withItems = setItems(setup, id, [
      'item-sword',
      'item-bow',
      'item-rope',
      'item-map',
    ]);
    expect(withItems.contestants[0].items).toEqual([
      'item-sword',
      'item-bow',
      'item-rope',
    ]);
    // Against no perk at all: a random contestant may enter with its weakness's flaw (spec 017).
    expect(contestantSkills(setPerks(setup, id, ['perk-tough']), id).hp).toBe(
      contestantSkills(setPerks(setup, id, []), id).hp + 8,
    );
  });

  it('draws random loadouts within the limits', () => {
    const setup = randomLoadouts(
      addRandom(emptySetup(), 10),
      createRandom('l'),
    );
    const flaw = (p: string) => !!ARENA.perks.find((d) => d.id === p)?.flaw;
    for (const c of setup.contestants) {
      expect(c.perks.map(flaw)).toEqual([false, true]);
      expect(c.items.length).toBeGreaterThanOrEqual(1);
      expect(c.items.length).toBeLessThanOrEqual(3);
    }
  });
});

describe('arena match (spec 012 US2)', () => {
  const rosterOf = (n: number, seed: string) => ({
    ...randomLoadouts(addRandom(emptySetup(), n), createRandom(seed)),
    seed,
  });

  // 1,000 matches in four parts, so that no single test runs too long on CI.
  it.each([0, 250, 500, 750])(
    'ends with exactly one side standing, within the round limit, in 1,000 matches (SC-003), from match %i',
    (from) => {
      for (let i = from; i < from + 250; i++) {
        const n = 2 + (i % 47);
        const setup = rosterOf(n, `m${i}`);
        const match = simulate(setup);
        const standing = Object.values(match.fighters).filter(
          (f) => f.standing,
        );
        const sides = new Set(standing.map((f) => f.sideId));
        // A decree (spec 013) may end the match with other sides still standing.
        const decreed = match.rounds
          .at(-1)!
          .events.some((e) => e.eventId.startsWith('announce-decree-won'));
        if (decreed) {
          expect(sides).toContain(match.winnerSideId);
          if (match.shared) expect(sides.size).toBeGreaterThan(1);
        } else {
          expect(sides.size).toBe(1);
          expect(standing[0].sideId).toBe(match.winnerSideId);
        }
        expect(match.rounds.length).toBeLessThanOrEqual(
          roundLimit(setup.contestants.length) + 1,
        );
        const alive = new Set(setup.contestants.map((c) => c.id));
        match.rounds.forEach((round, index) => {
          // The narrator's lines are not events: they act for nobody.
          const told = round.events.filter((e) => !isAnnouncement(e));
          const actors = told.flatMap((e) => e.actors);
          // In the finale, a winner may fight several duels in a row.
          const finale = told.every((e) =>
            e.eventId.startsWith('event-finale'),
          );
          if (!finale) {
            expect(new Set(actors).size, `round ${round.number}`).toBe(
              actors.length,
            );
          }
          // 4 to 6 events per period (more in big arenas), fewer only when nobody is left to act
          // (group events gather several contestants at once).
          if (!finale) {
            // Big arenas tell up to three more (spec 014 FR-007); guests
            // are not counted in `alive`, hence the margin of two.
            const extra = Math.min(
              3,
              Math.floor(Math.max(0, alive.size + 2 - 12) / 10),
            );
            expect(told.length).toBeLessThanOrEqual(6 + extra);
            if (index < match.rounds.length - 1 && told.length < 4) {
              for (const id of alive) expect(actors).toContain(id);
            }
          }
          for (const e of round.events)
            for (const id of e.defeated) alive.delete(id);
        });
      }
    },
  );

  it('tells the same match for the same seed, and another for another seed (SC-006)', () => {
    const setup = rosterOf(12, 'same');
    expect(simulate(setup)).toEqual(simulate(setup));
    expect(simulate({ ...setup, seed: 'other' })).not.toEqual(simulate(setup));
  });

  it('renders every event in both languages, line for line', () => {
    for (let i = 0; i < 100; i++) {
      const setup = rosterOf(12, `r${i}`);
      const match = simulate(setup);
      for (const round of match.rounds) {
        for (const event of round.events) {
          expect(
            renderEvent(event, matchSetup(setup, match), 'en'),
          ).not.toMatch(/[{}]/);
          expect(
            renderEvent(event, matchSetup(setup, match), 'fr'),
          ).not.toMatch(/[{}]/);
        }
      }
    }
  });

  it('reads in about five minutes for twelve contestants (SC-004)', () => {
    let lines = 0;
    for (let i = 0; i < 200; i++) {
      lines += simulate(rosterOf(12, `l${i}`)).rounds.flatMap(
        (r) => r.events,
      ).length;
    }
    expect(lines / 200).toBeGreaterThan(35);
    expect(lines / 200).toBeLessThan(75);
  });

  it('simulates 48 contestants quickly', () => {
    // A first match warms the engine up; the best of three then measures it,
    // not the noise of a busy machine.
    simulate(rosterOf(48, 'warm-up'));
    const setup = rosterOf(48, 'big');
    const times = [0, 1, 2].map(() => {
      const start = performance.now();
      simulate(setup);
      return performance.now() - start;
    });
    expect(Math.min(...times)).toBeLessThan(300);
  });

  it('rarely repeats the same text within a match (SC-007)', () => {
    let repeats = 0;
    for (let i = 0; i < 100; i++) {
      const setup = rosterOf(12, `t${i}`);
      const counts = new Map<string, number>();
      for (const event of simulate(setup).rounds.flatMap((r) => r.events)) {
        if (isAnnouncement(event)) continue;
        const key = `${event.eventId}.${event.outcome}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      if ([...counts.values()].some((n) => n > 3)) repeats++;
    }
    expect(repeats).toBeLessThan(50);
  });
});

describe('match summary (spec 012 FR-017)', () => {
  it('names the winners, every contestant and up to five moments, ending with the last event', () => {
    for (let i = 0; i < 50; i++) {
      const setup = {
        ...addParty(
          addRandom(emptySetup(), 6),
          generateParty({ size: 3 }),
          'en',
        ),
        seed: `sum${i}`,
      };
      const match = simulate(setup);
      const summary = summarize(setup, match);
      expect(summary.rows).toHaveLength(
        setup.contestants.length + match.entrants.length,
      );
      expect(match.fighters[summary.winners[0]].standing).toBe(true);
      expect(summary.moments.length).toBeGreaterThanOrEqual(
        Math.min(3, match.rounds.flatMap((r) => r.events).length),
      );
      expect(summary.moments.length).toBeLessThanOrEqual(5);
      expect(summary.moments.at(-1)).toBe(
        match.rounds
          .flatMap((r) => r.events)
          .filter((e) => !isAnnouncement(e))
          .at(-1),
      );
      const survivors = summary.rows.filter(
        (r) => r.defeatedRound === undefined,
      );
      expect(summary.rows.slice(0, survivors.length)).toEqual(survivors);
    }
  });
});

describe('teams, alignment and ties (spec 012 US3)', () => {
  const teamOf = (
    classes: CharacterClass[],
    alignment: CharacterAlignment,
  ): Party => {
    const base = generateParty({ size: classes.length });
    const members = assignRoles(
      classes.map((characterClass, i) => ({
        id: `m${i}`,
        locked: false,
        character: {
          ...generateRandomCharacter({ characterClass, alignment }),
          race: 'Human' as const,
          age: 30,
        },
      })),
    );
    return { ...base, id: crypto.randomUUID(), members };
  };

  it.each([0, 500])(
    'never lets teammates defeat each other while the team holds, nor good allies betray (SC-003), from match %i',
    (from) => {
      for (let i = from; i < from + 500; i++) {
        let setup = emptySetup();
        for (let t = 0; t < 2 + (i % 4); t++) {
          setup = addParty(setup, generateParty({ size: 2 + (t % 4) }), 'en');
        }
        setup = { ...addRandom(setup, i % 5), seed: `team${i}` };
        const match = simulate(setup);
        const characters = new Map(
          matchSetup(setup, match).contestants.map((c) => [c.id, c.character]),
        );
        for (const fighter of Object.values(match.fighters)) {
          if (!fighter.defeatedBy) continue;
          const killer = match.fighters[fighter.defeatedBy];
          expect(killer.sideId, `seed ${setup.seed}`).not.toBe(fighter.sideId);
        }
        for (const event of match.rounds.flatMap((r) => r.events)) {
          if (event.eventId.startsWith('event-betray')) {
            expect(characters.get(event.actors[0])!.alignment).not.toMatch(
              /Good$/,
            );
          }
        }
      }
    },
  );

  it('makes balanced teams win more often than unbalanced teams of the same size (SC-005)', () => {
    const classes = Object.values(CharacterClasses);
    let wins = 0;
    const matches = 300;
    for (let i = 0; i < matches; i++) {
      const balanced = teamOf(
        ['Warrior', 'Cleric', 'Mage', 'Rogue'],
        'True Neutral',
      );
      const one = classes[i % classes.length];
      const unbalanced = teamOf([one, one, one, one], 'True Neutral');
      let setup = addParty(emptySetup(), balanced, 'en');
      setup = { ...addParty(setup, unbalanced, 'en'), seed: `bal${i}` };
      if (simulate(setup).winnerSideId === setup.sides[0].id) wins++;
    }
    expect(wins / matches).toBeGreaterThan(0.6);
  }, 60_000);
});

describe('filling the arena (maintainer feedback)', () => {
  it('fills up to the target with teams of the chosen size', () => {
    const setup = fillRoster(addRandom(emptySetup(), 2), 12, 3, 'en');
    expect(setup.contestants).toHaveLength(12);
    const teams = setup.sides.filter((s) => s.kind === 'team');
    expect(teams.length).toBeGreaterThanOrEqual(3);
    for (const team of teams) {
      expect(
        setup.contestants.filter((c) => c.sideId === team.id).length,
      ).toBeLessThanOrEqual(3);
    }
  });

  it('fills with solos, or a mix, and never past 48', () => {
    expect(
      fillRoster(emptySetup(), 5, 1, 'en').sides.every(
        (s) => s.kind === 'solo',
      ),
    ).toBe(true);
    expect(
      fillRoster(emptySetup(), 100, 'mixed', 'fr').contestants,
    ).toHaveLength(48);
  });
});

describe('couples, group events and grudges (maintainer feedback)', () => {
  const matches = Array.from({ length: 300 }, (_, i) => {
    const setup = {
      ...seededRoster(16, i % 2 ? 'mixed' : 1, 'en', `roster${i}`),
      seed: `bond${i}`,
    };
    return { setup, match: simulate(setup) };
  });
  const typeOf = new Map(ARENA.events.map((e) => [e.id, e.type]));

  it('forms couples that leave their sides, never fight each other and win together', () => {
    let couples = 0;
    let coupleWins = 0;
    for (const { match } of matches) {
      const partners = Object.values(match.fighters).filter((f) => f.partner);
      for (const f of partners) {
        const other = match.fighters[f.partner!];
        expect(other.partner).toBe(f.id);
        expect(other.sideId).toBe(f.sideId);
        expect(f.defeatedBy).not.toBe(other.id);
      }
      if (partners.length) couples++;
      if (match.winnerSideId.startsWith('couple:')) {
        coupleWins++;
        const winners = Object.values(match.fighters).filter(
          (f) => f.sideId === match.winnerSideId,
        );
        expect(winners).toHaveLength(2);
      }
    }
    expect(couples).toBeGreaterThan(20);
    expect(coupleWins).toBeGreaterThan(0);
  });

  it('gathers at least three contestants for group events', () => {
    let groups = 0;
    for (const { match } of matches) {
      for (const event of match.rounds.flatMap((r) => r.events)) {
        const type = typeOf.get(event.eventId)!;
        if (['melee', 'gang', 'group-hazard', 'feast'].includes(type)) {
          groups++;
          expect(event.actors.length).toBeGreaterThanOrEqual(3);
          expect(new Set(event.actors).size).toBe(event.actors.length);
        }
      }
    }
    expect(groups).toBeGreaterThan(100);
  });

  it('only takes revenge on someone who did harm, and tells every group event in both languages', () => {
    for (const { setup, match } of matches.slice(0, 60)) {
      const harmed = new Set<string>();
      for (const event of match.rounds.flatMap((r) => r.events)) {
        const type = typeOf.get(event.eventId)!;
        if (type === 'revenge') {
          const [avenger, target] = event.actors;
          const personal =
            ARENA.events.find((e) => e.id === event.eventId)?.when?.grudge ===
            'personal';
          if (personal) expect(harmed.has(`${avenger}<${target}`)).toBe(true);
        }
        // Anyone who rolled against someone in a fight may have hurt them.
        if (event.actors.length >= 2) {
          for (const x of event.actors)
            for (const y of event.actors) if (x !== y) harmed.add(`${x}<${y}`);
        }
        expect(renderEvent(event, matchSetup(setup, match), 'en')).not.toMatch(
          /[{}]/,
        );
        expect(renderEvent(event, matchSetup(setup, match), 'fr')).not.toMatch(
          /[{}]/,
        );
      }
    }
  });
});

describe('the narrator (maintainer feedback)', () => {
  it('opens the finale, links its duels, and tells when a team is gone', () => {
    let finales = 0;
    let teamsOut = 0;
    for (let i = 0; i < 300; i++) {
      const setup = {
        ...seededRoster(12, 'mixed', 'en', `roster${i}`),
        seed: `n${i}`,
      };
      const match = simulate(setup);
      const last = match.rounds.at(-1)!;
      if (last.events.some((e) => e.eventId.startsWith('event-finale'))) {
        finales++;
        expect(last.events[0].eventId).toBe('announce-finale');
        const duels = last.events.filter((e) =>
          e.eventId.startsWith('event-finale'),
        );
        const links = last.events.filter(
          (e) => e.eventId === 'announce-next-duel',
        );
        expect(links).toHaveLength(duels.length - 1);
        // The winner of each duel fights the next one.
        duels.slice(1).forEach((duel, k) => {
          const previous = duels[k];
          const winner = previous.actors.find(
            (id) => !previous.defeated.includes(id),
          );
          expect(duel.actors[0]).toBe(winner);
        });
      }
      const outs = match.rounds
        .flatMap((r) => r.events)
        .filter((e) => e.eventId === 'announce-team-out');
      teamsOut += outs.length;
      const teams = new Set(
        outs.map(
          (e) => setup.contestants.find((c) => c.id === e.actors[0])!.sideId,
        ),
      );
      expect(teams.size).toBe(outs.length);
      for (const e of match.rounds.flatMap((r) => r.events)) {
        expect(renderEvent(e, matchSetup(setup, match), 'fr')).not.toMatch(
          /[{}]/,
        );
      }
    }
    expect(finales).toBeGreaterThan(0);
    expect(teamsOut).toBeGreaterThan(0);
  });
});

describe('team names (maintainer feedback)', () => {
  it('never gives two teams the same name', () => {
    const party = generateParty({ size: 2 });
    let setup = emptySetup();
    for (let i = 0; i < 4; i++) {
      setup = addParty(
        setup,
        { ...party, id: `p${i}`, members: party.members },
        'en',
      );
    }
    const names = setup.sides.map((s) => s.name);
    expect(new Set(names).size).toBe(4);
    const base = names[0]!;
    expect(names).toEqual([base, `${base} II`, `${base} III`, `${base} IV`]);
  });
});

describe('recaps and loot (maintainer feedback)', () => {
  const matches = Array.from({ length: 200 }, (_, i) => {
    const setup = {
      ...seededRoster(14, 'mixed', 'en', `roster${i}`),
      seed: `loot${i}`,
    };
    return { setup, match: simulate(setup) };
  });

  it('ends every period with a recap of who left the arena', () => {
    for (const { match } of matches) {
      for (const round of match.rounds) {
        if (round.events.some((e) => e.eventId.startsWith('event-finale')))
          continue;
        // A decree's verdict may follow the recap (spec 013).
        const last = round.events
          .filter(
            (e) =>
              !e.eventId.startsWith('announce-decree-won') &&
              e.eventId !== 'announce-end',
          )
          .at(-1)!;
        const fallen = round.events
          .filter((e) => !isAnnouncement(e))
          .flatMap((e) => e.defeated);
        expect(last.eventId).toBe(
          `announce-${fallen.length ? 'recap' : 'quiet'}-${round.phase}`,
        );
        expect(last.actors).toEqual(fallen);
      }
    }
  });

  it('gives what is in a chest to someone still standing, and only scavenges what the fallen left', () => {
    let chests = 0;
    let scavenged = 0;
    for (const { setup, match } of matches) {
      const dropped: string[] = [];
      for (const event of match.rounds.flatMap((r) => r.events)) {
        for (const id of event.defeated)
          dropped.push(...(event.before?.[id]?.items ?? []));
        if (event.looter) {
          chests++;
          expect(event.itemId).toBeTruthy();
          expect(event.actors).toContain(event.looter);
          expect(event.defeated).not.toContain(event.looter);
        }
        if (event.eventId.startsWith('event-scavenge')) {
          scavenged++;
          expect(event.itemId).toBeTruthy();
        }
        expect(renderEvent(event, matchSetup(setup, match), 'fr')).not.toMatch(
          /[{}]/,
        );
      }
    }
    expect(chests).toBeGreaterThan(10);
    expect(scavenged).toBeGreaterThan(10);
  });
});

describe('names in the arena (maintainer feedback)', () => {
  it('fills the arena without two contestants of the same name', () => {
    for (let i = 0; i < 20; i++) {
      const setup = seededRoster(48, i % 2 ? 'mixed' : 4, 'fr', `roster${i}`);
      const names = setup.contestants.map(
        (c) => `${c.character.firstName} ${c.character.lastName}`,
      );
      expect(new Set(names).size).toBe(names.length);
    }
  });
});

describe('the wilds (spec 013)', () => {
  const matches = Array.from({ length: 600 }, (_, i) => {
    const setup = randomLoadouts(
      {
        ...seededRoster(12, 'mixed', 'en', `roster${i}`),
        seed: `wild${i}`,
      },
      createRandom(`wild${i}`),
    );
    return { setup, match: simulate(setup) };
  });
  const typeOf = new Map(ARENA.events.map((e) => [e.id, e.type]));

  it('uses tools, tames animals whose companions act, and rarely starves anyone (SC-002)', () => {
    const count: Record<string, number> = {};
    const add = (key: string, n = 1) => (count[key] = (count[key] ?? 0) + n);
    for (const { match } of matches) {
      for (const event of match.rounds.flatMap((r) => r.events)) {
        const type = typeOf.get(event.eventId);
        if (event.outcome === 'tool' || event.outcome === 'knack') add('tool');
        if (type === 'tame' && event.after?.[event.actors[0]]?.companion)
          add('tamed');
        if (type === 'companion' || type === 'companion-attack')
          add('companion');
        if (type === 'hunger') add('starved', event.defeated.length);
        add('defeats', event.defeated.length);
      }
    }
    expect(count.tool).toBeGreaterThan(300);
    expect(count.tamed).toBeGreaterThan(200);
    expect(count.companion).toBeGreaterThan(50);
    expect(count.starved / count.defeats).toBeLessThan(0.02);
  });

  it('keeps hunger for the unlucky: few are starving, and everyone shows up (maintainer feedback)', () => {
    let standing = 0;
    let starving = 0;
    let unseen = 0;
    for (const { match } of matches.slice(0, 300)) {
      const lastSeen = new Map<string, number>();
      match.rounds.forEach((round, index) => {
        for (const e of round.events)
          for (const id of e.actors) lastSeen.set(id, index);
        for (const [id, s] of Object.entries(round.after)) {
          if (!s.standing) continue;
          standing++;
          if ((s.hunger ?? 0) >= 5) starving++;
          if (index - (lastSeen.get(id) ?? -1) > 3) unseen++;
        }
      });
    }
    expect(starving / standing).toBeLessThan(0.1);
    expect(unseen / standing).toBeLessThan(0.05);
  });

  it('brings at most two guests, who enter the story and can be told in both languages', () => {
    let guests = 0;
    for (const { setup, match } of matches.slice(0, 300)) {
      expect(match.entrants.length).toBeLessThanOrEqual(2);
      guests += match.entrants.length;
      const full = matchSetup(setup, match);
      for (const event of match.rounds.flatMap((r) => r.events)) {
        expect(renderEvent(event, full, 'fr')).not.toMatch(/[{}]/);
      }
    }
    expect(guests).toBeGreaterThan(20);
  });

  it('issues decrees in about one match in six, and ends them as announced (SC-002)', () => {
    let decrees = 0;
    for (const { match } of matches) {
      if (!match.decree) continue;
      decrees++;
      const standing = Object.values(match.fighters).filter((f) => f.standing);
      if (match.shared) {
        expect(match.decree.type).toBe('survive');
        expect(match.rounds.at(-1)!.number).toBe(match.decree.goal);
        expect(summarize(emptySetup(), match).winners.sort()).toEqual(
          standing.map((f) => f.id).sort(),
        );
      }
      if (match.decree.type === 'champion') {
        const champion = standing.find((f) => f.defeats >= match.decree!.goal);
        if (
          champion &&
          !match.rounds
            .at(-1)!
            .events.some((e) => e.eventId.startsWith('event-finale'))
        )
          expect(match.winnerSideId).toBe(champion.sideId);
      }
    }
    expect(decrees / matches.length).toBeGreaterThan(0.08);
    expect(decrees / matches.length).toBeLessThan(0.25);
  });
});

describe('story depth (spec 014)', () => {
  const BACKBONE = [
    'fight',
    'ambush',
    'finish',
    'betray',
    'revenge',
    'melee',
    'gang',
    'companion-attack',
    'arena',
  ];
  const typeOf = new Map(ARENA.events.map((e) => [e.id, e.type]));
  const matches = Array.from({ length: 300 }, (_, i) => {
    const setup = randomLoadouts(
      {
        ...seededRoster(12, 3, 'en', `roster${i}`),
        seed: `story${i}`,
      },
      createRandom(`story${i}`),
    );
    return { setup, match: simulate(setup) };
  });

  it('tells team life, gives and cures wounds, and keeps oaths rare', () => {
    let team = 0;
    let wounded = 0;
    let cured = 0;
    let oaths = 0;
    for (const { match } of matches) {
      const sworn = new Set<string>();
      for (const e of match.rounds.flatMap((r) => r.events)) {
        if (e.eventId === 'announce-oath') {
          // Once per avenger in a match.
          expect(sworn.has(e.actors[0])).toBe(false);
          sworn.add(e.actors[0]);
          oaths++;
        }
        if (typeOf.get(e.eventId) === 'team') {
          team++;
          expect(match.fighters[e.actors[0]]).toBeDefined();
        }
        for (const [id, after] of Object.entries(e.after ?? {})) {
          const before = e.before?.[id]?.wounds ?? [];
          const now = after.wounds ?? [];
          wounded += now.filter((w) => !before.includes(w)).length;
          cured += before.filter((w) => !now.includes(w)).length;
        }
      }
    }
    expect(team / matches.length).toBeGreaterThan(1);
    expect(wounded).toBeGreaterThan(300);
    expect(cured).toBeGreaterThan(30);
    expect(oaths / matches.length).toBeLessThan(3);
  });

  it('rarely tells the same event more than three times, fights aside (FR-004)', () => {
    let repeated = 0;
    for (const { match } of matches) {
      const counts = new Map<string, number>();
      for (const e of match.rounds.flatMap((r) => r.events)) {
        // Fights and the closing arena come back on purpose.
        if (isAnnouncement(e) || BACKBONE.includes(typeOf.get(e.eventId)!))
          continue;
        counts.set(e.eventId, (counts.get(e.eventId) ?? 0) + 1);
      }
      if (Math.max(0, ...counts.values()) > 3) repeated++;
    }
    expect(repeated / matches.length).toBeLessThan(0.05);
  });
});

describe('magic, ailments and companions (spec 015)', () => {
  const typeOf = new Map(ARENA.events.map((e) => [e.id, e.type]));
  const kindOf = new Map(ARENA.events.map((e) => [e.id, e]));
  const matches = Array.from({ length: 300 }, (_, i) => {
    const setup = randomLoadouts(
      {
        ...seededRoster(12, 'mixed', 'en', `roster${i}`),
        seed: `magic${i}`,
      },
      createRandom(`magic${i}`),
    );
    return { setup, match: simulate(setup) };
  });

  it('shows casters casting, gives ailments and cures them', () => {
    let spells = 0;
    let given = 0;
    let cured = 0;
    for (const { match } of matches) {
      for (const e of match.rounds.flatMap((r) => r.events)) {
        if (e.eventId.startsWith('event-spell-')) spells++;
        for (const [id, after] of Object.entries(e.after ?? {})) {
          const before = e.before?.[id]?.ailments ?? [];
          const now = after.ailments ?? [];
          given += now.filter((x) => !before.includes(x)).length;
          cured += before.filter((x) => !now.includes(x)).length;
        }
        if (typeOf.get(e.eventId) === 'remedy' && e.outcome !== 'failure') {
          const cures = kindOf.get(e.eventId)!.cures!;
          expect(e.after?.[e.actors[0]]?.ailments ?? []).not.toContain(cures);
        }
      }
    }
    expect(spells / matches.length).toBeGreaterThan(1);
    expect(given).toBeGreaterThan(300);
    expect(cured).toBeGreaterThan(50);
  });

  it('lets companions die, be adopted, or avenge their master', () => {
    const seen = new Set<string>();
    for (const { match } of matches) {
      for (const e of match.rounds.flatMap((r) => r.events)) {
        const type = typeOf.get(e.eventId)!;
        if (type === 'stray-adopt' || type === 'stray-revenge') {
          // The master has fallen, and the one avenged on defeated them.
          const master = match.fighters[e.actors[1]];
          expect(master.standing).toBe(false);
          if (type === 'stray-revenge')
            expect(master.defeatedBy).toBe(e.actors[0]);
          seen.add(`${type}.${e.outcome}`);
        }
        if (e.outcome === 'killed' || type === 'pet-sacrifice')
          seen.add('died');
      }
    }
    expect(seen).toContain('died');
    expect([...seen].some((s) => s.startsWith('stray-adopt'))).toBe(true);
    expect([...seen].some((s) => s.startsWith('stray-revenge'))).toBe(true);
  });
});

describe('figures of the arena (spec 015)', () => {
  const figures = [
    {
      firstName: 'Mara',
      gender: 'Female' as const,
      occupation: 'Innkeeper' as const,
    },
    {
      firstName: 'Oswin',
      gender: 'Male' as const,
      occupation: 'Priest' as const,
    },
    {
      firstName: 'Ida',
      gender: 'Non-binary' as const,
      occupation: 'Merchant' as const,
    },
  ];

  it('names side characters in events that fit their occupation, and never without them', () => {
    let named = 0;
    for (let i = 0; i < 100; i++) {
      const base = {
        ...seededRoster(12, 'mixed', 'en', `roster${i}`),
        seed: `fig${i}`,
      };
      const withFigures = { ...base, figures };
      const match = simulate(withFigures);
      for (const e of match.rounds.flatMap((r) => r.events)) {
        if (e.figure === undefined) continue;
        named++;
        const kind = ARENA.events.find((k) => k.id === e.eventId)!;
        const figure = figures[e.figure];
        if (kind.figure !== 'any')
          expect(kind.figure).toContain(figure.occupation);
        expect(renderEvent(e, matchSetup(withFigures, match), 'fr')).toContain(
          figure.firstName,
        );
      }
      expect(
        simulate(base)
          .rounds.flatMap((r) => r.events)
          .some((e) => e.figure !== undefined),
      ).toBe(false);
    }
    expect(named).toBeGreaterThan(50);
  });
});

describe('themed arenas (spec 016)', () => {
  it('introduces the arena, tells its own events and keeps its animals', () => {
    for (const theme of ARENA.themes) {
      let own = 0;
      for (let i = 0; i < 40; i++) {
        const setup = {
          ...fillRoster(emptySetup(), 12, 'mixed', 'en'),
          seed: `${theme.id}${i}`,
          theme: theme.id,
        };
        const match = simulate(setup);
        expect(match.rounds[0].events[0].eventId).toBe(
          `announce-theme-${theme.id}`,
        );
        for (const e of match.rounds.flatMap((r) => r.events)) {
          const kind = ARENA.events.find((k) => k.id === e.eventId);
          if (kind?.themes) {
            expect(kind.themes).toContain(theme.id);
            own++;
          }
          // Animals met in this arena (owned companions may come from elsewhere).
          if (
            e.animalId &&
            (kind?.type === 'tame' || kind?.type === 'beast') &&
            !kind.animal?.startsWith('animal-')
          )
            expect(theme.animals).toContain(e.animalId);
          expect(renderEvent(e, matchSetup(setup, match), 'fr')).not.toMatch(
            /[{}]/,
          );
        }
      }
      expect(own, theme.id).toBeGreaterThan(20);
    }
  });

  it('never tells themed events in the classic arena', () => {
    for (let i = 0; i < 100; i++) {
      const match = simulate({
        ...seededRoster(12, 'mixed', 'en', `roster${i}`),
        seed: `classic${i}`,
      });
      for (const e of match.rounds.flatMap((r) => r.events)) {
        expect(
          ARENA.events.find((k) => k.id === e.eventId)?.themes,
        ).toBeUndefined();
      }
    }
  });
});

describe('tournaments (spec 016)', () => {
  it('has no standings before the roster can start', () => {
    const setup = {
      ...emptySetup(),
      tournament: { matches: 2, current: 0 },
    };
    expect(tournamentStandings(setup, 0)).toEqual([]);
  });

  it('gives each match its own seed, and sums the points of every match', () => {
    const setup = {
      ...fillRoster(emptySetup(), 8, 'mixed', 'en'),
      seed: 'cup',
      tournament: { matches: 3, current: 0 },
    };
    expect(tournamentMatch(setup, 1).seed).not.toBe(
      tournamentMatch(setup, 2).seed,
    );
    const standings = tournamentStandings(setup, 2);
    expect(standings).toHaveLength(setup.contestants.length);
    // Three matches: three wins handed out (or more, for teams and shared victories).
    expect(standings.reduce((n, r) => n + r.wins, 0)).toBeGreaterThanOrEqual(3);
    let points = 0;
    for (let n = 0; n < 3; n++) {
      const played = tournamentMatch(setup, n);
      const match = simulate(played);
      const { winners } = summarize(played, match);
      const finale = match.rounds
        .at(-1)!
        .events.find((e) => e.eventId === 'announce-finale');
      for (const c of setup.contestants) {
        points +=
          (winners.includes(c.id) ? 5 : 0) +
          match.fighters[c.id].defeats +
          (finale?.actors.includes(c.id) ? 1 : 0);
      }
    }
    expect(standings.reduce((n, r) => n + r.points, 0)).toBe(points);
    for (let i = 1; i < standings.length; i++)
      expect(standings[i - 1].points).toBeGreaterThanOrEqual(
        standings[i].points,
      );
  });
});

describe('multi-kills, guests and tournament arenas (maintainer feedback)', () => {
  it('cheers when one hand puts several foes out at once, and puts a price on a winning guest', () => {
    let multi = 0;
    let bounties = 0;
    let claimed = 0;
    for (let i = 0; i < 300; i++) {
      const setup = {
        ...seededRoster(16, 'mixed', 'en', `roster${i}`),
        seed: `multi${i}`,
      };
      const match = simulate(setup);
      for (const e of match.rounds.flatMap((r) => r.events)) {
        if (e.eventId === 'announce-multikill') {
          multi++;
          expect(e.count).toBeGreaterThanOrEqual(2);
        }
        if (e.eventId === 'announce-bounty') {
          bounties++;
          const guest = match.entrants.find((c) => c.id === e.actors[0]);
          expect(guest?.guest).toBe('gladiator');
        }
        if (e.eventId === 'announce-bounty-claimed') {
          claimed++;
          const [hunter, guest] = e.actors;
          expect(match.fighters[guest].defeatedBy).toBe(hunter);
        }
      }
    }
    expect(multi).toBeGreaterThan(10);
    expect(bounties).toBeGreaterThan(0);
    expect(claimed).toBeLessThanOrEqual(bounties);
  });

  it('draws the arena and the season of a match from its seed when asked', () => {
    const themes = new Set<string | undefined>();
    const seasons = new Set<string | undefined>();
    for (let i = 0; i < 40; i++) {
      const setup = {
        ...seededRoster(6, 1, 'en', `draw${i}`),
        seed: `draw${i}`,
        randomTheme: true,
        randomSeason: true,
      };
      const played = playedSetup(setup);
      expect(playedSetup(setup)).toEqual(played);
      themes.add(played.theme);
      seasons.add(played.season);
      const intro = simulate(played).rounds[0].events.map((e) => e.eventId);
      if (played.theme)
        expect(intro).toContain(`announce-theme-${played.theme}`);
      if (played.season)
        expect(intro).toContain(`announce-season-${played.season}`);
    }
    expect(themes.size).toBe(ARENA.themes.length + 1);
    expect(seasons.size).toBe(ARENA.seasons.length + 1);
  });

  it('draws an arena for each match of a tournament when asked', () => {
    const setup = {
      ...fillRoster(emptySetup(), 8, 'mixed', 'en'),
      seed: 'random-cup',
      tournament: { matches: 5 as const, current: 0, randomArena: true },
    };
    const arenas = new Set(
      Array.from(
        { length: 5 },
        (_, n) => tournamentMatch(setup, n).theme ?? 'classic',
      ),
    );
    expect(arenas.size).toBeGreaterThan(1);
    expect(tournamentMatch(setup, 2).theme).toBe(
      tournamentMatch(setup, 2).theme,
    );
    const fixed = {
      ...setup,
      theme: 'jungle',
      tournament: { matches: 3, current: 0 },
    };
    expect(tournamentMatch(fixed, 1).theme).toBe('jungle');
  });
});

describe('seasons and the commentator (maintainer feedback)', () => {
  it('tells the season, its own events, and the first blood once', () => {
    for (const season of ARENA.seasons) {
      let own = 0;
      for (let i = 0; i < 30; i++) {
        const setup = {
          ...seededRoster(12, 'mixed', 'en', `season${i}`),
          seed: `${season.id}${i}`,
          season: season.id,
        };
        const match = simulate(setup);
        const events = match.rounds.flatMap((r) => r.events);
        expect(
          events.some((e) => e.eventId === `announce-season-${season.id}`),
        ).toBe(true);
        expect(
          events.filter((e) => e.eventId === 'announce-first-blood').length,
        ).toBeLessThanOrEqual(1);
        for (const e of events) {
          const kind = ARENA.events.find((k) => k.id === e.eventId);
          if (kind?.seasons) {
            expect(kind.seasons).toContain(season.id);
            own++;
          }
          for (const voice of ['epic', 'sarcastic'])
            expect(
              renderEvent(e, matchSetup(setup, match), 'fr', voice),
            ).not.toMatch(/[{}]/);
        }
        // At most one comment per period.
        for (const round of match.rounds) {
          const comments = round.events.filter((e) =>
            [
              'announce-first-blood',
              'announce-comeback',
              'announce-upset',
            ].includes(e.eventId),
          );
          expect(comments.length).toBeLessThanOrEqual(1);
        }
      }
      expect(own, season.id).toBeGreaterThan(15);
    }
  });
});

describe('equipment and monsters (maintainer feedback)', () => {
  const rarity = (id: string) => ARENA.items.find((i) => i.id === id)?.rarity;

  it('never gives rare or legendary items in a loadout', () => {
    const setup = randomLoadouts(
      seededRoster(24, 1, 'en', 'loadouts'),
      createRandom('gear'),
    );
    for (const c of setup.contestants)
      for (const i of c.items) expect(rarity(i)).toBeUndefined();
    const id = setup.contestants[0].id;
    const next = setItems(setup, id, [
      'item-trident',
      'item-hydra-fang',
      'item-net',
    ]);
    expect(next.contestants[0].items).toEqual(['item-net']);
  });

  it('turns two items into a better one', () => {
    let crafted = 0;
    for (let i = 0; i < 40 && crafted < 3; i++) {
      const base = seededRoster(8, 1, 'en', `craft${i}`);
      const setup = {
        ...base,
        seed: `craft${i}`,
        contestants: base.contestants.map((c) => ({
          ...c,
          items: ['item-net', 'item-spear'],
        })),
      };
      const match = simulate(setup);
      for (const e of match.rounds.flatMap((r) => r.events)) {
        if (e.eventId !== 'event-craft-trident' || e.outcome !== 'success')
          continue;
        crafted++;
        const items = e.after![e.actors[0]].items;
        expect(items).toContain('item-trident');
        expect(items).not.toContain('item-net');
        expect(items).not.toContain('item-spear');
      }
    }
    expect(crafted).toBeGreaterThan(0);
  });

  it('releases a monster in about one match in four, fought until slain or gone', () => {
    let monsters = 0;
    let slain = 0;
    const n = 120;
    for (let i = 0; i < n; i++) {
      const setup = {
        ...seededRoster(12, i % 2 ? 'mixed' : 1, 'en', `beast${i}`),
        seed: `beast${i}`,
      };
      const match = simulate(setup);
      const events = match.rounds.flatMap((r) => r.events);
      const fights = events.filter((e) =>
        e.eventId.startsWith('event-monster'),
      );
      if (!match.monster) {
        expect(fights).toEqual([]);
        continue;
      }
      monsters++;
      const { id, round } = match.monster;
      const intro = match.rounds.find((r) => r.number === round)!;
      expect(intro.events.some((e) => e.eventId === `announce-${id}`)).toBe(
        true,
      );
      for (const r of match.rounds) {
        const here = r.events.filter((e) =>
          e.eventId.startsWith('event-monster'),
        );
        expect(here.length).toBeLessThanOrEqual(1);
        if (here.length) {
          expect(r.number).toBeGreaterThanOrEqual(round);
          expect(r.number).toBeLessThan(round + MONSTER_PERIODS);
        }
      }
      for (const e of fights) {
        expect(e.monsterId).toBe(id);
        expect(renderEvent(e, matchSetup(setup, match), 'fr')).not.toMatch(
          /[{}]/,
        );
      }
      const end = fights.find(
        (e) => e.outcome === 'slain' || e.outcome === 'costly',
      );
      if (match.monster.slain) {
        slain++;
        // The last fight; whoever struck the last blow holds a legendary spoil.
        expect(fights.at(-1)).toBe(end);
        expect(rarity(end!.itemId!)).toBe('legendary');
        expect(end!.after![end!.actors[0]].items).toContain(end!.itemId);
      } else {
        expect(end).toBeUndefined();
      }
    }
    expect(monsters / n).toBeGreaterThan(0.12);
    expect(monsters / n).toBeLessThan(0.4);
    expect(slain).toBeGreaterThan(0);
  });
});

describe('wounds, team gear and the last word (maintainer feedback)', () => {
  it('wounds the body part an event names, ends with the winners, and shares out gear', () => {
    let named = 0;
    let shared = 0;
    for (let i = 0; i < 150; i++) {
      const setup = {
        ...randomLoadouts(
          seededRoster(12, i % 2 ? 3 : 'mixed', 'en', `gear${i}`),
          createRandom(`gear${i}`),
        ),
        seed: `gear${i}`,
      };
      const match = simulate(setup);
      const events = match.rounds.flatMap((r) => r.events);
      const end = events.at(-1)!;
      expect(end.eventId).toBe('announce-end');
      expect(end.actors).toEqual(
        expect.arrayContaining(
          match.shared ? [] : [summarize(setup, match).winners[0]],
        ),
      );
      expect(renderEvent(end, matchSetup(setup, match), 'fr')).not.toMatch(
        /[{}]/,
      );
      for (const e of events) {
        const part = ARENA.events.find((k) => k.id === e.eventId)?.part;
        if (part && e.before && e.after) {
          for (const id of e.actors) {
            const was = e.before[id]?.wounds ?? [];
            const fresh = (e.after[id]?.wounds ?? []).filter(
              (w) => !was.includes(w),
            );
            for (const w of fresh) expect(w).toBe(part);
            named += fresh.length;
          }
        }
        if (e.eventId.startsWith('event-gear-')) {
          const items = (state: typeof e.before) =>
            e.actors.flatMap((id) => state![id].items).sort();
          // Nothing is lost or gained, only moved between teammates.
          expect(items(e.after)).toEqual(items(e.before));
          const sides = new Set(e.actors.map((id) => e.before![id].sideId));
          expect(sides.size).toBe(1);
          if (e.outcome === 'success') shared++;
        }
      }
    }
    expect(named).toBeGreaterThan(0);
    expect(shared).toBeGreaterThan(0);
  });
});

describe('weaknesses become arena flaws (spec 017 FR-014)', () => {
  it('enters a glutton with the Glutton flaw, and random loadouts keep it', () => {
    const base = generateRandomCharacter({ alignment: 'True Neutral' });
    const glutton = {
      ...base,
      id: 'saved-glutton',
      content: {
        ...base.content!,
        traitId: 'trait-dry-humour',
        weaknessId: 'weakness-gluttony',
      },
    };
    const setup = addCharacter(emptySetup(), glutton);
    expect(setup.contestants[0].perks).toEqual(['flaw-glutton']);
    const drawn = randomLoadouts(setup, createRandom('loadout'));
    expect(drawn.contestants[0].perks[1]).toBe('flaw-glutton');
    // A weakness without an arena equivalent leaves the flaw free.
    const proud = addCharacter(emptySetup(), {
      ...glutton,
      id: 'saved-proud',
      content: { ...glutton.content, weaknessId: 'weakness-pride' },
    });
    expect(proud.contestants[0].perks).toEqual([]);
  });
});
