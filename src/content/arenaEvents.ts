import type {
  AilmentId,
  ArenaSetup,
  Decree,
  Wound,
  EventResult,
  Fighter,
  RollRecord,
  Skill,
} from '../types/arena';
import type { Character } from '../types/character';
import { ARENA, type ArenaEventKind } from './data';
import type { Random } from './random';
import { check, clamp } from './skills';

/** Everything an event needs to know about the match while it runs. */
export type MatchState = {
  setup: ArenaSetup;
  fighters: Record<string, Fighter>;
  characters: Record<string, Character>;
  /** Bonus to every check from the team's balance (spec 008), by contestant id. */
  balance: Record<string, number>;
  round: number;
  /** Round after which the arena forces the finale. */
  limit: number;
  random: Random;
  /** Rolls of the event being resolved. */
  rolls: RollRecord[];
  /** How close two fighters have grown, by `pairKey` (couples form from it). */
  bonds: Record<string, number>;
  /** Items left behind by contestants who are out, for others to pick up. */
  dropped: string[];
  /** Wrongs remembered: grudges[a][b] = why a resents b. */
  grudges: Record<string, Record<string, 'personal' | 'friend'>>;
  /** The end condition changed by the arena masters (spec 013). */
  decree?: Decree;
  /** Set when a decree's goal is reached: the match ends at once. */
  winner?: { sideId: string; shared?: boolean };
  /** Brings a guest into the arena (spec 013); a wanderer joins the host's side. */
  enter?: (guest: 'gladiator' | 'wanderer', host: Fighter) => Fighter;
  /** Guests already entered. */
  guests: number;
  /** Times each event kind was told: told ones become rarer (spec 014). */
  used: Record<string, number>;
  /** Each team's cohesion, 0–10 (spec 014). */
  cohesion: Record<string, number>;
  /** Why a resents b: causes[a][b] (spec 014). */
  causes: Record<string, Record<string, GrudgeCause>>;
  /** Periods in a row without anyone leaving the arena. */
  calm: number;
  /** Companions whose master has fallen: adoptable, or out for revenge (spec 015). */
  strays: Stray[];
  /** The monster released in the arena, while it lives (maintainer feedback). */
  monster?: MonsterState;
  /** Remedies that failed, as `kind:contestant`: not tried again. */
  tried: Set<string>;
  /** The body part named by the event being told: where its wounds go. */
  part?: Wound;
  /** The guest gladiator with a price on their head. */
  bounty?: string;
};

export type MonsterState = {
  id: string;
  hp: number;
  maxHp: number;
  /** The round it entered the arena. */
  since: number;
  slain?: boolean;
  /** It went back to its pit, unbeaten. */
  left?: boolean;
};

/** The monster, while it prowls the arena. */
export const prowling = (state: MatchState) =>
  state.monster && !state.monster.slain && !state.monster.left
    ? state.monster
    : undefined;

export type Stray = {
  animalId: string;
  master: string;
  since: number;
  /** Round of its last event: one per period. */
  seen?: number;
};

/** How long ailments last, in periods (none: until cured). */
export const AILMENT_PERIODS: Partial<Record<AilmentId, number>> = {
  blinded: 2,
  silenced: 3,
  frightened: 2,
  bleeding: 2,
  sick: 4,
};

const originalSideOf = (state: MatchState, f: Fighter) =>
  contestantOf(state, f.id)?.sideId;

export const hasAilment = (f: Fighter, id: AilmentId) =>
  f.ailments.some((x) => x.id === id);

export const inflict = (state: MatchState, f: Fighter, id: AilmentId) => {
  if (!f.standing || hasAilment(f, id)) return;
  const periods = AILMENT_PERIODS[id];
  f.ailments.push({
    id,
    ...(periods !== undefined && { until: state.round + periods - 1 }),
  });
};

export const removeAilment = (f: Fighter, id: AilmentId) => {
  f.ailments = f.ailments.filter((x) => x.id !== id);
};

/** Skills each ailment hampers, and by how much. */
const AILING: Partial<Record<AilmentId, Partial<Record<Skill, number>>>> = {
  sick: { endurance: 10, athletics: 10 },
  blinded: { perception: 20, ranged: 20 },
  exhausted: { athletics: 5, melee: 5, endurance: 5, stealth: 5 },
  frightened: { intimidation: 10 },
};

export type GrudgeCause = 'hurt' | 'theft' | 'betrayal' | 'friend';

export const COHESION_START = 5;
export const FAVOURITE = 2;
export const BOOED = -2;

export const cohesionOf = (state: MatchState, f: Fighter) =>
  state.cohesion[f.sideId] ?? COHESION_START;

/** Changes a team's cohesion (solos and couples have none). */
export const changeCohesion = (
  state: MatchState,
  sideId: string,
  amount: number,
) => {
  if (!(sideId in state.cohesion)) return;
  state.cohesion[sideId] = Math.max(
    0,
    Math.min(10, state.cohesion[sideId] + amount),
  );
};

export const changeFame = (f: Fighter, amount: number) => {
  f.fame = Math.max(-5, Math.min(5, f.fame + amount));
};

/** Skills each wound hampers (spec 014 FR-003). */
const WOUNDED_SKILLS: Record<Wound, Skill[]> = {
  leg: ['athletics', 'stealth'],
  arm: ['melee', 'ranged'],
  head: ['perception', 'lore'],
};

/** A heavy blow that does not defeat may leave a wound. */
const maybeWound = (state: MatchState, f: Fighter, amount: number) => {
  if (amount < 9 || f.wounds.length >= 2 || state.random.next() >= 0.25) return;
  // A snake bites a leg: that leg is hurt, or nothing (maintainer feedback).
  if (state.part) {
    if (!f.wounds.includes(state.part)) f.wounds.push(state.part);
    return;
  }
  const free = (['leg', 'arm', 'head'] as const).filter(
    (w) => !f.wounds.includes(w),
  );
  f.wounds.push(state.random.pick(free));
};

/** Care closes one wound, or else eases an ailment (a curse needs a blessing). */
const cure = (f: Fighter) => {
  if (f.wounds.length) {
    f.wounds = f.wounds.slice(1);
    return;
  }
  const ailment = f.ailments.find((x) => x.id !== 'cursed');
  if (ailment) removeAilment(f, ailment.id);
};

/** At most two guests per match (spec 013 FR-004). */
export const MAX_GUESTS = 2;

export const pairKey = (a: Fighter, b: Fighter) =>
  a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;

/** Bond a couple needs to form (research R11). */
export const COUPLE_BOND = 3;

export const bondOf = (state: MatchState, a: Fighter, b: Fighter) =>
  state.bonds[pairKey(a, b)] ?? 0;

const addBond = (state: MatchState, a: Fighter, b: Fighter, amount: number) => {
  state.bonds[pairKey(a, b)] = bondOf(state, a, b) + amount;
};

