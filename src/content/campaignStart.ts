/**
 * Starting a campaign: the arcs (villain, goal, recruits, cast), the season and the state a campaign begins with.
 * Pure and seeded; part of `campaign.ts` (import its API from there). No module-level value may call into the cycle.
 */
import { SEASONS } from '../types/campaign';
import type {
  Arc,
  Campaign,
  CampaignState,
  CastMember,
  CastRole,
  FoeFate,
  Member,
  MemberState,
  Season,
} from '../types/campaign';
import type { Character } from '../types/character';
import { Occupations } from '../types/npc';
import type { Npc, Occupation } from '../types/npc';
import { legacyFoe, tracesFor, type Finished } from './campaignLegacy';
import { emptyMarks } from './campaignMarks';
import { PLOT_RULES } from './campaignPlot';
import { castRulesRivals, storyCast } from './campaignRivals';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { generateNpc, npcFragmentIds } from './npc';
import { firstNamesFor } from './template';
import { createRandom, newSeed, withSeededRandom } from './random';
import { rollSkills } from './skills';
import { ITEMS, T, beginArc, weightedPick } from './campaign';
import { storyArc } from './campaignStory';

/** Arc length (situations, climax included) and where the twist falls: never shown. */
export const arcPlan = (seed: string, arc: number) => {
  const random = createRandom(`${seed}:arc:${arc}`);
  const length = T.arcMin + random.int(T.arcMax - T.arcMin + 1);
  const middle = Math.floor(length / 2);
  const twistAt = middle + random.int(Math.max(1, length - 1 - middle));
  return { length, twistAt };
};

/**
 * Villain and goal of arc n: not the villains of the last two arcs, not the last goal. Without `foes`, as before
 * spec 020 stage 4 (only the villains and goals known then). With `foes` (new arcs, rules ≥ 4): every villain, a beaten
 * one never again, an escaped one more often (`returnWeight`) and never with a goal it already had.
 */
export const drawArc = (
  seed: string,
  n: number,
  previous: Arc[],
  foes?: Record<string, FoeFate>,
  /** Spec 026 stage 2: an adversary who got away from an earlier company, likelier than the others. */
  legacyFoe?: string,
): Arc => {
  const random = createRandom(`${seed}:villain:${n}`);
  const lastGoal = previous.at(-1)?.goalId;
  if (!foes) {
    const recent = previous.slice(-2).map((a) => a.villainId);
    const known = CAMPAIGN.villains.filter((v) => !v.since);
    const villains = known.filter((v) => !recent.includes(v.id));
    const allGoals = CAMPAIGN.goals.filter((g) => !g.since);
    const goals = allGoals.filter((g) => g.id !== lastGoal);
    return {
      villainId: random.pick(villains.length ? villains : known).id,
      goalId: random.pick(goals.length ? goals : allGoals).id,
    };
  }
  const last = previous.at(-1)?.villainId;
  const recent = previous.slice(-2).map((a) => a.villainId);
  const ordinary = CAMPAIGN.villains.filter((v) => !v.hand);
  const open = ordinary.filter(
    (v) =>
      foes[v.id] !== 'beaten' &&
      v.id !== last &&
      (foes[v.id] === 'escaped' || !recent.includes(v.id)),
  );
  const villain = weightedPick(random, open.length ? open : ordinary, (v) =>
    foes[v.id] === 'escaped'
      ? T.returnWeight
      : v.id === legacyFoe
        ? T.legacy!.foeWeight
        : 1,
  );
  const had = previous
    .filter((a) => a.villainId === villain.id)
    .map((a) => a.goalId);
  const anyGoal = CAMPAIGN.goals.filter((g) => !g.hand && !g.story);
  const goals = anyGoal.filter((g) => g.id !== lastGoal && !had.includes(g.id));
  return {
    villainId: villain.id,
    goalId: random.pick(goals.length ? goals : anyGoal).id,
  };
};

/** Spec 028: the same draw, then maybe an adversary whose story is written, with its own people. */
export const withStory = (
  seed: string,
  n: number,
  previous: Arc[],
  foes: Record<string, FoeFate>,
  finished: Finished[],
  legacyFoe?: string,
): Arc => {
  const drawn = drawArc(seed, n, previous, foes, legacyFoe);
  const faced = new Set(
    finished.flatMap((f) =>
      f.traces.filter((t) => isStoryGoal(t.goalId)).map((t) => t.villainId),
    ),
  );
  return { ...drawn, ...storyArc(seed, n, drawn, previous, foes, faced) };
};

export const isStoryGoal = (goalId: string) =>
  !!CAMPAIGN.goals.find((g) => g.id === goalId)?.story;

/** The season a campaign starts in (older campaigns get the same draw). */
export const startSeasonOf = (seed: string) =>
  createRandom(`${seed}:season`).int(SEASONS.length);

/** The season of a day (research R7): seasons of `seasonDays` days from the starting one. */
export const seasonOf = (campaign: Campaign, day: number): Season =>
  SEASONS[
    ((campaign.startSeason ?? startSeasonOf(campaign.seed)) +
      Math.floor((day - 1) / T.seasonDays)) %
      SEASONS.length
  ];

