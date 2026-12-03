import type { Locale } from '../i18n';
import type {
  ArenaSetup,
  Contestant,
  Figure,
  Decree,
  EventResult,
  Fighter,
  Match,
  Phase,
  Round,
  Side,
  Skills,
} from '../types/arena';
import {
  CharacterAlignments,
  CharacterClasses,
  type Character,
  type ContentRefs,
} from '../types/character';
import type { Party } from '../types/party';
import type { Npc } from '../types/npc';
import {
  allied,
  bondOf,
  COUPLE_BOND,
  fitsForever,
  fitsNow,
  friendly,
  friends,
  grudgeOf,
  hasItemTag,
  hasPerkTag,
  hostile,
  isGood,
  isWounded,
  leaveArena,
  MAX_GUESTS,
  MAX_HELD,
  causeOf,
  changeFame,
  COHESION_START,
  cohesionOf,
  contestantOf,
  FAVOURITE,
  hasAilment,
  inflict,
  seasonOf,
  themeOf,
  isCaster,
  type MatchState,
  resolveEvent,
  sameSide,
  skillValue,
  isGear,
  monsterOf,
  prowling,
} from './arenaEvents';
import { ARENA, NAMES, STARTING_ITEMS, type ArenaEventKind } from './data';
import { balanceOf } from './partyDepth';
import { generateRandomCharacter } from './generate';
import { depthFragment, withDepth } from './depth';
import { generateParty, renderParty } from './party';
import { createRandom, newSeed, type Random } from './random';
import { check, rollSkills } from './skills';
import { compatibleRaceGenders, firstNamesFor } from './template';

export const MAX_CONTESTANTS = 48;

/** A side character as a figure of the arena (spec 015). */
export const figureOf = (npc: Npc): Figure => ({
  firstName: npc.firstName,
  gender: npc.gender,
  occupation: npc.occupation,
  ...(npc.id && { sourceId: npc.id }),
});
export const MAX_PERKS = 2;
export const MAX_ITEMS = 3;

/** Short ids keep share links small; contestant ids also seed their skills. */
const uuid = () => newSeed();

export const emptySetup = (): ArenaSetup => ({
  contestants: [],
  sides: [],
  seed: newSeed(),
  shownRounds: 0,
});

/** The arena flaw a character's weakness becomes, if it has one (spec 017 FR-014). */
export const weaknessFlaw = (character: Character) => {
  const content = character.content ?? ({} as ContentRefs);
  const { weaknessId } = withDepth(character, content);
  return depthFragment(weaknessId)?.flaw;
};

const flawPerks = (character: Character) => {
  const flaw = weaknessFlaw(character);
  return flaw ? [flaw] : [];
};

/** A copy of a character for the arena: no saved id, so the roster never edits it. */
const snapshot = (character: Character): Character => {
  const copy = { ...character };
  delete copy.id;
  return copy;
};

const room = (setup: ArenaSetup) => MAX_CONTESTANTS - setup.contestants.length;

export const isEnrolled = (setup: ArenaSetup, sourceId: string) =>
  setup.contestants.some((c) => c.sourceId === sourceId);

/** Adds a solo contestant; ignored when the arena is full or the character is already in. */
export const addCharacter = (
  setup: ArenaSetup,
  character: Character,
  sourceId = character.id,
): ArenaSetup => {
  if (room(setup) < 1 || (sourceId && isEnrolled(setup, sourceId))) {
    return setup;
  }
  const id = uuid();
  return {
    ...setup,
    shownRounds: 0,
    contestants: [
      ...setup.contestants,
      {
        id,
        character: snapshot(character),
        sideId: id,
        perks: flawPerks(character),
        items: [],
        sourceId,
      },
    ],
    sides: [...setup.sides, { id, kind: 'solo', ties: [] }],
  };
};

const NUMERALS = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** A team name nobody else uses in the arena: "The Grey Company II" for a second one. */
const uniqueTeamName = (setup: ArenaSetup, name: string) => {
  const taken = new Set(setup.sides.map((s) => s.name));
  if (!taken.has(name)) return name;
  const free = NUMERALS.map((n) => `${name} ${n}`).find((n) => !taken.has(n));
  return free ?? `${name} ${setup.sides.length + 1}`;
};

/** Adds a party as one team, with its roles and ties (members already enrolled are skipped). */
export const addParty = (
  setup: ArenaSetup,
  party: Party,
  locale: Locale,
): ArenaSetup => {
  const members = party.members
    .filter((m) => !isEnrolled(setup, `${party.id}:${m.id}`))
    .slice(0, room(setup));
  if (!members.length) return setup;
  const sideId = uuid();
  const ids = new Map(members.map((m) => [m.id, uuid()]));
  const contestants: Contestant[] = members.map((m) => ({
    id: ids.get(m.id)!,
    character: snapshot(m.character),
    sideId,
    ...(m.role && { role: m.role }),
    perks: flawPerks(m.character),
    items: [],
    sourceId: `${party.id}:${m.id}`,
  }));
  const ties = (party.ties ?? [])
    .filter((tie) => ids.has(tie.from) && ids.has(tie.to))
    .map((tie) => ({ ...tie, from: ids.get(tie.from)!, to: ids.get(tie.to)! }));
  const side: Side =
    contestants.length > 1
      ? {
          id: sideId,
          kind: 'team',
          name: uniqueTeamName(setup, renderParty(party, locale).name),
          ties,
        }
      : { id: sideId, kind: 'solo', ties: [] };
  return {
    ...setup,
    shownRounds: 0,
    contestants: [...setup.contestants, ...contestants],
    sides: [...setup.sides, side],
  };
};

const fullName = (c: Pick<Character, 'firstName' | 'lastName'>) =>
  `${c.firstName} ${c.lastName}`;

const namesIn = (setup: ArenaSetup) =>
  new Set(setup.contestants.map((c) => fullName(c.character)));

/** Draws until the result has no name already in the arena (a few tries). */
const fresh = <T>(
  setup: ArenaSetup,
  draw: () => T,
  names: (t: T) => string[],
) => {
  const taken = namesIn(setup);
  let result = draw();
  for (let i = 0; i < 20 && names(result).some((n) => taken.has(n)); i++) {
    result = draw();
  }
  return result;
};

/** Adds random solo contestants, up to the cap, never twice the same name. */
export const addRandom = (setup: ArenaSetup, count: number): ArenaSetup => {
  let next = setup;
  for (let i = 0; i < count; i++) {
    next = addCharacter(
      next,
      fresh(
        next,
        () => generateRandomCharacter(),
        (c) => [fullName(c)],
      ),
    );
  }
  return next;
};

/** Removes a contestant; a team left with one member becomes solo, an empty side goes. */
export const removeContestant = (setup: ArenaSetup, id: string): ArenaSetup => {
  const removed = setup.contestants.find((c) => c.id === id);
  if (!removed) return setup;
  const contestants = setup.contestants.filter((c) => c.id !== id);
  const sides = setup.sides.flatMap((side): Side[] => {
    if (side.id !== removed.sideId) return [side];
    const left = contestants.filter((c) => c.sideId === side.id);
    if (!left.length) return [];
    return [
      {
        ...side,
        kind: left.length > 1 ? 'team' : 'solo',
        ...(left.length < 2 && { name: undefined }),
        ties: side.ties.filter((t) => t.from !== id && t.to !== id),
      },
    ];
  });
  return { ...setup, contestants, sides, shownRounds: 0 };
};