/** a remembers a wrong done by b (a personal one is never downgraded). */
const addGrudge = (
  state: MatchState,
  a: Fighter,
  b: Fighter,
  why: 'personal' | 'friend',
  cause: GrudgeCause = why === 'friend' ? 'friend' : 'hurt',
) => {
  if (a.id === b.id) return;
  const list = (state.grudges[a.id] ??= {});
  if (list[b.id] !== 'personal') list[b.id] = why;
  // A theft or a betrayal is remembered over a mere blow.
  const causes = (state.causes[a.id] ??= {});
  if (!causes[b.id] || cause !== 'hurt') causes[b.id] = cause;
};

export const causeOf = (state: MatchState, a: Fighter, b: Fighter) =>
  state.causes[a.id]?.[b.id];

export const grudgeOf = (state: MatchState, a: Fighter, b: Fighter) =>
  state.grudges[a.id]?.[b.id];

const FRIENDLY_TIES = [
  'tie-life-debt',
  'tie-childhood',
  'tie-blood-oath',
  'tie-mentor',
  'tie-admiration',
];
const HOSTILE_TIES = [
  'tie-rivals',
  'tie-betrayal',
  'tie-suspicion',
  'tie-family-feud',
];

const PHYSICAL: Skill[] = ['melee', 'athletics', 'stealth', 'endurance'];

// Lookups by id: the engine asks for them in its hottest loops.
const PERKS = new Map(ARENA.perks.map((p) => [p.id, p]));
const ITEMS = new Map(ARENA.items.map((i) => [i.id, i]));
const ANIMALS = new Map(ARENA.animals.map((x) => [x.id, x]));
const MONSTERS = new Map(ARENA.monsters.map((x) => [x.id, x]));
export const monsterOf = (id: string) => MONSTERS.get(id)!;
const perk = (id: string) => PERKS.get(id);
/** A perk or an item with this tag. */
const hasTag = (f: Fighter, tag: string) =>
  hasPerkTag(f, tag) || hasItemTag(f, tag);
const item = (id: string) => ITEMS.get(id);
export const animal = (id: string) => ANIMALS.get(id);

/** Hunger from which checks get harder, and the harm starts (spec 013 FR-003). */
export const HUNGRY = 3;
export const STARVING = 5;

export const hasPerkTag = (f: Fighter, tag: string) =>
  f.perks.some((p) => perk(p)?.tags?.includes(tag));

export const hasItemTag = (f: Fighter, tag: string) =>
  f.items.some((i) => item(i)?.tags?.includes(tag));

export const isWounded = (f: Fighter) => f.hp <= f.maxHp / 2;

// --- Skill values ------------------------------------------------------------

/** A fighter's chance for a skill: rolled value, perks, items, team balance, wounds. */
export const skillValue = (state: MatchState, f: Fighter, skill: Skill) => {
  let value = f.skills.values[skill];
  for (const p of f.perks) value += perk(p)?.bonuses?.[skill] ?? 0;
  for (const i of f.items) value += item(i)?.bonuses?.[skill] ?? 0;
  value += state.balance[f.id] ?? 0;
  if (f.companion) value += animal(f.companion)?.bonuses?.[skill] ?? 0;
  // The season's magic: stronger under the full moon, wild in an eclipse.
  if (skill === 'magic') {
    const phase = state.round % 2 === 1 ? 'day' : 'night';
    value += seasonOf(state)?.magic?.[phase] ?? 0;
  }
  if (isWounded(f) && PHYSICAL.includes(skill)) value -= 10;
  for (const w of f.wounds) if (WOUNDED_SKILLS[w].includes(skill)) value -= 10;
  for (const x of f.ailments) value -= AILING[x.id]?.[skill] ?? 0;
  if (f.hunger >= STARVING) value -= 10;
  else if (f.hunger >= HUNGRY) value -= 5;
  return value;
};

/** A check for a fighter; a Lucky fighter rerolls their first failure of the match. */
export const fighterCheck = (
  state: MatchState,
  f: Fighter,
  skill: Skill,
  modifier = 0,
) => {
  const value = skillValue(state, f, skill);
  const chance = clamp(value + modifier);
  const first = check(value, modifier, state.random);
  state.rolls.push({ actor: f.id, skill, chance, ...first });
  // A curse rolls again and keeps the worse (spec 015).
  if (first.success && hasAilment(f, 'cursed')) {
    const second = check(value, modifier, state.random);
    state.rolls.push({ actor: f.id, skill, chance, ...second, reroll: true });
    if (!second.success) return second;
  }
  // An unlucky fighter sees one success of the match turn into a failure.
  if (first.success && !f.luckUsed && hasPerkTag(f, 'unlucky')) {
    f.luckUsed = true;
    const second = check(value, modifier, state.random);
    state.rolls.push({ actor: f.id, skill, chance, ...second, reroll: true });
    return second;
  }
  if (first.success || f.luckUsed || !hasPerkTag(f, 'reroll')) return first;
  f.luckUsed = true;
  const second = check(value, modifier, state.random);
  state.rolls.push({ actor: f.id, skill, chance, ...second, reroll: true });
  return second;
};

// --- Relations -------------------------------------------------------------

// Ties by pair, computed once per match (the engine asks very often).
const tieCache = new WeakMap<ArenaSetup, Map<string, string[]>>();
const tiesOf = (state: MatchState, a: Fighter, b: Fighter) => {
  let ties = tieCache.get(state.setup);
  if (!ties) {
    ties = new Map();
    for (const t of state.setup.sides.flatMap((s) => s.ties)) {
      const key = t.from < t.to ? `${t.from}|${t.to}` : `${t.to}|${t.from}`;
      ties.set(key, [...(ties.get(key) ?? []), t.type]);
    }
    tieCache.set(state.setup, ties);
  }
  return ties.get(pairKey(a, b)) ?? [];
};

/** A contestant of the match (guests included), by id. */
const contestantCache = new WeakMap<
  ArenaSetup,
  Map<string, ArenaSetup['contestants'][number]>
>();
export const contestantOf = (state: MatchState, id: string) => {
  let byId = contestantCache.get(state.setup);
  if (!byId || byId.size !== state.setup.contestants.length) {
    byId = new Map(state.setup.contestants.map((c) => [c.id, c]));
    contestantCache.set(state.setup, byId);
  }
  return byId.get(id);
};

export const friendly = (state: MatchState, a: Fighter, b: Fighter) =>
  tiesOf(state, a, b).some((t) => FRIENDLY_TIES.includes(t));

export const hostile = (state: MatchState, a: Fighter, b: Fighter) =>
  tiesOf(state, a, b).some((t) => HOSTILE_TIES.includes(t));

export const sameSide = (a: Fighter, b: Fighter) => a.sideId === b.sideId;

export const allied = (a: Fighter, b: Fighter) =>
  !!a.allianceId && a.allianceId === b.allianceId;

/** Fighters who never attack each other: teammates while the team holds, and allies. */
export const friends = (a: Fighter, b: Fighter) =>
  sameSide(a, b) || allied(a, b);

const alignment = (state: MatchState, f: Fighter) =>
  state.characters[f.id].alignment;

export const isGood = (state: MatchState, f: Fighter) =>
  alignment(state, f).endsWith('Good');
export const isEvil = (state: MatchState, f: Fighter) =>
  alignment(state, f).endsWith('Evil');
const isChaotic = (state: MatchState, f: Fighter) =>
  alignment(state, f).startsWith('Chaotic');