/** A new campaign from 1–6 characters (spec 018 FR-001). */
export const startCampaign = (
  company: Character[],
  seed: string = newSeed(),
  partyId?: string,
  /** The party hook's place: the first arc starts in a place of its kind. */
  placeId?: string,
  /** My collection: characters who may be met on the road (stage 4). */
  pool: Character[] = [],
  /** Saved side characters who may come back in the cast (stage 5), and how often each was used. */
  npcs: Npc[] = [],
  npcUse: Record<string, number> = {},
  /** Spec 026 stage 2: what the player's finished campaigns left. */
  finished: Finished[] = [],
): Campaign => {
  const now = new Date().toISOString();
  const members: Member[] = company.map((character, i) => ({
    id: `m${i + 1}`,
    character,
    joinedArc: 0,
  }));
  const foe = legacyFoe(seed, 0, finished, []);
  const drawn = withStory(seed, 0, [], {}, finished, foe?.villainId);
  const first: Arc = {
    ...drawn,
    ...(placeId && { placeId }),
    rules: PLOT_RULES,
    recruits: recruitsFor(seed, 0, members, [], pool),
    cast: isStoryGoal(drawn.goalId)
      ? []
      : castFor(seed, 0, npcs, npcUse, PLOT_RULES),
  };
  const legacy = tracesFor(seed, 0, finished, first, company, [], foe);
  return {
    id: crypto.randomUUID(),
    name: '',
    seed,
    createdAt: now,
    playedAt: now,
    company: members,
    ...(partyId && { partyId }),
    arcs: [{ ...first, ...(legacy.length && { legacy }) }],
    choices: [[]],
    startSeason: startSeasonOf(seed),
  };
};

/** The generated recruit of an arc (the same for a seed and an arc). */
export const generatedRecruit = (seed: string, arc: number, id: string) => ({
  id,
  character: withSeededRandom(`${seed}:recruit:${arc}`, () =>
    generateRandomCharacter(),
  ),
  joinedArc: arc,
  origin: 'generated' as const,
});

/**
 * The newcomers an arc may meet (research R12, R13): one generated character and, when My collection holds
 * characters outside the company, one of them (not offered before when possible). Ids continue the company's.
 */
export const recruitsFor = (
  seed: string,
  arc: number,
  company: Member[],
  previous: Arc[],
  pool: Character[],
): Member[] => {
  const earlier = previous.flatMap((a) => a.recruits ?? []);
  let next = company.length + earlier.length;
  const newId = () => `m${++next}`;
  const recruits: Member[] = [generatedRecruit(seed, arc, newId())];
  const taken = new Set(
    [...company, ...earlier]
      .map((m) => m.character.id)
      .filter((id): id is string => !!id),
  );
  const outside = pool.filter((c) => !c.id || !taken.has(c.id));
  if (outside.length) {
    const random = createRandom(`${seed}:collection:${arc}`);
    recruits.push({
      id: newId(),
      character: random.pick(outside),
      joinedArc: arc,
      origin: 'collection',
    });
  }
  return recruits;
};

/** Trades that fit a role (a traitor passes for an ally). */
const ROLE_OCCUPATIONS: Record<CastRole, Occupation[]> = {
  ally: [
    Occupations.Farmer,
    Occupations.Innkeeper,
    Occupations.Healer,
    Occupations.Priest,
    Occupations.Miller,
    Occupations.Baker,
    Occupations.Hunter,
    Occupations.Fisher,
    Occupations.Stablehand,
  ],
  merchant: [
    Occupations.Merchant,
    Occupations.Tailor,
    Occupations.Blacksmith,
    Occupations.Alchemist,
  ],
  informant: [
    Occupations.Scribe,
    Occupations.Beggar,
    Occupations.Minstrel,
    Occupations.Gravedigger,
    Occupations.Sailor,
  ],
  rival: [
    Occupations.Noble,
    Occupations.Guard,
    Occupations.Hunter,
    Occupations.Sailor,
  ],
  traitor: [],
  stranger: [],
};
ROLE_OCCUPATIONS.traitor = ROLE_OCCUPATIONS.ally;
// Rules ≥ 27: a rival slot turned stranger keeps the trade drawn for it.
ROLE_OCCUPATIONS.stranger = ROLE_OCCUPATIONS.rival;

const BASE_ROLES: CastRole[] = ['ally', 'merchant', 'informant', 'rival'];

/**
 * An arc's side characters (R13): one ally, merchant, informant and rival, 0–2 more roles, a traitor in about one
 * arc in three. At most half of them are saved side characters (the least used first, by weight); the others are
 * generated from the seed, so the same arc always has the same cast.
 */