export type StartCheck =
  { ok: true } | { ok: false; reason: 'too-few-sides' | 'too-many' };

export const canStart = (setup: ArenaSetup): StartCheck =>
  setup.contestants.length > MAX_CONTESTANTS
    ? { ok: false, reason: 'too-many' }
    : new Set(setup.contestants.map((c) => c.sideId)).size < 2
      ? { ok: false, reason: 'too-few-sides' }
      : { ok: true };

/** Skills of a contestant in this match: their own random stream, so others never change them. */
export const contestantSkills = (setup: ArenaSetup, id: string): Skills => {
  const contestant = setup.contestants.find((c) => c.id === id);
  if (!contestant) throw new Error(`Unknown contestant ${id}`);
  const skills = rollSkills(
    contestant.character,
    createRandom(`${setup.seed}:skills:${id}`),
  );
  const bonusHp = [
    ...contestant.perks.map((p) => ARENA.perks.find((d) => d.id === p)?.hp),
    ...contestant.items.map((i) => ARENA.items.find((d) => d.id === i)?.hp),
  ].reduce<number>((sum, hp) => sum + (hp ?? 0), 0);
  return { ...skills, hp: skills.hp + bonusHp };
};

const known = (ids: readonly string[], list: readonly { id: string }[]) =>
  ids.filter((id) => list.some((d) => d.id === id));

const update = (
  setup: ArenaSetup,
  id: string,
  change: (c: Contestant) => Contestant,
): ArenaSetup => ({
  ...setup,
  shownRounds: 0,
  contestants: setup.contestants.map((c) => (c.id === id ? change(c) : c)),
});

const isFlaw = (id: string) => !!ARENA.perks.find((p) => p.id === id)?.flaw;

/** At most one known perk and one known flaw, the perk first (maintainer feedback). */
export const normalizePerks = (ids: readonly string[]): string[] => {
  const valid = known(ids, ARENA.perks);
  const perk = valid.find((id) => !isFlaw(id));
  const flaw = valid.find(isFlaw);
  return [perk, flaw].filter((id): id is string => !!id);
};

export const setPerks = (setup: ArenaSetup, id: string, perks: string[]) =>
  update(setup, id, (c) => ({ ...c, perks: normalizePerks(perks) }));

const STRENGTHS = ARENA.perks.filter((p) => !p.flaw).map((p) => p.id);
const FLAWS = ARENA.perks.filter((p) => p.flaw).map((p) => p.id);

/** At most three known items. */
export const setItems = (setup: ArenaSetup, id: string, items: string[]) =>
  update(setup, id, (c) => ({
    ...c,
    items: known(items, STARTING_ITEMS).slice(0, MAX_ITEMS),
  }));

/** A random perk, a random flaw and one to three random items for everyone. */
export const randomLoadouts = (
  setup: ArenaSetup,
  random: Random = createRandom(newSeed()),
): ArenaSetup => ({
  ...setup,
  shownRounds: 0,
  contestants: setup.contestants.map((c) => ({
    ...c,
    // A weakness with an arena equivalent stays the flaw (spec 017 FR-014).
    perks: [
      random.pick(STRENGTHS),
      weaknessFlaw(c.character) ?? random.pick(FLAWS),
    ],
    items: random
      .shuffle(STARTING_ITEMS.map((i) => i.id))
      .slice(0, 1 + random.int(MAX_ITEMS)),
  })),
});

// --- The match (spec 012 US2) -------------------------------------------------

/** Bonus per well-covered area beyond the first (research R5). */
export const BALANCE_BONUS = 4;

/** Round after which the arena forces a finale (research R6). */
export const roundLimit = (contestantCount: number) =>
  Math.min(60, 4 + Math.ceil(contestantCount * 0.9));

/** Events told per day or night: 4 to 6 (maintainer feedback). */
export const MIN_EVENTS = 4;
export const MAX_EVENTS = 6;

const FIGHTS = [
  'fight',
  'ambush',
  'finish',
  'betray',
  'revenge',
  'melee',
  'gang',
  'companion-attack',
  'rampage',
];

/** How deeds change the crowd's view of the one who acts (spec 014 FR-006). */
const FAME: Record<string, number> = {
  betray: -3,
  finish: -2,
  steal: -1,
  spare: 2,
  sacrifice: 3,
  protect: 1,
  tame: 1,
  couple: 1,
  'team-heal': 1,
  'companion-attack': 1,
};
const FAILED = ['failure', 'defeated', 'caught', 'lose'];

const FIGHTING = new Set(FIGHTS);
const CLOSENESS = new Set(['banter', 'share', 'alliance']);
const HELP = new Set(['gift', 'feed', 'rest']);
const NO_WHEN: NonNullable<ArenaEventKind['when']> = {};

/** Kinds that can ever fit a in this phase (alignment, perk, class, role), once per match. */
const kindCache = new WeakMap<
  MatchState,
  Map<string, Record<Phase, ArenaEventKind[]>>
>();
const kindsFor = (state: MatchState, a: Fighter, phase: Phase) => {
  let byFighter = kindCache.get(state);
  if (!byFighter) kindCache.set(state, (byFighter = new Map()));
  let kinds = byFighter.get(a.id);
  if (!kinds) {
    kinds = {
      day: KINDS.day.filter((k) => fitsForever(state, k, a)),
      night: KINDS.night.filter((k) => fitsForever(state, k, a)),
    };
    byFighter.set(a.id, kinds);
  }
  return kinds[phase];
};

/** Event kinds that can happen in a day or a night (the finale is played apart). */
const PLAYED_APART = new Set(['finale', 'monster']);
const KINDS = {
  day: ARENA.events.filter(
    (k) => !PLAYED_APART.has(k.type) && k.phase !== 'night',
  ),
  night: ARENA.events.filter(
    (k) => !PLAYED_APART.has(k.type) && k.phase !== 'day',
  ),
};

/** Fights against the monster, by phase (maintainer feedback). */
const MONSTER_KINDS = {
  day: ARENA.events.filter((k) => k.type === 'monster' && k.phase !== 'night'),
  night: ARENA.events.filter((k) => k.type === 'monster' && k.phase !== 'day'),
};

/** Events that feed someone weigh more as hunger grows (spec 013). */
const MEALS = ['forage', 'eat', 'feed'];

const standingSides = (fighters: Fighter[]) =>
  new Set(fighters.filter((f) => f.standing).map((f) => f.sideId));

const startFighters = (setup: ArenaSetup) =>
  Object.fromEntries(
    setup.contestants.map((c): [string, Fighter] => {
      const skills = contestantSkills(setup, c.id);
      return [
        c.id,
        {
          id: c.id,
          sideId: c.sideId,
          skills,
          hp: skills.hp,
          maxHp: skills.hp,
          items: [...c.items],
          perks: [...c.perks],
          standing: true,
          defeats: 0,
          luckUsed: false,
          hunger: 0,
          wounds: [],
          fame: 0,
          ailments: [],
        },
      ];
    }),
  );