export const isCaster = (state: MatchState, f: Fighter) =>
  !hasAilment(f, 'silenced') &&
  (ARENA.skills.casters.includes(state.characters[f.id].characterClass) ||
    hasPerkTag(f, 'caster') ||
    hasItemTag(f, 'magic'));

const canShoot = (state: MatchState, f: Fighter) =>
  hasItemTag(f, 'ranged') || state.characters[f.id].characterClass === 'Ranger';

// --- Conditions -------------------------------------------------------------

/** Whether an event kind fits actor a (the partners are checked separately). */
export const seasonOf = (state: MatchState) =>
  state.setup.season
    ? ARENA.seasons.find((s) => s.id === state.setup.season)
    : undefined;

export const themeOf = (state: MatchState) =>
  state.setup.theme
    ? ARENA.themes.find((t) => t.id === state.setup.theme)
    : undefined;

/** Conditions that never change during a match: arena, alignment, perk, class, role. */
export const fitsForever = (
  state: MatchState,
  kind: ArenaEventKind,
  a: Fighter,
) => {
  if (kind.themes && !kind.themes.includes(state.setup.theme ?? ''))
    return false;
  if (kind.seasons && !kind.seasons.includes(state.setup.season ?? ''))
    return false;
  const when = kind.when;
  if (!when) return true;
  if (when.alignment === 'good' && !isGood(state, a)) return false;
  if (when.alignment === 'evil' && !isEvil(state, a)) return false;
  if (when.alignment === 'chaotic' && !isChaotic(state, a)) return false;
  if (when.alignment === 'not-good' && isGood(state, a)) return false;
  if (when.perk && !a.perks.includes(when.perk)) return false;
  if (
    when.classes &&
    !when.classes.includes(state.characters[a.id].characterClass)
  )
    return false;
  if (when.role && contestantOf(state, a.id)?.role !== when.role) return false;
  return true;
};

const NO_CONDITIONS: NonNullable<ArenaEventKind['when']> = {};

/** Whether an event kind fits actor a now (`fitsForever` is checked apart). */
export const fitsNow = (
  state: MatchState,
  kind: ArenaEventKind,
  a: Fighter,
) => {
  const when = kind.when ?? NO_CONDITIONS;
  if (when.minRound && state.round < when.minRound) return false;
  if (when.itemTag && !hasItemTag(a, when.itemTag)) return false;
  if (
    when.wounded !== undefined &&
    kind.actors === 1 &&
    when.wounded !== isWounded(a)
  )
    return false;
  if (when.caster && !isCaster(state, a)) return false;
  if (when.companion !== undefined && when.companion !== !!a.companion)
    return false;
  if (when.hunger !== undefined && a.hunger < when.hunger) return false;
  if (when.wound && !a.wounds.includes(when.wound)) return false;
  if (when.ailment && !hasAilment(a, when.ailment)) return false;
  if (when.fame === 'favourite' && a.fame < FAVOURITE) return false;
  if (when.fame === 'booed' && a.fame > BOOED) return false;
  if (when.cohesion) {
    if (!(a.sideId in state.cohesion)) return false;
    const c = cohesionOf(state, a);
    if (when.cohesion === 'high' && c < 7) return false;
    if (when.cohesion === 'low' && c > 3) return false;
  }
  if (kind.craft && !kind.craft.from.every((i) => a.items.includes(i)))
    return false;
  if (when.relic) {
    if (state.decree?.type !== 'relic' || state.winner) return false;
    const holder = Object.values(state.fighters).find((f) => f.relic);
    if (when.relic === 'free' && holder) return false;
    if (when.relic === 'held' && !a.relic) return false;
    if (when.relic === 'target' && (!holder || holder === a)) return false;
  }
  if (kind.skill === 'magic' && kind.type === 'fight' && !isCaster(state, a))
    return false;
  if (kind.skill === 'ranged' && kind.type === 'fight' && !canShoot(state, a))
    return false;
  return true;
};

/** Whether an event kind fits actor a (the partners are checked separately). */
export const fitsActor = (
  state: MatchState,
  kind: ArenaEventKind,
  a: Fighter,
) => fitsForever(state, kind, a) && fitsNow(state, kind, a);

// --- Effects ------------------------------------------------------------------

const standingCount = (state: MatchState) =>
  Object.values(state.fighters).filter((f) => f.standing).length;

/** Damage a fighter; returns true when it defeats them. The last one standing is never defeated by the arena itself. */
const hurt = (
  state: MatchState,
  target: Fighter,
  amount: number,
  by?: Fighter,
): boolean => {
  const armour = hasItemTag(target, 'armour') ? 2 : 0;
  const dealt = Math.max(1, amount - armour);
  target.hp -= dealt;
  if (by) addGrudge(state, target, by, 'personal');
  if (target.hp > 0) {
    maybeWound(state, target, dealt);
    return false;
  }
  if (!by && standingCount(state) <= 1) {
    target.hp = 1;
    return false;
  }
  target.hp = 0;
  target.standing = false;
  target.defeatedRound = state.round;
  leaveArena(state, target);
  changeCohesion(state, target.sideId, -1);
  if (by) {
    target.defeatedBy = by.id;
    by.defeats++;
    changeFame(by, 1);
    // Teammates and the partner of the fallen remember who did it.
    for (const f of Object.values(state.fighters)) {
      if (
        f.standing &&
        (f.sideId === target.sideId || f.partner === target.id)
      ) {
        addGrudge(state, f, by, 'friend');
      }
    }
  }
  return true;
};

/** What someone carried stays in the arena when they leave it. */
export const dropItems = (state: MatchState, f: Fighter) => {
  state.dropped.push(...f.items);
  f.items = [];
};

/** Someone leaves the arena: items stay, the companion runs off, the relic is free again. */
export const leaveArena = (state: MatchState, f: Fighter) => {
  dropItems(state, f);
  // The companion stays a while: it may be adopted, or avenge its master.
  if (f.companion)
    state.strays.push({
      animalId: f.companion,
      master: f.id,
      since: state.round,
    });
  f.companion = undefined;
  f.relic = undefined;
};

/** A meal: hunger is gone. */
const feed = (f: Fighter) => {
  f.hunger = 0;
};

/** The animal of an event: a given one, one with a tag, or any. */
const animalFor = (state: MatchState, kind: ArenaEventKind) => {
  const wanted = kind.animal;
  if (wanted && animal(wanted)) return animal(wanted)!;
  const pool = wanted
    ? ARENA.animals.filter((x) => x.tags?.includes(wanted))
    : ARENA.animals;
  // A themed arena has its own animals (spec 016).
  const local = themeOf(state)?.animals;
  const here = local ? pool.filter((x) => local.includes(x.id)) : [];
  return state.random.pick(here.length ? here : pool);
};

/** Minor harm (hunger, a slap): never enough to leave the arena. */
const scratch = (f: Fighter, amount: number) => {
  f.hp = Math.max(1, f.hp - amount);
};

const heal = (f: Fighter, amount: number) => {
  f.hp = Math.min(f.maxHp, f.hp + amount);
};

const consume = (f: Fighter, tag: string) => {
  const index = f.items.findIndex((i) => item(i)?.tags?.includes(tag));
  if (index < 0) return undefined;
  return f.items.splice(index, 1)[0];
};