export const castFor = (
  seed: string,
  arc: number,
  npcs: Npc[] = [],
  npcUse: Record<string, number> = {},
  /** The arc's rules: from 27 on, rival slots are strangers or hidden rivals (spec 024). */
  rules = 0,
): CastMember[] => {
  const random = createRandom(`${seed}:cast:${arc}`);
  const size = T.castMin + random.int(T.castMax - T.castMin + 1);
  const roles: CastRole[] = [...BASE_ROLES];
  if (random.next() < T.traitorChance) roles.push('traitor');
  while (roles.length < size) roles.push(random.pick(BASE_ROLES));
  // Saved side characters take random places (never more than half).
  const saved = Math.min(Math.floor(roles.length / 2), npcs.length);
  const places = roles.map((_, i) => i);
  for (let i = places.length - 1; i > 0; i--) {
    const j = random.int(i + 1);
    [places[i], places[j]] = [places[j], places[i]];
  }
  const fromSaved = new Map<number, Npc>();
  const left = [...npcs];
  for (const place of places.slice(0, saved)) {
    const npc = weightedPick(
      random,
      left,
      (n) => 1 / (1 + (npcUse[n.id ?? ''] ?? 0)),
    );
    left.splice(left.indexOf(npc), 1);
    fromSaved.set(place, npc);
  }
  const cast = roles.map((role, i): CastMember => {
    const id = `c${arc}-${i + 1}`;
    const saved = fromSaved.get(i);
    if (saved) {
      // Painted portraits stay in this browser.
      const npc = { ...saved };
      delete npc.portraitId;
      return { id, npc, ...(saved.id && { sourceId: saved.id }), role };
    }
    const occupation = random.pick(ROLE_OCCUPATIONS[role]);
    const npc = withSeededRandom(`${seed}:npc:${arc}:${i}`, () =>
      generateNpc({ occupation }),
    );
    return { id, npc, role };
  });
  if (rules >= 40) tellApart(seed, arc, cast);
  return castRulesRivals(rules) ? storyCast(seed, arc, cast) : cast;
};

/** Fourth playtest (rules 40): no two people of an arc share a face or a first name; saved ones keep theirs. */
const tellApart = (seed: string, arc: number, cast: CastMember[]) => {
  const looks = new Set<string>();
  const names = new Set<string>();
  const saved = (c: CastMember) => !!c.sourceId;
  for (const c of [...cast.filter(saved), ...cast.filter((x) => !saved(x))]) {
    const { npc } = c;
    if (!saved(c)) {
      const random = createRandom(`${seed}:npc:${arc}:${c.id}:apart`);
      const other = (all: readonly string[], used: Set<string>) => {
        const left = all.filter((x) => !used.has(x));
        return left.length ? random.pick(left) : undefined;
      };
      if (looks.has(npc.content.look)) {
        npc.content = {
          ...npc.content,
          look:
            other(npcFragmentIds('look', npc.occupation), looks) ??
            npc.content.look,
        };
      }
      if (names.has(npc.firstName)) {
        npc.firstName =
          other(firstNamesFor(npc.race, npc.gender), names) ?? npc.firstName;
      }
    }
    looks.add(npc.content.look);
    names.add(npc.firstName);
  }
};

const kitOf = (character: Character) =>
  (CAMPAIGN.kits[character.characterClass] ?? []).filter((id) => ITEMS.has(id));

/** A member as they join: arena skills, their class kit, fed and rested, a hidden tolerance (stage 4). */
export const joinState = (seed: string, m: Member): MemberState => {
  const skills = rollSkills(
    m.character,
    createRandom(`${seed}:skills:${m.id}`),
  );
  return {
    status: 'free',
    skills,
    wounds: [],
    ailments: [],
    dire: [],
    fatigue: 0,
    hunger: 0,
    items: kitOf(m.character),
    upgrades: {},
    lastFeatured: -1,
    base: { ...skills.values },
    discontent: 0,
    tolerance:
      T.toleranceMin +
      createRandom(`${seed}:tolerance:${m.id}`).int(
        T.toleranceMax - T.toleranceMin + 1,
      ),
  };
};

/** The company before its first decision: skills, kits, gold (research R3). */
export const startState = (campaign: Campaign): CampaignState => {
  const members: Record<string, MemberState> = {};
  for (const m of campaign.company) members[m.id] = joinState(campaign.seed, m);
  const state: CampaignState = {
    arc: 0,
    turn: 0,
    length: 0,
    index: 0,
    day: 1,
    arcDay: 1,
    place: { kind: 'road', name: 0 },
    places: [],
    trail: [],
    villainBonus: 0,
    villainStage: 0,
    members,
    order: campaign.company.map((m) => m.id),
    gold: T.startGold,
    supplies: T.startSupplies,
    reputation: 0,
    companyStates: [],
    revealed: [],
    rumours: [],
    heard: [],
    flags: [],
    clock: 0,
    told: {},
    endings: [],
    log: [],
    history: [],
    bonds: {},
    offered: [],
    situations: 0,
    used: {},
    attitudes: {},
    lastSeen: {},
    informed: [],
    arcEnds: [],
    fallen: {},
    actStart: 0,
    clues: [],
    cluesFound: {},
    prepared: 0,
    studied: [],
    seen: [],
    moves: [],
    lieutenants: {},
    foes: {},
    marks: emptyMarks(),
    lost: [],
  };
  beginArc(state, campaign, 0);
  return state;
};