const teamBalance = (setup: ArenaSetup) => {
  const balance: MatchState['balance'] = {};
  for (const side of setup.sides) {
    if (side.kind !== 'team') continue;
    const members = setup.contestants.filter((c) => c.sideId === side.id);
    const levels = balanceOf({
      members: members.map((m) => ({
        id: m.id,
        character: m.character,
        locked: false,
        role: m.role,
      })),
    });
    // A team that covers many areas well gets a bonus on every check (research R5).
    const covered = Object.values(levels).filter((level) => level >= 2).length;
    const bonus = BALANCE_BONUS * Math.max(0, covered - 1);
    for (const m of members) balance[m.id] = bonus;
  }
  return balance;
};

type Candidate = {
  kind: ArenaEventKind;
  actors: Fighter[];
  weight: number;
  /** The figure of the arena the event names (spec 015). */
  figure?: number;
};

/** The event kinds that can happen to a now, with their partners and weights. */
const originalSide = (state: MatchState, f: Fighter) =>
  contestantOf(state, f.id)?.sideId;

/** The actors of a group event, or nothing when the group cannot gather (research R12). */
const groupFor = (
  state: MatchState,
  kind: ArenaEventKind,
  a: Fighter,
  others: Fighter[],
): Fighter[] | undefined => {
  const { random } = state;
  const some = (pool: Fighter[], min: number, max: number) =>
    pool.length < min
      ? undefined
      : random.shuffle(pool).slice(0, min + random.int(max - min + 1));
  switch (kind.type) {
    case 'melee': {
      const group = some(others, 2, 4);
      return group && group.some((f) => !friends(a, f))
        ? [a, ...group]
        : undefined;
    }
    case 'gang': {
      if (kind.when?.coalition) {
        // The most dangerous contestant against those who are not their friends.
        const foes = others.filter((f) => !friends(a, f) && f.defeats > 0);
        if (!foes.length) return undefined;
        const target =
          foes.find((f) => f.id === state.bounty) ??
          foes.reduce((x, y) => (y.defeats > x.defeats ? y : x));
        const helpers = some(
          others.filter(
            (f) => f !== target && !friends(f, target) && !sameSide(f, a),
          ),
          1,
          2,
        );
        return helpers && [target, a, ...helpers];
      }
      // A team (or an alliance, or a couple) falls on someone.
      // A team (or an alliance, or a couple) falls on someone who is a foe of all of them.
      const mates = some(
        others.filter((f) => friends(a, f)),
        1,
        3,
      );
      if (!mates) return undefined;
      const attackers = [a, ...mates];
      const foes = others.filter(
        (f) => !attackers.includes(f) && attackers.every((x) => !friends(x, f)),
      );
      if (!foes.length) return undefined;
      return [random.pick(foes), ...attackers];
    }
    case 'rampage': {
      // One against several foes, who may all fall (multi-kill, maintainer feedback).
      const group = some(
        others.filter((f) => !friends(a, f)),
        2,
        3,
      );
      return group && [a, ...group];
    }
    case 'gear': {
      // Teammates share out their weapons and protections (maintainer feedback).
      const mates = some(
        others.filter((f) => sameSide(a, f)),
        1,
        3,
      );
      if (!mates) return undefined;
      const group = [a, ...mates];
      const pieces = group.reduce(
        (n, f) => n + f.items.filter(isGear).length,
        0,
      );
      return pieces >= 2 ? group : undefined;
    }
    case 'group-hazard': {
      const group = some(others, 2, 4);
      return group && [a, ...group];
    }
    case 'feast': {
      const group = some(others, 2, 5);
      return group && [a, ...group];
    }
    default:
      return undefined;
  }
};