export const MAX_HELD = 5;

/** How often a rare or legendary item turns up, against 1 for a common one. */
const RARITY = {
  find: { rare: 0.1, legendary: 0 },
  chest: { rare: 0.5, legendary: 0.05 },
};

/** Whether a legendary item is already somewhere in the arena (each one is unique). */
const inArena = (state: MatchState, id: string) =>
  state.dropped.includes(id) ||
  Object.values(state.fighters).some((f) => f.items.includes(id));

const RECIPES = ARENA.events.flatMap((k) => (k.craft ? [k.craft] : []));

const findItem = (
  state: MatchState,
  f: Fighter,
  where: keyof typeof RARITY = 'find',
) => {
  if (f.items.length >= MAX_HELD) return undefined;
  // What completes a recipe one already half holds turns up more often.
  const missing = RECIPES.flatMap((r) =>
    r.from.some((i) => f.items.includes(i))
      ? r.from.filter((i) => !f.items.includes(i))
      : [],
  );
  if (missing.length && state.random.next() < 0.35) {
    const found = state.random.pick(missing);
    f.items.push(found);
    return found;
  }
  // Rare things only turn up once the games are well under way.
  const odds = state.round >= 3 ? RARITY[where] : { rare: 0, legendary: 0 };
  const choices = ARENA.items
    .filter((i) => !f.items.includes(i.id))
    .map((i) => ({
      id: i.id,
      weight: i.rarity
        ? i.rarity === 'legendary' && inArena(state, i.id)
          ? 0
          : odds[i.rarity]
        : 1,
    }))
    .filter((c) => c.weight > 0);
  const total = choices.reduce((sum, c) => sum + c.weight, 0);
  let roll = state.random.next() * total;
  const found = (choices.find((c) => (roll -= c.weight) < 0) ?? choices[0]).id;
  f.items.push(found);
  return found;
};

/** Weapons and protections: what a team can share out (maintainer feedback). */
export const isGear = (id: string) => {
  const kind = item(id)?.kind;
  return kind === 'weapon' || kind === 'protection';
};

/** How much an item of gear is worth in f's hands. */
const gearValue = (state: MatchState, f: Fighter, id: string) => {
  const definition = item(id)!;
  if (definition.kind !== 'weapon')
    return f.maxHp - f.hp + skillValue(state, f, 'endurance') / 2;
  const style: Style = definition.tags?.includes('ranged')
    ? 'ranged'
    : definition.tags?.includes('magic')
      ? 'magic'
      : 'melee';
  if (style === 'magic' && !isCaster(state, f)) return 0;
  return skillValue(state, f, style) + (definition.damage ?? 0) * 3;
};

/**
 * A team shares out its weapons and protections: the best first, one of each
 * per member before seconds, to whoever uses it best. Returns whether anything moved.
 */
const shareGear = (state: MatchState, group: Fighter[]) => {
  const before = group.map((f) => [...f.items]);
  const pool = group
    .flatMap((f) => f.items.filter(isGear))
    .sort((x, y) => (item(y)!.damage ?? 0) - (item(x)!.damage ?? 0));
  for (const f of group) f.items = f.items.filter((i) => !isGear(i));
  for (const id of pool) {
    const kind = item(id)!.kind;
    const room = group.filter((f) => f.items.length < MAX_HELD);
    const without = room.filter(
      (f) => !f.items.some((i) => item(i)?.kind === kind),
    );
    const candidates = without.length ? without : room;
    const best = candidates.reduce((x, y) =>
      gearValue(state, y, id) > gearValue(state, x, id) ? y : x,
    );
    best.items.push(id);
  }
  return group.some(
    (f, i) => [...f.items].sort().join() !== [...before[i]].sort().join(),
  );
};

/** Hands full: the least useful item is left behind for a new one. */
const makeRoom = (state: MatchState, f: Fighter) => {
  if (f.items.length < MAX_HELD) return;
  const index = f.items.findIndex((i) => !item(i)?.rarity);
  state.dropped.push(f.items.splice(Math.max(0, index), 1)[0]);
};

// --- Fights -----------------------------------------------------------------

type Style = 'melee' | 'ranged' | 'magic';

const bestStyle = (state: MatchState, f: Fighter): Style => {
  const styles: Style[] = ['melee'];
  if (canShoot(state, f)) styles.push('ranged');
  if (isCaster(state, f)) styles.push('magic');
  return styles.reduce((best, style) =>
    skillValue(state, f, style) > skillValue(state, f, best) ? style : best,
  );
};

const weaponDamage = (state: MatchState, f: Fighter, style: Style) => {
  const fits = (tags: string[] = []) =>
    style === 'melee'
      ? !tags.includes('ranged') && !tags.includes('magic')
      : tags.includes(style);
  const weapons = f.items
    .map(item)
    .filter((i) => i?.kind === 'weapon' && fits(i.tags))
    .map((i) => i!.damage ?? 0);
  const base =
    style === 'melee'
      ? ARENA.skills.attack[state.characters[f.id].characterClass]
      : style === 'ranged'
        ? 4
        : 5;
  return Math.max(base, ...weapons);
};

/** One blow: attack check, then a hard dodge; returns the damage dealt. */
const strike = (
  state: MatchState,
  attacker: Fighter,
  defender: Fighter,
  style: Style,
  modifier: number,
) => {
  const attack = fighterCheck(state, attacker, style, modifier);
  if (!attack.success) return 0;
  const block =
    (hasItemTag(defender, 'block') ? 10 : 0) +
    (hasTag(defender, 'escape') ? 10 : 0);
  if (fighterCheck(state, defender, 'athletics', block - 30).success) return 0;
  const critical =
    attack.roll <= skillValue(state, attacker, style) / 5 ? 4 : 0;
  const damage =
    weaponDamage(state, attacker, style) + 4 + state.random.int(5) + critical;
  return damage;
};

export type FightOutcome = 'defeat' | 'defeated' | 'win' | 'lose' | 'draw';

/** A short exchange: a strikes, b answers, a strikes again (research R3). */
export const fight = (
  state: MatchState,
  a: Fighter,
  b: Fighter,
  style: Style = bestStyle(state, a),
  modifier = 0,
  untilDefeat = false,
): { outcome: FightOutcome; defeated: string[] } => {
  let dealt = 0;
  let taken = 0;
  const answer = bestStyle(state, b);
  for (let exchange = 0; exchange < (untilDefeat ? 40 : 1); exchange++) {
    const first = strike(state, a, b, style, modifier);
    dealt += first;
    if (first && hurt(state, b, first, a))
      return { outcome: 'defeat', defeated: [b.id] };
    const back = strike(state, b, a, answer, 0);
    taken += back;
    if (back && hurt(state, a, back, b))
      return { outcome: 'defeated', defeated: [a.id] };
    const second = strike(state, a, b, style, modifier);
    dealt += second;
    if (second && hurt(state, b, second, a))
      return { outcome: 'defeat', defeated: [b.id] };
  }
  return {
    outcome: dealt === taken ? 'draw' : dealt > taken ? 'win' : 'lose',
    defeated: [],
  };
};

/**
 * Several contestants against the arena's monster (maintainer feedback): it
 * strikes first, then those still standing strike back. Whoever deals the last
 * blow takes its legendary spoil; fighting side by side brings rivals closer.
 */
const fightMonster = (
  state: MatchState,
  kind: ArenaEventKind,
  actors: Fighter[],
): EventResult => {
  const beast = prowling(state)!;
  const definition = monsterOf(beast.id);
  const { random } = state;
  const defeated: string[] = [];
  const hurtIds = new Set<string>();
  const blows = actors.length >= 4 ? 2 : 1;
  for (let n = 0; n < blows; n++) {
    const targets = actors.filter((f) => f.standing);
    if (!targets.length) break;
    const target = random.pick(targets);
    const dodge =
      (hasItemTag(target, 'block') ? 10 : 0) +
      (hasTag(target, 'escape') ? 10 : 0);
    if (fighterCheck(state, target, 'athletics', dodge - 10).success) continue;
    hurtIds.add(target.id);
    if (hurt(state, target, definition.damage - 3 + random.int(4)))
      defeated.push(target.id);
  }
  // A spell leads the magic attack; everyone else strikes as best they can.
  const dealt = new Map<Fighter, number>();
  for (const f of actors) {
    if (!f.standing || beast.hp <= 0) continue;
    const style: Style =
      kind.skill === 'magic' && f === actors[0] ? 'magic' : bestStyle(state, f);
    const modifier = definition.modifier + (kind.modifier ?? 0);
    if (!fighterCheck(state, f, style, modifier).success) continue;
    const damage = weaponDamage(state, f, style) + 4 + random.int(5);
    beast.hp -= damage;
    dealt.set(f, damage);
  }
  const standing = actors.filter((f) => f.standing);
  for (const f of standing)
    for (const g of standing)
      if (f.id < g.id && f.sideId !== g.sideId) addBond(state, f, g, 1);
  const extra = {
    defeated,
    monsterId: beast.id,
    notable: true,
    ...(hurtIds.size && {
      hurt: [...hurtIds].filter((id) => !defeated.includes(id)),
    }),
  };
  if (beast.hp > 0) {
    const outcome = defeated.length
      ? 'fallen'
      : dealt.size
        ? 'wounded'
        : 'repelled';
    return {
      eventId: kind.id,
      outcome,
      actors: actors.map((f) => f.id),
      ...extra,
    };
  }
  beast.slain = true;
  const striker =
    kind.skill === 'magic' && dealt.has(actors[0])
      ? actors[0]
      : [...dealt.entries()].sort((x, y) => y[1] - x[1])[0][0];
  // Each legendary item exists once: another one if its spoil is already about.
  const spoil = inArena(state, definition.loot)
    ? (ARENA.items.find(
        (i) => i.rarity === 'legendary' && !inArena(state, i.id),
      )?.id ?? definition.loot)
    : definition.loot;
  makeRoom(state, striker);
  striker.items.push(spoil);
  for (const f of standing) changeFame(f, f === striker ? 2 : 1);
  return {
    eventId: kind.id,
    outcome: defeated.length ? 'costly' : 'slain',
    actors: [striker, ...actors.filter((f) => f !== striker)].map((f) => f.id),
    itemId: spoil,
    ...extra,
  };
};

// --- Resolution ---------------------------------------------------------------

const solo = (
  kind: ArenaEventKind,
  a: Fighter,
  outcome: string,
  extra: Partial<EventResult> = {},
): EventResult => ({
  eventId: kind.id,
  outcome,
  actors: [a.id],
  defeated: [],
  ...(kind.notable && { notable: true }),
  ...extra,
});

/** Group attackers who were not friends become allies. */
const allyAll = (fighters: Fighter[]) => {
  const standing = fighters.filter((f) => f.standing);
  const alliance =
    standing.find((f) => f.allianceId)?.allianceId ??
    `alliance:${standing[0]?.id}`;
  for (const f of standing) {
    if (!f.partner && standing.some((g) => g !== f && g.sideId !== f.sideId)) {
      f.allianceId = alliance;
    }
  }
};

/** Outcomes where whoever undergoes the event gets its ailment (spec 015). */
const INFLICTED_ALONE = ['failure', 'lost'];
const INFLICTED_ON_B = ['success', 'win', 'took', 'shared'];

/** Plays an event kind with its actors and returns what happened (research R4). */
export const resolveEvent = (
  state: MatchState,
  kind: ArenaEventKind,
  actors: Fighter[],
): EventResult => {
  state.part = kind.part;
  const result = resolveKind(state, kind, actors);
  state.part = undefined;
  if (kind.inflict) {
    const [a, b] = result.actors.map((id) => state.fighters[id]);
    const target =
      result.actors.length === 1
        ? INFLICTED_ALONE.includes(result.outcome) && a
        : INFLICTED_ON_B.includes(result.outcome) && b;
    if (target) inflict(state, target, kind.inflict);
  }
  return result;
};