const candidatesFor = (
  state: MatchState,
  a: Fighter,
  free: Fighter[],
  phase: Phase,
): Candidate[] => {
  const list: Candidate[] = [];
  const others = free.filter((f) => f !== a && f.standing);
  // Partner pools, computed once per actor (the engine asks for each kind).
  const memo = <T>(make: () => T) => {
    let value: T | undefined;
    return () => (value ??= make());
  };
  const mates = memo(() => others.filter((b) => friends(a, b)));
  const foes = memo(() => others.filter((b) => !friends(a, b)));
  const grudged = memo(() => others.filter((b) => grudgeOf(state, a, b)));
  const bonded = memo(() =>
    others.filter((b) => bondOf(state, a, b) >= COUPLE_BOND),
  );
  const poolFor = (kind: ArenaEventKind) =>
    kind.when?.grudge
      ? grudged()
      : kind.type === 'couple'
        ? bonded()
        : kind.relation === 'friend'
          ? mates()
          : kind.relation === 'foe'
            ? foes()
            : others;
  // What depends on a alone, once per call.
  const caster = isCaster(state, a);
  const frightened = hasAilment(a, 'frightened');
  const coward = hasPerkTag(a, 'coward');
  const hothead = hasPerkTag(a, 'hothead');
  const greedy = hasPerkTag(a, 'greedy');
  const { characterClass, race } = state.characters[a.id];
  const figures = state.setup.figures ?? [];
  const boost = themeOf(state)?.boost;
  const seasonTypes = seasonOf(state)?.types;
  for (const kind of kindsFor(state, a, phase)) {
    if (!fitsNow(state, kind, a)) continue;
    // Events with a side character need one of the right occupation (spec 015).
    let figure: number | undefined;
    if (kind.figure) {
      const wanted = kind.figure;
      const matching = figures
        .map((f, i) =>
          wanted === 'any' || wanted.includes(f.occupation) ? i : -1,
        )
        .filter((i) => i >= 0);
      if (!matching.length) continue;
      figure = matching[state.random.int(matching.length)];
    }
    const add = (candidate: Candidate) =>
      list.push(figure === undefined ? candidate : { ...candidate, figure });
    const when = kind.when ?? NO_WHEN;
    const fighting = FIGHTING.has(kind.type);
    let weight =
      kind.weight * (boost?.[kind.id] ?? 1) * (seasonTypes?.[kind.type] ?? 1);
    if (fighting) weight *= 1.5 + state.round * 0.5;
    if (MEALS.includes(kind.type) || kind.effect === 'feed')
      weight *= 1 + Math.max(0, a.hunger - 2) / 2;
    // Frightened, one starts no fight; casters favour spells (spec 015).
    if (frightened && fighting) continue;
    if (caster && (kind.skill === 'magic' || kind.when?.caster)) weight *= 3;
    // A fallen master's companion: adopted, or out for revenge (spec 015).
    if (kind.type === 'stray-adopt' || kind.type === 'stray-revenge') {
      // From the next period on, and once per period.
      const stray = state.strays.find(
        (s) =>
          s.since < state.round &&
          s.seen !== state.round &&
          (kind.type === 'stray-adopt'
            ? !a.companion && s.master !== a.id
            : state.fighters[s.master].defeatedBy === a.id),
      );
      if (stray)
        add({
          kind,
          actors: [a, state.fighters[stray.master]],
          weight: weight * 3,
        });
      continue;
    }
    // Told events become rarer (spec 014 FR-004).
    // Fights are the backbone of the match: they only get a little rarer.
    // A couple forms between two people: another pair may form one too.
    if (kind.type !== 'couple' && kind.type !== 'remedy')
      weight /= 1 + (fighting ? 0.3 : 2) * (state.used[kind.id] ?? 0);
    if (kind.type === 'team') weight *= 2;
    if (kind.type === 'remedy' && state.tried.has(`${kind.id}:${a.id}`))
      continue;
    // A couple's own moments come first while they last.
    if (when.couple) weight *= 3;
    // A price on a head: coalitions hunt the guest (maintainer feedback).
    if (state.bounty && state.bounty !== a.id && kind.when?.coalition)
      weight *= 4;
    // Small moments of closeness keep their place among many new events.
    if (CLOSENESS.has(kind.type)) weight *= 1.7;
    // Dramatic pace (FR-005): a calmer start, then lulls make fights likelier.
    if (fighting) {
      if (state.round <= 2) weight *= 0.5;
      weight *= 1 + 0.4 * state.calm;
    }
    // The crowd's favourites get gifts and help (FR-006).
    if (a.fame > 0 && HELP.has(kind.type)) weight *= 1 + a.fame / 2;
    // A divided team breaks up more easily (FR-001).
    if (kind.type === 'split')
      weight *= 1 + Math.max(0, 4 - cohesionOf(state, a));
    // Flaws change what one does (maintainer feedback).
    if (fighting) {
      if (coward) weight *= 0.5;
      if (hothead) weight *= 1.5;
    }
    if (greedy && (kind.type === 'steal' || kind.type === 'scavenge'))
      weight *= 2;
    if (kind.boost) {
      for (const key in kind.boost) {
        if (a.perks.includes(key) || key === characterClass || key === race)
          weight *= kind.boost[key];
      }
    }
    if (kind.type === 'arrival') {
      if (state.guests >= MAX_GUESTS || state.winner) continue;
      if (state.round < 3 || state.round > state.limit - 2) continue;
      if (kind.guest === 'wanderer' && a.partner) continue;
      if (
        kind.guest === 'gladiator' &&
        Object.values(state.fighters).filter((f) => f.standing).length < 3
      )
        continue;
    }
    if (kind.type === 'arena') {
      // The arena tightens in the second half of the match, deadly at the very end.
      if (state.round < Math.ceil(state.limit * 0.4)) continue;
      weight *= (10 * state.round) / state.limit;
      if (state.round >= state.limit - 1) weight *= 5;
    }
    if (kind.actors === 1) {
      if (kind.type === 'potion' && !(isWounded(a) && hasItemTag(a, 'heal')))
        continue;
      if (kind.type === 'gift' && a.items.length >= MAX_HELD) continue;
      if (
        kind.type === 'scavenge' &&
        (!state.dropped.length || a.items.length >= MAX_HELD)
      )
        continue;
      add({ kind, actors: [a], weight });
      continue;
    }
    const fits = (b: Fighter) => {
      if (kind.relation === 'friend' && !friends(a, b)) return false;
      if (kind.relation === 'foe' && friends(a, b)) return false;
      if (when.targetWounded && !isWounded(b)) return false;
      if (when.couple && a.partner !== b.id) return false;
      if (when.grudge && grudgeOf(state, a, b) !== when.grudge) return false;
      if (when.cause && causeOf(state, a, b) !== when.cause) return false;
      if (when.targetCaster && !isCaster(state, b)) return false;
      if (when.tie === 'friendly' && !friendly(state, a, b)) return false;
      if (when.tie === 'hostile' && !hostile(state, a, b)) return false;
      switch (kind.type) {
        case 'steal':
          return b.items.length > 0;
        case 'relic-steal':
          return !!b.relic;
        case 'trade':
          return (
            b.items.length < MAX_HELD &&
            a.items.some((i) => !b.items.includes(i))
          );
        case 'split':
          return sameSide(a, b) && !a.partner;
        case 'team':
          return sameSide(a, b) && a.sideId in state.cohesion;
        case 'couple':
          return (
            !a.partner &&
            !b.partner &&
            !sameSide(a, b) &&
            bondOf(state, a, b) >= COUPLE_BOND
          );
        case 'jealousy':
          return (
            !!b.partner &&
            b.partner !== a.id &&
            a.sideId === originalSide(state, b)
          );
        case 'reconcile':
          return !!grudgeOf(state, a, b) || !!grudgeOf(state, b, a);
        case 'betray':
          return allied(a, b) && !sameSide(a, b);
        case 'alliance': {
          const size = (id?: string) =>
            id
              ? Object.values(state.fighters).filter(
                  (f) => f.standing && f.allianceId === id,
                ).length
              : 1;
          return size(a.allianceId) + size(b.allianceId) <= 3;
        }
        default:
          return true;
      }
    };
    if (kind.actors === 'group') {
      const group = groupFor(state, kind, a, others);
      if (group) add({ kind, actors: group, weight });
      continue;
    }
    if (kind.actors === 2) {
      // The first who fits, from a random place in the pool (fast and fair enough).
      const pool = poolFor(kind);
      if (!pool.length) continue;
      const start = state.random.int(pool.length);
      let partner: Fighter | undefined;
      for (let k = 0; k < pool.length && !partner; k++) {
        const b = pool[(start + k) % pool.length];
        if (fits(b)) partner = b;
      }
      if (!partner) continue;
      if (kind.type === 'split' && isGood(state, a)) weight *= 0.3;
      add({ kind, actors: [a, partner], weight });
      continue;
    }
    // Three actors: a protects (or gives their life for) b against c.
    const protegees = others.filter(
      (b) =>
        friends(a, b) &&
        isWounded(b) &&
        (!when.couple || a.partner === b.id) &&
        (kind.type === 'sacrifice'
          ? friendly(state, a, b) || a.partner === b.id
          : friendly(state, a, b) ||
            a.partner === b.id ||
            isGood(state, a) ||
            contestantOf(state, a.id)?.role === 'role-leader'),
    );
    const foes = others.filter((c) => !friends(a, c));
    if (!protegees.length || !foes.length) continue;
    const b = state.random.pick(protegees);
    const c = state.random.pick(foes.filter((f) => f !== b));
    if (!c) continue;
    add({ kind, actors: [a, b, c], weight });
  }
  return list;
};

const stateOf = (fighters: Fighter[]): Round['after'] =>
  Object.fromEntries(
    fighters.map((f) => [
      f.id,
      {
        hp: Math.max(0, f.hp),
        maxHp: f.maxHp,
        items: [...f.items],
        standing: f.standing,
        sideId: f.sideId,
        defeats: f.defeats,
        hunger: f.hunger,
        ...(f.wounds.length && { wounds: [...f.wounds] }),
        ...(f.fame && { fame: f.fame }),
        ...(f.ailments.length && { ailments: f.ailments.map((x) => x.id) }),
        ...(f.allianceId && { allianceId: f.allianceId }),
        ...(f.partner && { partner: f.partner }),
        ...(f.companion && { companion: f.companion }),
        ...(f.relic && { relic: true }),
      },
    ]),
  );