const resolveKind = (
  state: MatchState,
  kind: ArenaEventKind,
  actors: Fighter[],
): EventResult => {
  const [a, b, c] = actors;
  const { random } = state;
  const ids = actors.map((f) => f.id);
  const result = (outcome: string, extra: Partial<EventResult> = {}) => ({
    ...solo(kind, a, outcome, extra),
    actors: extra.actors ?? ids,
  });
  const skill = kind.skill ?? 'perception';
  const modifier = kind.modifier ?? 0;

  // The right tool settles it, without a roll (spec 013 FR-001).
  const tool = kind.tool
    ? a.items.find((i) => item(i)?.tags?.includes(kind.tool!))
    : undefined;
  // A perk can do the same, with its own text.
  const knack = !tool && !!kind.tool && hasPerkTag(a, kind.tool);
  if (tool || knack) {
    if (tool && item(tool)?.kind === 'consumable')
      a.items.splice(a.items.indexOf(tool), 1);
    const extra: Partial<EventResult> = tool ? { itemId: tool } : {};
    if (kind.type === 'forage' || kind.type === 'hunger') {
      feed(a);
      heal(a, 4);
    }
    if (kind.type === 'tame') {
      const beast = animalFor(state, kind);
      a.companion = beast.id;
      extra.animalId = beast.id;
    }
    if (kind.type === 'beast') extra.animalId = animalFor(state, kind).id;
    if (kind.type === 'remedy' && kind.cures) removeAilment(a, kind.cures);
    return result(tool ? 'tool' : 'knack', extra);
  }

  switch (kind.type) {
    case 'find': {
      const tools = hasTag(a, 'lockpick') ? 10 : 0;
      if (fighterCheck(state, a, skill, modifier + tools).success) {
        const found = findItem(state, a);
        return found ? result('success', { itemId: found }) : result('failure');
      }
      return result('failure');
    }
    case 'craft': {
      // Two items become one, better (maintainer feedback).
      const recipe = kind.craft!;
      if (!fighterCheck(state, a, skill, modifier).success)
        return result('failure');
      a.items = a.items.filter((i) => !recipe.from.includes(i));
      a.items.push(recipe.to);
      return result('success', { itemId: recipe.to });
    }
    case 'monster':
      return fightMonster(state, kind, actors);
    case 'gear': {
      if (!fighterCheck(state, a, skill, modifier).success) {
        changeCohesion(state, a.sideId, -1);
        return result('failure');
      }
      if (!shareGear(state, actors)) return result('same');
      changeCohesion(state, a.sideId, 1);
      return result('success');
    }
    case 'gift': {
      return result('only', { itemId: findItem(state, a) });
    }
    case 'forage': {
      const food =
        (hasItemTag(a, 'food') ? 15 : 0) +
        (hasTag(a, 'forager') ? 10 : 0) +
        (hasPerkTag(a, 'tracker') ? 10 : 0);
      if (fighterCheck(state, a, skill, modifier + food).success) {
        heal(a, 4);
        feed(a);
        return result('success');
      }
      scratch(a, kind.damage ?? 3);
      return result('failure');
    }
    case 'hazard':
    case 'arena': {
      const help =
        (hasItemTag(a, 'climb') && skill === 'athletics' ? 15 : 0) -
        (hasPerkTag(a, 'clumsy') && skill === 'athletics' ? 10 : 0) +
        (hasTag(a, 'trap-sense') && (skill === 'perception' || skill === 'lore')
          ? 15
          : 0);
      if (fighterCheck(state, a, skill, modifier + help).success)
        return result('success');
      const deadly = kind.type === 'arena' && state.round >= state.limit - 1;
      const damage = deadly ? 40 : (kind.damage ?? 5) + random.int(3);
      const lost =
        kind.loseItem && a.items.length ? random.pick(a.items) : undefined;
      if (lost) a.items = a.items.filter((i) => i !== lost);
      if (hurt(state, a, damage))
        return result('defeated', { defeated: [a.id] });
      return lost ? result('lost', { itemId: lost }) : result('failure');
    }
    case 'rest':
      heal(a, kind.damage ?? 4);
      if ((kind.damage ?? 4) >= 8) cure(a);
      return result('only');
    case 'quiet':
      return result('only');
    case 'potion': {
      const used = consume(a, 'heal');
      heal(a, 14);
      cure(a);
      return result('only', used ? { itemId: used } : {});
    }
    case 'treat': {
      if (fighterCheck(state, a, 'healing', modifier).success) {
        heal(a, 8);
        cure(a);
        return result('success');
      }
      return result('failure');
    }
    case 'fight':
    case 'finish':
    case 'finale': {
      const style = (kind.skill as Style | undefined) ?? bestStyle(state, a);
      const { outcome, defeated } = fight(
        state,
        a,
        b,
        style,
        modifier,
        kind.type === 'finale',
      );
      return result(outcome, { defeated });
    }
    case 'ambush': {
      const spotted =
        hasTag(b, 'alert') || fighterCheck(state, b, 'perception', -10).success;
      const asleep =
        kind.phase === 'night' && hasPerkTag(b, 'sleeper') ? 15 : 0;
      const hidden = fighterCheck(
        state,
        a,
        'stealth',
        modifier + asleep,
      ).success;
      if (hidden && !spotted) {
        const damage =
          weaponDamage(state, a, bestStyle(state, a)) + 4 + random.int(5);
        if (hurt(state, b, damage, a))
          return result('defeat', { defeated: [b.id] });
        return result('success');
      }
      const back = strike(state, b, a, bestStyle(state, b), 10);
      if (back && hurt(state, a, back, b))
        return result('defeated', { defeated: [a.id] });
      return result('failure');
    }
    case 'social': {
      // Opposed by the target's perception for lies, by their endurance for threats.
      const resist: Skill =
        skill === 'deception' || skill === 'magic' ? 'perception' : 'endurance';
      const fooled =
        skill === 'deception' && hasPerkTag(b, 'gullible') ? 15 : 0;
      const success =
        fighterCheck(state, a, skill, modifier + fooled).success &&
        !fighterCheck(state, b, resist, -20).success;
      if (success) {
        if (kind.effect === 'hurt') {
          if (hurt(state, b, (kind.damage ?? 5) + random.int(3), a))
            return result('defeat', { defeated: [b.id] });
        }
        if (
          kind.effect === 'take' &&
          b.items.length &&
          a.items.length < MAX_HELD
        ) {
          const taken = random.pick(b.items);
          b.items = b.items.filter((i) => i !== taken);
          a.items.push(taken);
          return result('took', { itemId: taken });
        }
        return result('success');
      }
      scratch(a, 2);
      return result('failure');
    }
    case 'steal': {
      const taken = b.items.length ? random.pick(b.items) : undefined;
      const easy =
        (hasPerkTag(b, 'gullible') ? 15 : 0) +
        (kind.phase === 'night' && hasPerkTag(b, 'sleeper') ? 15 : 0);
      if (
        taken &&
        fighterCheck(state, a, skill, modifier + easy).success &&
        !fighterCheck(state, b, 'perception', -15).success
      ) {
        b.items = b.items.filter((i) => i !== taken);
        if (a.items.length < MAX_HELD) a.items.push(taken);
        addGrudge(state, b, a, 'personal', 'theft');
        return result('success', { itemId: taken });
      }
      scratch(a, 2);
      return result('failure');
    }
    case 'spare':
      addBond(state, a, b, 2);
      return result('only');
    case 'team-heal': {
      const bonus = hasPerkTag(a, 'healer') ? 10 : 0;
      if (fighterCheck(state, a, 'healing', modifier + bonus).success) {
        heal(b, 10);
        cure(b);
        addBond(state, a, b, 2);
        changeCohesion(state, a.sideId, 1);
        return result('success');
      }
      return result('failure');
    }
    case 'share':
      heal(a, 2);
      heal(b, 3);
      a.hunger = Math.max(0, a.hunger - 2);
      b.hunger = Math.max(0, b.hunger - 3);
      addBond(state, a, b, 1);
      if (sameSide(a, b)) changeCohesion(state, a.sideId, 1);
      return result('only');
    case 'banter':
      addBond(state, a, b, 1);
      return result('only');
    case 'trade': {
      const given = a.items.find((i) => !b.items.includes(i));
      if (!given) throw new Error('Nothing to trade');
      a.items = a.items.filter((i) => i !== given);
      b.items.push(given);
      return result('only', { itemId: given });
    }
    case 'split': {
      a.sideId = `${a.id}:split`;
      a.allianceId = undefined;
      return result('only', { notable: true });
    }
    case 'alliance': {
      const charm = hasPerkTag(a, 'charming') ? 15 : 0;
      const both =
        (isGood(state, a) && isGood(state, b) ? 10 : 0) -
        (hasPerkTag(a, 'hothead') ? 15 : 0);
      if (
        fighterCheck(state, a, 'persuasion', modifier + charm + both).success
      ) {
        const alliance = a.allianceId ?? b.allianceId ?? `alliance:${a.id}`;
        a.allianceId = alliance;
        b.allianceId = alliance;
        addBond(state, a, b, 3);
        return result('success', { notable: true });
      }
      return result('failure');
    }
    case 'betray': {
      a.allianceId = undefined;
      b.allianceId = undefined;
      addGrudge(state, b, a, 'personal', 'betrayal');
      const damage =
        weaponDamage(state, a, bestStyle(state, a)) + 6 + random.int(5);
      if (hurt(state, b, damage, a))
        return result('defeat', { defeated: [b.id], notable: true });
      return result('success', { notable: true });
    }
    case 'protect': {
      const { outcome, defeated } = fight(state, a, c, bestStyle(state, a), 5);
      addBond(state, a, b, 2);
      if (sameSide(a, b)) changeCohesion(state, a.sideId, 1);
      const map: Record<FightOutcome, string> = {
        defeat: 'defeat',
        defeated: 'defeated',
        win: 'success',
        draw: 'success',
        lose: 'failure',
      };
      return result(map[outcome], { defeated, notable: defeated.length > 0 });
    }
    case 'sacrifice': {
      heal(b, 12);
      a.hp = 0;
      a.standing = false;
      leaveArena(state, a);
      a.defeatedRound = state.round;
      a.defeatedBy = c.id;
      c.defeats++;
      return result('only', { defeated: [a.id], notable: true });
    }
    case 'couple': {
      // They leave their teams and alliances, and win or lose together.
      const sideId = `couple:${a.id}`;
      for (const f of [a, b]) {
        f.sideId = sideId;
        f.allianceId = undefined;
      }
      a.partner = b.id;
      b.partner = a.id;
      return result('only', { notable: true });
    }
    case 'jealousy':
      return result('only');
    case 'revenge': {
      const { outcome, defeated } = fight(
        state,
        a,
        b,
        bestStyle(state, a),
        modifier,
      );
      if (defeated.includes(b.id)) delete state.grudges[a.id]?.[b.id];
      return result(outcome, {
        defeated,
        notable: defeated.length > 0 || undefined,
      });
    }
    case 'reconcile': {
      if (fighterCheck(state, a, 'persuasion', modifier).success) {
        delete state.grudges[a.id]?.[b.id];
        delete state.grudges[b.id]?.[a.id];
        addBond(state, a, b, 2);
        return result('success');
      }
      return result('failure');
    }
    case 'melee': {
      // Everyone strikes someone who is not a friend; several may fall.
      const defeated: string[] = [];
      const hurtIds = new Set<string>();
      const dealt = new Map<Fighter, number>();
      for (const attacker of random.shuffle(actors)) {
        if (!attacker.standing) continue;
        const targets = actors.filter(
          (t) => t !== attacker && t.standing && !friends(attacker, t),
        );
        if (!targets.length) continue;
        const target = random.pick(targets);
        const damage = strike(
          state,
          attacker,
          target,
          bestStyle(state, attacker),
          0,
        );
        if (!damage) continue;
        dealt.set(attacker, (dealt.get(attacker) ?? 0) + damage);
        hurtIds.add(target.id);
        if (hurt(state, target, damage, attacker)) defeated.push(target.id);
      }
      const hurtList = [...hurtIds].filter((id) => !defeated.includes(id));
      // A chest: whoever fought best and still stands opens it.
      const best = [...dealt.entries()]
        .filter(([f]) => f.standing)
        .sort((x, y) => y[1] - x[1])[0]?.[0];
      // Full hands: something is left behind for the chest's contents.
      if (kind.loot && best) makeRoom(state, best);
      const loot =
        kind.loot && best
          ? { looter: best.id, itemId: findItem(state, best, 'chest') }
          : {};
      return result(
        defeated.length ? 'defeat' : hurtList.length ? 'hurt' : 'none',
        {
          defeated,
          ...(hurtList.length && { hurt: hurtList }),
          ...loot,
          notable: defeated.length > 1 || undefined,
        },
      );
    }
    case 'gang': {
      // a is the target; the others attack together.
      const attackers = actors.slice(1);
      for (const attacker of attackers) {
        if (!a.standing) break;
        const damage = strike(
          state,
          attacker,
          a,
          bestStyle(state, attacker),
          10,
        );
        if (damage && hurt(state, a, damage, attacker)) {
          if (kind.when?.coalition) allyAll(attackers);
          return result('defeat', { defeated: [a.id], notable: true });
        }
      }
      if (kind.when?.coalition) allyAll(attackers);
      return result('escape');
    }
    case 'rampage': {
      // a strikes each foe hard; the survivors answer once (maintainer feedback).
      const foes = actors.slice(1);
      const style = (kind.skill as Style | undefined) ?? bestStyle(state, a);
      const defeated: string[] = [];
      const hurtIds = new Set<string>();
      for (const foe of foes) {
        const damage = strike(state, a, foe, style, modifier + 10);
        if (!damage) continue;
        hurtIds.add(foe.id);
        if (hurt(state, foe, damage + 3, a)) defeated.push(foe.id);
      }
      for (const foe of foes) {
        if (!foe.standing || !a.standing) continue;
        const back = strike(state, foe, a, bestStyle(state, foe), 0);
        if (back && hurt(state, a, back, foe)) defeated.push(a.id);
      }
      const hurtList = [...hurtIds].filter((id) => !defeated.includes(id));
      const outcome = defeated.includes(a.id)
        ? 'defeated'
        : defeated.length >= 2
          ? 'multi'
          : defeated.length === 1
            ? 'defeat'
            : 'hurt';
      return result(outcome, {
        defeated,
        ...(hurtList.length && { hurt: hurtList }),
        notable: defeated.length > 0 || undefined,
      });
    }
    case 'group-hazard': {
      const defeated: string[] = [];
      const hurtIds: string[] = [];
      for (const f of actors) {
        if (fighterCheck(state, f, skill, modifier).success) continue;
        if (hurt(state, f, (kind.damage ?? 5) + random.int(3)))
          defeated.push(f.id);
        else hurtIds.push(f.id);
      }
      return result(
        defeated.length ? 'defeat' : hurtIds.length ? 'hurt' : 'safe',
        {
          defeated,
          ...(hurtIds.length && { hurt: hurtIds }),
        },
      );
    }
    case 'scavenge': {
      const index = random.int(state.dropped.length);
      const [found] = state.dropped.splice(index, 1);
      a.items.push(found);
      return result('only', { itemId: found });
    }
    case 'feast': {
      for (const f of actors) {
        heal(f, 6);
        feed(f);
      }
      for (const f of actors)
        for (const g of actors) if (f.id < g.id) addBond(state, f, g, 2);
      return result('only');
    }
    case 'eat': {
      const used = consume(a, 'food');
      feed(a);
      heal(a, 3);
      return result('only', used ? { itemId: used } : {});
    }
    case 'feed': {
      // Someone (a spectator, a lucky find) brings food.
      feed(a);
      heal(a, kind.damage ?? 3);
      return result('only');
    }
    case 'hunger': {
      // Starving: endurance holds, or hunger bites; it can end a long fast.
      if (fighterCheck(state, a, 'endurance', modifier - 3 * a.hunger).success)
        return result('success');
      const harm = (kind.damage ?? 3) + a.hunger + random.int(3);
      if (a.hunger >= 7 && hurt(state, a, harm))
        return result('defeated', { defeated: [a.id] });
      scratch(a, harm);
      return result('failure');
    }
    case 'tame': {
      const beast = animalFor(state, kind);
      const extra = { animalId: beast.id };
      const friend =
        (hasPerkTag(a, 'beast-friend') ? 15 : 0) -
        (hasPerkTag(a, 'beast-fear') ? 20 : 0);
      const call = hasItemTag(a, 'call') ? 10 : 0;
      if (
        fighterCheck(
          state,
          a,
          skill,
          modifier + friend + call - beast.difficulty,
        ).success
      ) {
        a.companion = beast.id;
        return result('success', { ...extra, notable: true });
      }
      if (hurt(state, a, beast.damage + random.int(4)))
        return result('defeated', { ...extra, defeated: [a.id] });
      return result('failure', extra);
    }
    case 'beast': {
      // A wild animal attacks; a companion helps drive it off.
      const beast = animalFor(state, kind);
      const extra = { animalId: beast.id };
      const help =
        (a.companion ? 20 : 0) - (hasPerkTag(a, 'beast-fear') ? 10 : 0);
      if (
        fighterCheck(state, a, skill, modifier + help - beast.difficulty / 2)
          .success
      )
        return result('success', extra);
      if (hurt(state, a, beast.damage + random.int(4)))
        return result('defeated', { ...extra, defeated: [a.id] });
      return result('failure', extra);
    }
    case 'companion': {
      // The companion acts on its own: hunts, finds, licks wounds, or runs off.
      const extra = { animalId: a.companion };
      if (kind.effect === 'feed') {
        feed(a);
        heal(a, 3);
      }
      if (kind.effect === 'heal') {
        heal(a, 6);
        cure(a);
      }
      if (kind.effect === 'leave') a.companion = undefined;
      if (kind.effect === 'find') {
        const found = findItem(state, a);
        if (!found) return result('only', extra);
        return result('found', { ...extra, itemId: found });
      }
      return result('only', extra);
    }
    case 'companion-attack': {
      // The companion springs at b.
      const beast = animal(a.companion!)!;
      const extra = { animalId: beast.id };
      if (fighterCheck(state, b, 'athletics', modifier - 10).success) {
        // A good dodge can also be a deadly blow for the animal.
        if (random.next() < 0.25) {
          a.companion = undefined;
          return result('killed', extra);
        }
        return result('failure', extra);
      }
      if (hurt(state, b, beast.damage + 2 + random.int(4), a))
        return result('defeat', { ...extra, defeated: [b.id] });
      return result('success', extra);
    }
    case 'arrival': {
      // A guest enters the arena (spec 013 FR-004): actors are the guest, then a.
      const guest = state.enter!(kind.guest!, a);
      state.guests++;
      const both = { actors: [guest.id, a.id], notable: true };
      if (kind.guest === 'wanderer') {
        addBond(state, guest, a, 2);
        return result('only', both);
      }
      const { outcome, defeated } = fight(state, guest, a);
      return result(outcome, { ...both, defeated });
    }
    case 'relic-find': {
      const tracks = hasPerkTag(a, 'tracker') ? 15 : 0;
      if (fighterCheck(state, a, skill, modifier + tracks).success) {
        a.relic = true;
        return result('success', { notable: true });
      }
      return result('failure');
    }
    case 'relic-steal': {
      // b holds the relic.
      if (
        fighterCheck(state, a, skill, modifier).success &&
        !fighterCheck(state, b, 'perception', -15).success
      ) {
        b.relic = undefined;
        a.relic = true;
        addGrudge(state, b, a, 'personal', 'theft');
        return result('success', { notable: true });
      }
      const { outcome, defeated } = fight(state, b, a);
      if (outcome === 'defeat')
        return result('caught', { defeated, notable: true });
      if (outcome === 'defeated') {
        a.relic = true;
        return result('seized', { defeated, notable: true });
      }
      return result('failure');
    }
    case 'relic-return': {
      if (fighterCheck(state, a, skill, modifier).success) {
        state.winner = { sideId: a.sideId };
        return result('success', { notable: true });
      }
      scratch(a, 3);
      return result('failure');
    }
    case 'remedy': {
      // Cures one ailment: by itself (rest, prayer), or with a check (spec 015).
      const ailment = kind.cures!;
      if (!kind.skill) {
        removeAilment(a, ailment);
        return result('only');
      }
      if (fighterCheck(state, a, skill, modifier).success) {
        removeAilment(a, ailment);
        return result('success');
      }
      // A failed remedy is not tried again by the same contestant.
      state.tried.add(`${kind.id}:${a.id}`);
      return result('failure');
    }
    case 'pet-sacrifice': {
      // The companion takes the blow meant for its master.
      const extra = { animalId: a.companion };
      a.companion = undefined;
      heal(a, 8);
      return result('only', { ...extra, notable: true });
    }
    case 'stray-adopt': {
      // b fell; their companion is still around (spec 015 FR-004).
      const stray = state.strays.find((s) => s.master === b.id)!;
      stray.seen = state.round;
      const extra = { animalId: stray.animalId };
      const close =
        (originalSideOf(state, b) === a.sideId || a.partner === b.id ? 20 : 0) +
        (hasPerkTag(a, 'beast-friend') ? 15 : 0) -
        (hasPerkTag(a, 'beast-fear') ? 20 : 0);
      if (fighterCheck(state, a, skill, modifier + close).success) {
        a.companion = stray.animalId;
        state.strays = state.strays.filter((s) => s !== stray);
        return result('success', { ...extra, notable: true });
      }
      scratch(a, 3);
      return result('failure', extra);
    }
    case 'stray-revenge': {
      // b's companion hunts down a, who defeated b.
      const stray = state.strays.find((s) => s.master === b.id)!;
      const beast = animal(stray.animalId)!;
      const extra = { animalId: beast.id };
      state.strays = state.strays.filter((s) => s !== stray);
      const defence = fighterCheck(state, a, skill, modifier);
      if (defence.success) {
        if (defence.roll <= skillValue(state, a, skill) / 3)
          return result('killed', { ...extra, notable: true });
        return result('success', extra);
      }
      if (hurt(state, a, beast.damage + 4 + random.int(4)))
        return result('defeated', {
          ...extra,
          defeated: [a.id],
          notable: true,
        });
      return result('failure', extra);
    }
    case 'team': {
      // Life within a team (spec 014 FR-001): b is a teammate.
      const change = kind.cohesion ?? 1;
      if (!kind.skill) {
        changeCohesion(state, a.sideId, change);
        if (change > 0) addBond(state, a, b, 1);
        return result('only');
      }
      if (fighterCheck(state, a, skill, modifier).success) {
        changeCohesion(state, a.sideId, change);
        addBond(state, a, b, 1);
        if (kind.effect === 'share') {
          // A fair split: an item changes hands, or the food is shared.
          const given = a.items.find((i) => !b.items.includes(i));
          if (given && b.items.length < MAX_HELD) {
            a.items = a.items.filter((i) => i !== given);
            b.items.push(given);
            return result('shared', { itemId: given });
          }
          a.hunger = Math.max(0, a.hunger - 2);
          b.hunger = Math.max(0, b.hunger - 2);
        }
        return result('success');
      }
      changeCohesion(state, a.sideId, -Math.abs(change) - 1);
      return result('failure');
    }
    default:
      throw new Error(`Unknown event type ${kind.type}`);
  }
};