const pickWeighted = (random: Random, candidates: Candidate[]) => {
  const total = candidates.reduce((sum, c) => sum + c.weight, 0);
  let roll = random.next() * total;
  for (const candidate of candidates) {
    roll -= candidate.weight;
    if (roll < 0) return candidate;
  }
  return candidates[candidates.length - 1];
};

/** A fight against the monster: a lead (a caster for spells) and one to three others, rivals first. */
const monsterCandidate = (
  state: MatchState,
  free: Fighter[],
  phase: Phase,
): Candidate | undefined => {
  const { random } = state;
  let kind = random.pick(MONSTER_KINDS[phase]);
  let lead = kind.when?.caster
    ? free.find((f) => isCaster(state, f) && !hasAilment(f, 'silenced'))
    : free[0];
  if (!lead) {
    kind = random.pick(MONSTER_KINDS[phase].filter((k) => !k.when?.caster));
    lead = free[0];
  }
  // The monster makes allies of enemies: rivals are called first.
  const others = random
    .shuffle(free.filter((f) => f !== lead))
    .sort((x, y) => Number(friends(lead, x)) - Number(friends(lead, y)));
  const size = Math.min(others.length, 1 + random.int(3));
  if (!size) return undefined;
  return { kind, actors: [lead, ...others.slice(0, size)], weight: 1 };
};

/** A narrator's line between events (maintainer feedback): no rolls, no portraits. */
const announce = (id: string, actors: string[]): EventResult => ({
  eventId: `announce-${id}`,
  outcome: 'only',
  actors,
  defeated: [],
});

export const isAnnouncement = (event: EventResult) =>
  event.eventId.startsWith('announce-');

// --- Guests and decrees (spec 013) ------------------------------------------

const GUEST_CLASSES = {
  gladiator: [
    CharacterClasses.Warrior,
    CharacterClasses.Barbarian,
    CharacterClasses.Paladin,
    CharacterClasses.Ranger,
  ],
  wanderer: Object.values(CharacterClasses),
};

/** A guest drawn from the seed, so the same match always has the same guests. */
const makeGuest = (
  setup: ArenaSetup,
  role: 'gladiator' | 'wanderer',
  number: number,
): { contestant: Contestant; side: Side } => {
  const random = createRandom(`${setup.seed}:guest:${number}`);
  const taken = namesIn(setup);
  const draw = (): Character => {
    const { race, gender } = random.pick(compatibleRaceGenders({}));
    const alignments = Object.values(CharacterAlignments).filter(
      (a) => role === 'gladiator' || !a.endsWith('Evil'),
    );
    return {
      race,
      gender,
      characterClass: random.pick(GUEST_CLASSES[role]),
      alignment: random.pick(alignments),
      age: 18 + random.int(40),
      firstName: random.pick(firstNamesFor(race, gender)),
      lastName: random.pick(NAMES[race].last),
    };
  };
  let character = draw();
  for (let i = 0; i < 20 && taken.has(fullName(character)); i++) {
    character = draw();
  }
  const id = `guest-${number}`;
  const side: Side = { id: `guest:${id}`, kind: 'solo', ties: [] };
  const weapons = STARTING_ITEMS.filter((i) => i.kind === 'weapon');
  const contestant: Contestant = {
    id,
    character,
    sideId: side.id,
    guest: role,
    perks: [
      role === 'gladiator' ? 'perk-brute' : random.pick(STRENGTHS),
      random.pick(FLAWS),
    ],
    items:
      role === 'gladiator'
        ? [random.pick(weapons).id]
        : [random.pick(STARTING_ITEMS).id],
  };
  return { contestant, side };
};

/** Victories after which a guest gladiator has a price on their head. */
export const GUEST_DEFEATS = 3;

/** About one match in six gets a decree (spec 013 clarification). */
export const DECREE_CHANCE = 1 / 6;

const planDecree = (
  setup: ArenaSetup,
  limit: number,
): Pick<Decree, 'type' | 'round'> | undefined => {
  const random = createRandom(`${setup.seed}:decree`);
  if (random.next() >= DECREE_CHANCE) return undefined;
  const type = random.pick(['survive', 'relic', 'champion'] as const);
  const round = 3 + random.int(Math.max(1, Math.floor(limit / 2) - 2));
  return round < limit - 1 ? { type, round } : undefined;
};

/** About one match in four gets a monster (maintainer feedback). */
export const MONSTER_CHANCE = 1 / 4;
/** Periods a monster prowls before it goes back to its pit, unbeaten. */
export const MONSTER_PERIODS = 4;

const planMonster = (
  setup: ArenaSetup,
  limit: number,
): { id: string; round: number } | undefined => {
  const random = createRandom(`${setup.seed}:monster`);
  if (setup.contestants.length < 4 || random.next() >= MONSTER_CHANCE)
    return undefined;
  // A themed arena has its own monsters.
  const local = ARENA.monsters.filter(
    (m) => setup.theme && m.themes?.includes(setup.theme),
  );
  const { id } = random.pick(local.length ? local : ARENA.monsters);
  const round = 3 + random.int(Math.max(1, Math.floor(limit / 2) - 2));
  return round < limit - 1 ? { id, round } : undefined;
};

/** The setup with the guests who entered the match, for texts, cards and summaries. */
export const matchSetup = (setup: ArenaSetup, match: Match): ArenaSetup =>
  match.entrants.length
    ? {
        ...setup,
        contestants: [...setup.contestants, ...match.entrants],
        sides: [...setup.sides, ...match.entrantSides],
      }
    : setup;

/** Plays the whole match from the setup and its seed (spec 012 FR-011 to FR-018). */
export const simulate = (setup: ArenaSetup): Match => {
  const fighters = startFighters(setup);
  // A copy that grows with the guests.
  const live: ArenaSetup = {
    ...setup,
    contestants: [...setup.contestants],
    sides: [...setup.sides],
  };
  const entrants: Contestant[] = [];
  const entrantSides: Side[] = [];
  const all = Object.values(fighters);
  const state: MatchState = {
    setup: live,
    fighters,
    characters: Object.fromEntries(
      setup.contestants.map((c) => [c.id, c.character]),
    ),
    balance: teamBalance(setup),
    round: 0,
    limit: roundLimit(setup.contestants.length),
    rolls: [],
    bonds: {},
    grudges: {},
    dropped: [],
    guests: 0,
    used: {},
    cohesion: Object.fromEntries(
      setup.sides
        .filter((s) => s.kind === 'team')
        .map((s) => [s.id, COHESION_START]),
    ),
    causes: {},
    calm: 0,
    strays: [],
    tried: new Set(),
    random: createRandom(`${setup.seed}:match`),
  };
  state.enter = (role, host) => {
    const { contestant, side } = makeGuest(live, role, entrants.length + 1);
    live.contestants.push(contestant);
    live.sides.push(side);
    entrants.push(contestant);
    entrantSides.push(side);
    state.characters[contestant.id] = contestant.character;
    const skills = contestantSkills(live, contestant.id);
    const guest: Fighter = {
      id: contestant.id,
      sideId: role === 'wanderer' ? host.sideId : side.id,
      ...(role === 'wanderer' &&
        host.allianceId && { allianceId: host.allianceId }),
      skills,
      hp: skills.hp,
      maxHp: skills.hp,
      items: [...contestant.items],
      perks: [...contestant.perks],
      standing: true,
      defeats: 0,
      luckUsed: false,
      hunger: 0,
      wounds: [],
      fame: 0,
      ailments: [],
    };
    fighters[guest.id] = guest;
    all.push(guest);
    return guest;
  };
  const plan = planDecree(setup, state.limit);
  const monsterPlan = planMonster(setup, state.limit);
  // Meals found off-screen, on their own stream so they never change the story's dice.
  const meals = createRandom(`${setup.seed}:meals`);
  // When each contestant was last in the story: the least seen act first.
  const lastSeen = new Map<string, number>();
  // Teams whose last member has just fallen get a line of their own.
  const gone = new Set<string>();
  const teamsOut = (result: EventResult) =>
    result.defeated.flatMap((id) => {
      const sideId = fighters[id].sideId;
      const team = live.sides.find((s) => s.id === sideId && s.kind === 'team');
      if (!team || gone.has(sideId)) return [];
      if (all.some((f) => f.standing && f.sideId === sideId)) return [];
      gone.add(sideId);
      // Named after an original member: a guest who joined has another side.
      const member = live.contestants.find((c) => c.sideId === sideId)!;
      return [announce('team-out', [member.id])];
    });
  // When a teammate or partner falls, someone swears revenge (spec 014 FR-002).
  // Several foes out at once by the same hand: the narrator cheers (maintainer feedback).
  const multiKills = (result: EventResult) => {
    const byKiller = new Map<string, number>();
    for (const id of result.defeated) {
      const killer = fighters[id].defeatedBy;
      if (killer) byKiller.set(killer, (byKiller.get(killer) ?? 0) + 1);
    }
    return [...byKiller]
      .filter(([, n]) => n >= 2)
      .map(([killer, n]) => ({ ...announce('multikill', [killer]), count: n }));
  };
  // After three victories, the arena masters put a price on a guest
  // gladiator's head: coalitions hunt them, and whoever brings them down
  // claims the bounty (maintainer feedback).
  const posted = new Set<string>();
  const bounties = (result: EventResult) => [
    ...result.defeated.flatMap((id) => {
      if (state.bounty !== id) return [];
      state.bounty = undefined;
      const hunter = fighters[id].defeatedBy;
      const claimer = hunter ? fighters[hunter] : undefined;
      if (!claimer?.standing) return [];
      claimer.hp = claimer.maxHp;
      changeFame(claimer, 3);
      return [announce('bounty-claimed', [claimer.id, id])];
    }),
    ...entrants
      .map((c) => fighters[c.id])
      .filter(
        (f) =>
          f.standing &&
          !state.bounty &&
          !posted.has(f.id) &&
          f.defeats >= GUEST_DEFEATS &&
          entrants.find((c) => c.id === f.id)?.guest === 'gladiator',
      )
      .slice(0, 1)
      .map((f) => {
        posted.add(f.id);
        state.bounty = f.id;
        return announce('bounty', [f.id]);
      }),
  ];
  // The commentator: first blood, a comeback, the favourite's fall.
  let bloodied = false;
  const commentOn = (
    result: EventResult,
    before: Round['after'],
  ): EventResult | undefined => {
    const byHand = result.defeated.filter((id) => fighters[id].defeatedBy);
    if (!byHand.length) return undefined;
    const victim = byHand[0];
    const killer = fighters[victim].defeatedBy!;
    if (!bloodied) {
      bloodied = true;
      return announce('first-blood', [killer, victim]);
    }
    const was = before[killer];
    if (was && was.standing && was.hp <= was.maxHp / 4)
      return announce('comeback', [killer, victim]);
    const fame = before[victim]?.fame ?? 0;
    const favourite = all.every(
      (f) => f.id === victim || (before[f.id]?.fame ?? f.fame) <= fame,
    );
    if (fame >= FAVOURITE && favourite)
      return announce('upset', [killer, victim]);
    return undefined;
  };
  const sworn = new Set<string>();
  const oaths = (result: EventResult) =>
    result.defeated.slice(0, 1).flatMap((id) => {
      const fallen = fighters[id];
      const killer = fallen.defeatedBy && fighters[fallen.defeatedBy];
      if (!killer || !killer.standing) return [];
      // Only a partner or a close friend swears, once in the match.
      const avenger = all.find(
        (f) =>
          f.standing &&
          f !== killer &&
          f.sideId !== killer.sideId &&
          !sworn.has(f.id) &&
          (f.partner === id ||
            (sameSide(f, fallen) && friendly(state, f, fallen))),
      );
      if (!avenger) return [];
      sworn.add(avenger.id);
      return [announce('oath', [avenger.id, killer.id])];
    });
  const rounds: Round[] = [];
  const phaseOf = (n: number): Phase => (n % 2 === 1 ? 'day' : 'night');
  const standingIds = () => all.filter((f) => f.standing).map((f) => f.id);

  while (
    !state.winner &&
    standingSides(all).size > 1 &&
    state.round < state.limit
  ) {
    state.round++;
    const phase = phaseOf(state.round);
    const events: EventResult[] = [];
    // The narrator introduces a themed arena (spec 016).
    if (state.round === 1 && setup.theme && themeOf(state))
      events.push(announce(`theme-${setup.theme}`, []));
    if (state.round === 1 && setup.season && seasonOf(state))
      events.push(announce(`season-${setup.season}`, []));
    if (plan?.round === state.round && standingSides(all).size > 2) {
      // The arena masters change the rules (spec 013 FR-005).
      const maxDefeats = Math.max(...all.map((f) => f.defeats));
      const lastNight = state.limit - 1 - ((state.limit - 1) % 2);
      const goal =
        plan.type === 'survive'
          ? Math.min(lastNight, state.round + 4 - ((state.round + 4) % 2))
          : plan.type === 'champion'
            ? Math.max(2, maxDefeats + 2)
            : 0;
      if (plan.type !== 'survive' || goal > state.round) {
        state.decree = { ...plan, goal };
        events.push({
          ...announce(`decree-${plan.type}`, []),
          ...(plan.type === 'survive' && { count: goal / 2 + 1 }),
          ...(plan.type === 'champion' && { count: goal }),
        });
      }
    }
    // The arena masters release a monster (maintainer feedback).
    if (
      monsterPlan?.round === state.round &&
      all.filter((f) => f.standing).length >= 3
    ) {
      const { hp } = monsterOf(monsterPlan.id);
      state.monster = { id: monsterPlan.id, hp, maxHp: hp, since: state.round };
      events.push(announce(monsterPlan.id, []));
    }
    // The commentator reacts at most once per period (maintainer feedback).
    let commented = false;
    const free = state.random
      .shuffle(all.filter((f) => f.standing))
      .sort((x, y) => (lastSeen.get(x.id) ?? 0) - (lastSeen.get(y.id) ?? 0));
    // Big arenas tell more per period (spec 014 FR-007).
    const extra = Math.min(3, Math.floor(Math.max(0, free.length - 12) / 10));
    const count =
      MIN_EVENTS + extra + state.random.int(MAX_EVENTS - MIN_EVENTS + 1);
    // After a long lull, the crowd grows restless (FR-005).
    if (state.calm === 3) events.push(announce('restless', []));
    const told = () => events.filter((e) => !isAnnouncement(e)).length;
    const play = (chosen: Candidate) => {
      state.rolls = [];
      const before = stateOf(chosen.actors);
      const result = resolveEvent(state, chosen.kind, chosen.actors);
      if (chosen.figure !== undefined) result.figure = chosen.figure;
      const actors = result.actors.map((id) => fighters[id]);
      result.before = { ...stateOf(actors), ...before };
      result.after = stateOf(actors);
      if (state.rolls.length) result.rolls = state.rolls;
      events.push(result);
      events.push(...teamsOut(result));
      events.push(...oaths(result));
      events.push(...multiKills(result));
      if (!commented) {
        const comment = commentOn(result, before);
        if (comment) {
          events.push(comment);
          commented = true;
        }
      }
      events.push(...bounties(result));
      for (const id of result.actors) lastSeen.set(id, state.round);
      state.used[chosen.kind.id] = (state.used[chosen.kind.id] ?? 0) + 1;
      const fame = FAME[chosen.kind.type];
      if (fame && !FAILED.includes(result.outcome))
        changeFame(chosen.actors[0], fame);
      for (const f of chosen.actors) {
        const index = free.indexOf(f);
        if (index >= 0) free.splice(index, 1);
      }
      const decree = state.decree;
      if (decree?.type === 'champion') {
        const champion = all.find(
          (f) => f.standing && f.defeats >= decree.goal,
        );
        if (champion) state.winner = { sideId: champion.sideId };
      }
    };
    const going = () => !state.winner && standingSides(all).size > 1;
    // While a monster prowls, it is the period's first event.
    const beast = prowling(state) && monsterCandidate(state, free, phase);
    if (beast) play(beast);
    while (going() && free.length && told() < count) {
      const a = free[0];
      const candidates = candidatesFor(state, a, free, phase);
      // Someone who suffers often looks for a cure first (spec 015).
      const remedies = candidates.filter((c) => c.kind.type === 'remedy');
      const chosen = pickWeighted(
        state.random,
        remedies.length && state.random.next() < 0.4 ? remedies : candidates,
      );
      play(chosen);
    }
    // An unbeaten monster goes back to its pit after a while.
    const still = prowling(state);
    if (still && state.round - still.since + 1 >= MONSTER_PERIODS) {
      still.left = true;
      events.push(announce('monster-leaves', []));
    }
    // Ailments bite, pass or spread; strays leave after a while (spec 015).
    for (const f of all) {
      if (!f.standing) continue;
      for (const x of f.ailments) {
        if (x.id === 'poisoned' || x.id === 'bleeding')
          f.hp = Math.max(1, f.hp - 2);
        if (x.id === 'sick' && meals.next() < 0.2) {
          const mate = all.find((g) => g !== f && g.standing && sameSide(g, f));
          if (mate) inflict(state, mate, 'sick');
        }
      }
      f.ailments = f.ailments.filter(
        (x) => x.until === undefined || x.until > state.round,
      );
    }
    state.strays = state.strays.filter((s) => s.since + 3 > state.round);
    // Hunger grows with every period (spec 013 FR-003).
    for (const f of all) {
      // An iron stomach only gets hungry every other period.
      if (!f.standing) continue;
      // Off-screen, everyone looks for food: a survival check (maintainer feedback).
      const plenty = seasonOf(state)?.meals ?? 0;
      if (check(skillValue(state, f, 'survival'), plenty, meals).success) {
        f.hunger = 0;
        continue;
      }
      if (hasPerkTag(f, 'iron-stomach') && state.round % 2) continue;
      f.hunger++;
      // A glutton gets hungry faster.
      if (hasPerkTag(f, 'glutton') && state.round % 2 === 0) f.hunger++;
    }
    // The narrator sums up the period: who left the arena, or nobody.
    const fallen = events.flatMap((e) => (isAnnouncement(e) ? [] : e.defeated));
    state.calm = fallen.length ? 0 : state.calm + 1;
    events.push(
      announce(`${fallen.length ? 'recap' : 'quiet'}-${phase}`, fallen),
    );
    if (
      state.decree?.type === 'survive' &&
      state.round === state.decree.goal &&
      standingSides(all).size > 1
    ) {
      state.winner = {
        sideId: all.find((f) => f.standing)!.sideId,
        shared: true,
      };
    }
    if (state.winner && state.decree) {
      const winners = state.winner.shared
        ? standingIds()
        : all
            .filter((f) => f.standing && f.sideId === state.winner!.sideId)
            .map((f) => f.id);
      events.push(announce(`decree-won-${state.decree.type}`, winners));
    }
    rounds.push({ number: state.round, phase, events, after: stateOf(all) });
  }

  if (!state.winner && standingSides(all).size > 1) {
    // The finale: duels between the last sides until one remains, the winner
    // of each duel facing the next opponent (maintainer feedback).
    state.round++;
    const events: EventResult[] = [announce('finale', standingIds())];
    let champion: Fighter | undefined;
    while (standingSides(all).size > 1) {
      const standing = state.random.shuffle(all.filter((f) => f.standing));
      const a = champion?.standing ? champion : standing[0];
      const b = standing.find((f) => f.sideId !== a.sideId)!;
      if (champion) events.push(announce('next-duel', [a.id, b.id]));
      const honour = isGood(state, a) && isGood(state, b);
      const kind = ARENA.events.find(
        (e) => e.type === 'finale' && (e.when?.alignment === 'good') === honour,
      )!;
      state.rolls = [];
      const before = stateOf([a, b]);
      const result = resolveEvent(state, kind, [a, b]);
      result.before = before;
      if (!result.defeated.length) {
        // Nobody fell after a long duel: the more wounded yields.
        const loser = a.hp / a.maxHp < b.hp / b.maxHp ? a : b;
        const winner = loser === a ? b : a;
        loser.hp = 0;
        loser.standing = false;
        leaveArena(state, loser);
        loser.defeatedRound = state.round;
        loser.defeatedBy = winner.id;
        winner.defeats++;
        result.outcome = loser === a ? 'defeated' : 'defeat';
        result.defeated = [loser.id];
      }
      result.notable = true;
      result.after = stateOf([a, b]);
      events.push(result);
      champion = a.standing ? a : b;
    }
    rounds.push({
      number: state.round,
      phase: phaseOf(state.round),
      events,
      after: stateOf(all),
    });
  }

  const winnerSideId =
    state.winner?.sideId ?? all.find((f) => f.standing)!.sideId;
  // The narrator closes the games with the winners' names (maintainer feedback).
  const champions = all.filter(
    (f) => f.standing && (state.winner?.shared || f.sideId === winnerSideId),
  );
  rounds.at(-1)?.events.push(
    announce(
      'end',
      champions.map((f) => f.id),
    ),
  );
  return {
    rounds,
    winnerSideId,
    fighters,
    entrants,
    entrantSides,
    ...(state.decree && { decree: state.decree }),
    ...(state.winner?.shared && { shared: true }),
    ...(state.monster && {
      monster: {
        id: state.monster.id,
        round: state.monster.since,
        ...(state.monster.slain && { slain: true }),
      },
    }),
  };
};

export type MatchSummary = {
  /** Contestants of the winning side, standing ones first. */
  winners: string[];
  /** Every contestant: defeats caused and the round they fell (none for survivors). */
  rows: { id: string; defeats: number; defeatedRound?: number }[];
  /** Up to five notable moments, in the order they happened. */
  moments: EventResult[];
  /** The winners are a couple formed during the match. */
  couple: boolean;
  /** Everyone standing won together (a survival decree, spec 013). */
  shared: boolean;
  /** The decree that changed the end, if any. */
  decree?: Decree['type'];
  /** The round of the finale, if the match had one. */
  finaleRound?: number;
};

const MAX_MOMENTS = 5;

/** The end of a match: winner, defeats and notable moments (spec 012 FR-017). */
export const summarize = (setup: ArenaSetup, match: Match): MatchSummary => {
  const fighters = Object.values(match.fighters);
  const winners = fighters
    .filter((f) =>
      match.shared ? f.standing : f.sideId === match.winnerSideId,
    )
    .sort((a, b) => Number(b.standing) - Number(a.standing))
    .map((f) => f.id);
  const rows = matchSetup(setup, match)
    .contestants.map((c) => match.fighters[c.id])
    .map((f) => ({
      id: f.id,
      defeats: f.defeats,
      ...(f.defeatedRound !== undefined && { defeatedRound: f.defeatedRound }),
    }))
    .sort(
      (a, b) =>
        (b.defeatedRound ?? Infinity) - (a.defeatedRound ?? Infinity) ||
        b.defeats - a.defeats,
    );
  const events = match.rounds
    .flatMap((r) => r.events)
    .filter((e) => !isAnnouncement(e));
  const notable = events.filter((e) => e.notable);
  // Defeats by another contestant make better moments than those by the arena.
  const byHand = (e: EventResult) =>
    e.defeated.some((id) => match.fighters[id].defeatedBy !== undefined);
  const defeats = events
    .filter((e) => !e.notable && e.defeated.length)
    .sort((x, y) => Number(byHand(x)) - Number(byHand(y)));
  // Notable moments first, then the latest defeats, and always the last event.
  const chosen = new Set<EventResult>(notable.slice(-(MAX_MOMENTS - 1)));
  for (const e of defeats.reverse()) {
    if (chosen.size >= MAX_MOMENTS - 1) break;
    chosen.add(e);
  }
  const last = events.at(-1);
  if (last) chosen.add(last);
  for (const e of [...events].reverse()) {
    if (chosen.size >= 3) break;
    chosen.add(e);
  }
  const moments = events.filter((e) => chosen.has(e)).slice(-MAX_MOMENTS);
  const finaleRound = match.rounds.find((r) =>
    r.events.some((e) => e.eventId.startsWith('event-finale')),
  )?.number;
  return {
    winners,
    rows,
    moments,
    couple: !match.shared && match.winnerSideId.startsWith('couple:'),
    shared: !!match.shared,
    ...(match.decree && { decree: match.decree.type }),
    ...(finaleRound !== undefined && { finaleRound }),
  };
};

export type FillShape = number | 'mixed';

/**
 * Fills the arena up to `target` contestants with random characters: solos
 * (shape 1), random parties of `shape` members, or a mix of both.
 */
export const fillRoster = (
  setup: ArenaSetup,
  target: number,
  shape: FillShape,
  locale: Locale,
  random: Random = createRandom(newSeed()),
): ArenaSetup => {
  let next = setup;
  const goal = Math.min(MAX_CONTESTANTS, target);
  while (next.contestants.length < goal) {
    const left = goal - next.contestants.length;
    const size = Math.min(left, shape === 'mixed' ? 1 + random.int(4) : shape);
    next =
      size < 2
        ? addRandom(next, 1)
        : addParty(
            next,
            fresh(
              next,
              () => generateParty({ size }),
              (party) => party.members.map((m) => fullName(m.character)),
            ),
            locale,
          );
  }
  return next;
};

// --- Tournaments (spec 016) ---------------------------------------------------

/** Match `n` of a tournament: the same roster, its own seed. */
/** The arena and the season drawn for a match (the n-th of a tournament), when asked to. */
const withDraws = (
  setup: ArenaSetup,
  match: ArenaSetup,
  n?: number,
): ArenaSetup => {
  const draw = (what: string, ids: string[]) =>
    createRandom(`${setup.seed}:${what}${n === undefined ? '' : `:${n}`}`).pick(
      [undefined, ...ids],
    );
  if (setup.randomTheme || setup.tournament?.randomArena) {
    // Classic or one of the themes.
    const theme = draw(
      'arena',
      ARENA.themes.map((t) => t.id),
    );
    if (theme) match.theme = theme;
    else delete match.theme;
  }
  if (setup.randomSeason) {
    const season = draw(
      'season',
      ARENA.seasons.map((s) => s.id),
    );
    if (season) match.season = season;
    else delete match.season;
  }
  return match;
};

export const tournamentMatch = (setup: ArenaSetup, n: number): ArenaSetup =>
  withDraws(setup, { ...setup, seed: `${setup.seed}:${n}` }, n);

/** The setup of the match to play: the tournament's current match, arena and season drawn. */
export const playedSetup = (setup: ArenaSetup): ArenaSetup =>
  setup.tournament
    ? tournamentMatch(setup, setup.tournament.current)
    : withDraws(setup, { ...setup });

/** Points for a match: 5 for a win, 1 per foe defeated, 1 for reaching the finale. */
export const POINTS = { win: 5, defeat: 1, finale: 1 } as const;

export type Standing = {
  id: string;
  points: number;
  wins: number;
  defeats: number;
};

/** Standings after matches 0 to `upTo` (recomputed from the seeds, never stored). */
export const tournamentStandings = (
  setup: ArenaSetup,
  upTo: number,
): Standing[] => {
  const rows = new Map<string, Standing>(
    setup.contestants.map((c) => [
      c.id,
      { id: c.id, points: 0, wins: 0, defeats: 0 },
    ]),
  );
  // A roster that cannot start yet (a tournament chosen before adding fighters) has no matches.
  if (!canStart(setup).ok) return [...rows.values()];
  for (let n = 0; n <= upTo; n++) {
    const played = tournamentMatch(setup, n);
    const match = simulate(played);
    const { winners } = summarize(played, match);
    const finale = match.rounds
      .at(-1)
      ?.events.find((e) => e.eventId === 'announce-finale');
    for (const row of rows.values()) {
      const fighter = match.fighters[row.id];
      const won = winners.includes(row.id);
      row.wins += won ? 1 : 0;
      row.defeats += fighter.defeats;
      row.points +=
        (won ? POINTS.win : 0) +
        fighter.defeats * POINTS.defeat +
        (finale?.actors.includes(row.id) ? POINTS.finale : 0);
    }
  }
  return [...rows.values()].sort(
    (a, b) => b.points - a.points || b.wins - a.wins || b.defeats - a.defeats,
  );
};
