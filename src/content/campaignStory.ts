/**
 * Written stories (spec 028, rules ≥ 41): an arc whose adversary has a story is told by the scenes written for it. Each
 * road has a reason, the scene found on arrival is the one the reason spoke of, and what a scene decides opens or closes
 * others. People and places belong to one world, kept from arc to arc: whoever dies stays dead, and no scene that needs
 * them ever comes. Everything is replayed from the choices. Part of `campaign.ts`; no module-level value may call into
 * the cycle.
 */
import type {
  Arc,
  BuildingKind,
  Campaign,
  CampaignState,
  CastMember,
  ClueKind,
  Decision,
  FoeFate,
  OptionView,
  Place,
  Season,
  Situation,
  Story,
} from '../types/campaign';
import { limpDays } from './campaignMarks';
import { PLOT_RULES, hasStories, rulesOf } from './campaignPlot';
import { storyShare } from './campaignStoryShare';
import { CAMPAIGN } from './data';
import { createRandom } from './random';
import type { Random } from './random';
import {
  T,
  companyHas,
  companySize,
  drawAside,
  fits,
  freeMembers,
  inRules,
  situationOf,
  startSituation,
  weightedPick,
} from './campaign';
import { announce } from './campaignOutcome';
import { seasonOf } from './campaignStart';
import { samePlace, visit } from './campaignRoad';
import { enterTown } from './campaignVisit';
import { beginVigil, noReturnDecision } from './campaignVigil';
import { finaleFlags } from './campaignFinale';
import { handOf } from './campaignHand';

const S = () => T.stories!;

// --- The world ---------------------------------------------------------------------------------------------

/** World places carry their position from here up as `Place.name`; below are the names of ordinary places. */
export const STORY_PLACE = 1000;

export const isWorldPlace = (place: Place) => place.name >= STORY_PLACE;

const PLACES = new Map(CAMPAIGN.world.places.map((p, i) => [p.id, i]));

/** The place a scene stands at: one of the world's, or a town (`town:<index>`). */
export const placeOf = (at: string): Place => {
  if (at.startsWith('town:'))
    return { kind: 'town', name: Number(at.slice(5)) };
  const i = PLACES.get(at)!;
  return { kind: CAMPAIGN.world.places[i].kind, name: STORY_PLACE + i };
};

export const worldPlace = (place: Place) =>
  CAMPAIGN.world.places[place.name - STORY_PLACE];

/** The side character id of someone of the world. */
export const worldId = (person: string) => `w-${person}`;

const PEOPLE = new Map<string, CastMember>(
  CAMPAIGN.world.people.map((p) => [
    worldId(p.id),
    { id: worldId(p.id), role: p.role, npc: p.npc } as CastMember,
  ]),
);
export const worldMember = (id: string) => PEOPLE.get(id);

/** Dead or gone: nobody meets them again. */
export const lost = (
  state: CampaignState,
  person: string,
  before = Infinity,
) => {
  const dead = state.world?.[`dead:${person}`];
  const gone = state.world?.[`gone:${person}`];
  return (
    (dead !== undefined && dead < before) ||
    (gone !== undefined && gone < before)
  );
};

/** The world remembers something, from now on. */
export const remember = (
  state: CampaignState,
  flag: string,
  at = state.index,
) => {
  (state.world ??= {})[flag] ??= at;
  const [what, who] = flag.split(':');
  if ((what === 'dead' || what === 'gone') && PEOPLE.has(worldId(who)))
    ((state.rivals ??= { grievances: {}, rivalries: {} }).fates ??= {})[
      worldId(who)
    ] = what;
};

// --- Conditions ----------------------------------------------------------------------------------------------

type Term = { flag: string; not: boolean };
const PARSED = new Map<string, Term[][]>();

/** `a & !b | c`: any of the parts between bars, each holding all its flags. */
const parse = (condition: string) => {
  let parsed = PARSED.get(condition);
  if (!parsed) {
    parsed = condition.split('|').map((part) =>
      part.split('&').map((term) => {
        const flag = term.trim();
        return flag.startsWith('!')
          ? { flag: flag.slice(1), not: true }
          : { flag, not: false };
      }),
    );
    PARSED.set(condition, parsed);
  }
  return parsed;
};

/**
 * Whether a condition holds. `lost:<person>` is someone dead or gone, anything else a flag; `before` keeps to what the
 * world remembered before that step (an older entry told again).
 */
export const holds = (
  state: CampaignState,
  condition: string | undefined,
  before = Infinity,
) => {
  if (!condition) return true;
  const known = (flag: string) => {
    if (flag.startsWith('lost:')) return lost(state, flag.slice(5), before);
    const at = state.world?.[flag];
    return at !== undefined && at < before;
  };
  return parse(condition).some((all) =>
    all.every((t) => known(t.flag) !== t.not),
  );
};

// --- Stories -----------------------------------------------------------------------------------------------

const STORIES = new Map(CAMPAIGN.stories.map((s) => [s.id, s]));
export const storyById = (id: string) => STORIES.get(id);
const BY_GOAL = new Map(CAMPAIGN.stories.map((s) => [s.goal, s]));

/** The story an arc tells, if its adversary's was written when it began. */
export const storyOf = (campaign: Campaign, arc: number): Story | undefined => {
  const stored = campaign.arcs[arc];
  return stored && (stored.rules ?? 0) >= 41
    ? BY_GOAL.get(stored.goalId)
    : undefined;
};

/** The season it is where the company stands: a story may be told in one of its own, whatever the calendar says. */
export const seasonNow = (campaign: Campaign, state: CampaignState): Season =>
  storyOf(campaign, state.arc)?.season ?? seasonOf(campaign, state.day);

/** Whether one of the company's own scenes may be told in the arc's story. */
export const suitsStory = (campaign: Campaign, arc: number, id: string) =>
  !storyOf(campaign, arc)?.without?.includes(id);

/** What a scene of the company's own may ask of the sky, within what the arc's story allows. */
export const storySky = (
  campaign: Campaign,
  arc: number,
  sky: Situation['sky'],
): Situation['sky'] => {
  const own = storyOf(campaign, arc)?.weathers;
  if (!own) return sky;
  const both = sky?.weathers?.filter((w) => own.includes(w)) ?? own;
  return { ...sky, weathers: both.length ? both : sky!.weathers };
};

const NOBODY: CastMember[] = [];
const CASTS = new Map<string, CastMember[]>();
/** The people of the arc's story, as side characters. */
export const storyCast = (campaign: Campaign, arc: number): CastMember[] => {
  const story = storyOf(campaign, arc);
  if (!story) return NOBODY;
  let cast = CASTS.get(story.id);
  if (!cast) {
    cast = story.people.map((p) => PEOPLE.get(worldId(p))!);
    CASTS.set(story.id, cast);
  }
  return cast;
};

/** The stories a campaign has not told, whose adversary it never settled with. */
const untold = (previous: Arc[], foes: Record<string, FoeFate>) =>
  CAMPAIGN.stories.filter(
    (s) =>
      !s.finale &&
      !foes[s.villain] &&
      !previous.some((a) => a.villainId === s.villain),
  );

/** Whether another arc can follow this one: always with ordinary arcs, else while a story is left (or already begun). */
export const roadGoesOn = (campaign: Campaign, state: CampaignState) =>
  storyShare.ordinary ||
  !!campaign.arcs[state.arc + 1] ||
  untold(campaign.arcs, state.foes).length > 0;

/**
 * A new arc may go to an adversary whose story is written and was not told in this campaign (its own stream, so the
 * others are drawn as before); one told in a campaign finished lately comes less.
 */
export const storyArc = (
  seed: string,
  n: number,
  drawn: Pick<Arc, 'villainId' | 'goalId'>,
  previous: Arc[],
  foes: Record<string, FoeFate>,
  /** Adversaries of the stories the player's finished campaigns told. */
  faced: ReadonlySet<string> = new Set(),
): Pick<Arc, 'villainId' | 'goalId'> => {
  if (PLOT_RULES < 41) return drawn;
  const open = untold(previous, foes);
  if (!open.length) return drawn;
  const random = createRandom(`${seed}:story:${n}`);
  const story = weightedPick(random, open, (s) =>
    faced.has(s.villain) ? S().toldBefore : 1,
  );
  const share =
    (n === 0 ? storyShare.first : storyShare.later) *
    (faced.has(story.villain) ? S().toldBefore : 1);
  return !storyShare.ordinary || random.next() < share
    ? { villainId: story.villain, goalId: story.goal }
    : drawn;
};

/** Every scene but the confrontation, which the climax draws (`campaignLair.ts`). */
const SCENES = CAMPAIGN.situations.filter(
  (s) => s.story && s.kind !== 'climax',
);
const OF = new Map(
  CAMPAIGN.stories.map((s) => [
    s.id,
    SCENES.filter((x) => x.story!.id === s.id),
  ]),
);

const everyoneThere = (state: CampaignState, s: Situation) => {
  const { with: met, people } = s.story!;
  return !(met && lost(state, met)) && !people?.some((p) => lost(state, p));
};

const lieutenantThere = (state: CampaignState, s: Situation) => {
  const id = s.story!.lieutenant;
  if (!id) return true;
  const fate = state.lieutenants[id];
  return fate !== 'beaten' && fate !== 'spared';
};

/** Whether a scene of a story can be told now (never twice; the act aside when a road was already taken for it). */
export const storyFits = (
  state: CampaignState,
  campaign: Campaign,
  s: Situation,
  anyAct = false,
) =>
  state.told[s.id] === undefined &&
  (anyAct || !s.acts || !state.act || s.acts.includes(state.act)) &&
  holds(state, s.story!.when) &&
  everyoneThere(state, s) &&
  lieutenantThere(state, s) &&
  fits(state, campaign, s);

const scenesOf = (state: CampaignState, campaign: Campaign, on?: string) =>
  (OF.get(state.story?.id ?? '') ?? []).filter(
    (s) => s.story!.on === on && storyFits(state, campaign, s),
  );

const start = (
  state: CampaignState,
  campaign: Campaign,
  s: Situation,
  random: Random,
  inTown = false,
) => startSituation(state, campaign, s, random, inTown);

const pickScene = (random: Random, list: Situation[], state: CampaignState) =>
  weightedPick(random, list, (s) =>
    s.when?.recruit ? T.recruitWeights[companySize(state)] : (s.weight ?? 1),
  );

/** The arc opens: what is not the same from one play to the next, then the first scene and its place. */
export const openStory = (state: CampaignState, campaign: Campaign) => {
  const story = storyOf(campaign, state.arc);
  delete state.story;
  if (!story) return false;
  state.story = { id: story.id };
  const random = createRandom(`${campaign.seed}:story:${state.arc}:open`);
  for (const set of story.draws ?? [])
    remember(state, random.pick(set), state.index - 1);
  // Spec 029: a finale opens with what this campaign brings to it.
  if (story.finale)
    for (const flag of finaleFlags(campaign, state, handOf(campaign).id))
      remember(state, flag, state.index - 1);
  const scene = pickScene(random, scenesOf(state, campaign, 'opening'), state);
  state.story.heading = {
    place: placeOf(scene.story!.at!),
    lead: scene.id,
  };
  visit(state, state.story.heading.place);
  return true;
};

/** The leads open now: scenes a road leads to, elsewhere than here unless `here`. */
export const openLeads = (
  state: CampaignState,
  campaign: Campaign,
  here = false,
) =>
  scenesOf(state, campaign).filter(
    (s) => samePlace(placeOf(s.story!.at!), state.place) === here,
  );

/** Short of food, or someone hurt: the town is worth the road by itself. */
const needOf = (state: CampaignState): 'supplies' | 'rest' | undefined => {
  const free = freeMembers(state);
  if (state.supplies < free.length * 4) return 'supplies';
  if (
    state.gold > 0 &&
    free.some((id) => {
      const m = state.members[id];
      return m.wounds.length + m.dire.length > 0;
    })
  )
    return 'rest';
  return undefined;
};

/** Two or three roads, each with its reason, to distinct places; the town when it is needed; a camp when tired. */
const roadsOf = (
  state: CampaignState,
  campaign: Campaign,
): Decision | undefined => {
  const story = STORIES.get(state.story!.id)!;
  const random = createRandom(
    `${campaign.seed}:story:${state.arc}:roads:${state.index}`,
  );
  const leads = openLeads(state, campaign);
  if (!leads.length) return undefined;
  const shown = new Set(state.story!.offered);
  const count = 2 + random.int(2);
  const picked: { place: Place; lead: string }[] = [];
  let left = leads;
  while (picked.length < count && left.length) {
    const s = weightedPick(
      random,
      left,
      // What was already on offer gives way a little to what has just been learned.
      (x) => (x.weight ?? 1) * (shown.has(x.id) ? 0.6 : 1),
    );
    const place = placeOf(s.story!.at!);
    picked.push({ place, lead: s.id });
    left = left.filter((x) => !samePlace(placeOf(x.story!.at!), place));
  }
  const town: Place = { kind: 'town', name: story.town };
  const need = needOf(state);
  if (
    !samePlace(town, state.place) &&
    !picked.some((p) => p.place.kind === 'town') &&
    (picked.length < 2 ||
      (need && random.next() < 0.8) ||
      random.next() < S().town)
  )
    picked.push({ place: town, lead: need ?? 'town' });
  // What an older story left behind may be worth a detour.
  const back = roadBack(state, campaign, random, S().back);
  if (back && !picked.some((p) => samePlace(p.place, back.place)))
    picked.push(back);
  state.story!.offered = picked.map((p) => p.lead);
  const [min, max] = S().days;
  const cart = state.flags.includes('cart') ? T.cartDays : 0;
  const pathfinder = companyHas(state, 'pathfinder') ? 1 : 0;
  const options: OptionView[] = picked.map(({ place, lead }, index) => {
    const wild = place.kind === 'marsh' || place.kind === 'mountain';
    const days =
      min + random.int(max - min + 1) - cart - (wild ? pathfinder : 0);
    return {
      index,
      id: place.kind,
      destination: {
        place,
        known: state.places.some((p) => samePlace(p, place)),
      },
      lead,
      cost: { days: Math.max(1, days) + limpDays(state, place.kind) },
      danger:
        (isWorldPlace(place) && worldPlace(place).danger) ||
        CAMPAIGN.places[place.kind].danger,
      modifiers: [],
      available: true,
    };
  });
  if (freeMembers(state).some((id) => state.members[id].fatigue >= 2))
    options.push({
      index: options.length,
      id: 'camp',
      cost: { days: 1 },
      modifiers: [],
      available: true,
    });
  return { kind: 'crossroads', options };
};

/** Where the company was going: the scene it came for, else another one there, else the roads again. */
const arrive = (state: CampaignState, campaign: Campaign): boolean => {
  const heading = state.story!.heading!;
  delete state.story!.heading;
  if (!samePlace(state.place, heading.place)) visit(state, heading.place);
  if (heading.place.kind === 'town' && state.turn > 0) {
    enterTown(state, campaign);
    return true;
  }
  const random = createRandom(
    `${campaign.seed}:story:${state.arc}:arrive:${state.index}`,
  );
  const meant = heading.lead ? situationOf(heading.lead) : undefined;
  const scene =
    meant?.story && storyFits(state, campaign, meant, true)
      ? meant
      : openLeads(state, campaign, true)[0];
  if (!scene) return false;
  start(state, campaign, scene, random);
  return true;
};

/** The next moment of a story, outside its confrontation: always leaves something to decide. */
export const storyTurn = (state: CampaignState, campaign: Campaign) => {
  const story = state.story!;
  const random = createRandom(
    `${campaign.seed}:story:${state.arc}:turn:${state.index}`,
  );
  if (state.act === 'hunt') remember(state, `act:${story.id}:hunt`);
  if (state.act === 'hunt' && state.actStart === state.index) {
    const answer = scenesOf(state, campaign, 'hunt');
    if (answer.length) {
      start(state, campaign, pickScene(random, answer, state), random);
      return;
    }
  }
  if (story.heading && arrive(state, campaign)) return;
  const roads = roadsOf(state, campaign);
  if (roads) {
    state.pending = roads;
    return;
  }
  const here = openLeads(state, campaign, true);
  if (here.length) {
    start(state, campaign, pickScene(random, here, state), random);
    return;
  }
  // Nothing more to learn: the story moves on by itself.
  if (state.act === 'lead') beginVigil(state, campaign, 'hunt');
  else if (state.pace && state.pace.offered < 0) {
    state.pace.offered = state.pace.scenes;
    state.pending = noReturnDecision(state);
  } else beginVigil(state, campaign, 'confrontation');
};

/** The eve of the confrontation: whoever is there for it (once). */
export const storyEve = (state: CampaignState, campaign: Campaign) => {
  const eve = scenesOf(state, campaign, 'eve');
  if (
    !eve.length ||
    (OF.get(state.story!.id) ?? []).some(
      (s) => s.story!.on === 'eve' && state.told[s.id] !== undefined,
    )
  )
    return false;
  const random = createRandom(`${campaign.seed}:story:${state.arc}:eve`);
  start(state, campaign, pickScene(random, eve, state), random);
  return true;
};

const NEEDS = CAMPAIGN.situations.filter(
  (s) =>
    (s.when?.dire || s.when?.captive) &&
    !s.when.cast &&
    !s.when.clue &&
    !s.when.sworn &&
    s.kind !== 'town' &&
    s.kind !== 'climax' &&
    s.kind !== 'boss' &&
    s.stages.includes('middle'),
);

/**
 * On the way to the place a road was taken for: a matter of life and death first, else something of the members' own,
 * else a scene of the story. Returns whether one began; the company arrives after it.
 */
export const onTheWay = (state: CampaignState, campaign: Campaign) => {
  const random = createRandom(
    `${campaign.seed}:story:${state.arc}:way:${state.index}`,
  );
  const rules = rulesOf(campaign, state.arc);
  const urgent = NEEDS.filter(
    (s) =>
      inRules(s, rules) &&
      state.told[s.id] !== state.arc &&
      fits(state, campaign, s),
  );
  if (urgent.length && random.next() < S().need) {
    start(state, campaign, random.pick(urgent), random);
    return true;
  }
  if (random.next() < S().interlude && drawAside(state, campaign)) return true;
  if (random.next() >= S().road) return false;
  const scenes = scenesOf(state, campaign, 'road');
  if (!scenes.length) return false;
  start(state, campaign, pickScene(random, scenes, state), random);
  return true;
};

// --- Towns ----------------------------------------------------------------------------------------------------

const TOWN_SCENES = SCENES.filter((s) => s.story!.at?.startsWith('town:'));

/** The story's scenes that wait in this town (in the street, or in a building), and those an older story left there. */
export const townStories = (
  state: CampaignState,
  campaign: Campaign,
  place: Place,
  building?: BuildingKind,
) =>
  hasStories(campaign, state.arc)
    ? TOWN_SCENES.filter(
        (s) =>
          s.story!.building === building &&
          samePlace(placeOf(s.story!.at!), place) &&
          (s.story!.on === 'after'
            ? afterFits(state, campaign, s)
            : s.story!.id === state.story?.id &&
              !s.story!.on &&
              storyFits(state, campaign, s)),
      )
    : [];

/** What is said in town, not heard yet. */
export const storyRumour = (state: CampaignState) =>
  STORIES.get(state.story?.id ?? '')?.rumours?.find(
    (r) => state.world?.[`heard:${r.id}`] === undefined && holds(state, r.when),
  );

// --- Afterwards ------------------------------------------------------------------------------------------------

const AFTER = SCENES.filter((s) => s.story!.on === 'after');

/** A scene of an older story, told in a later arc: what became of its people and places. */
const afterFits = (state: CampaignState, campaign: Campaign, s: Situation) =>
  state.world?.[`over:${s.story!.id}`] !== undefined &&
  s.story!.id !== state.story?.id &&
  storyFits(state, campaign, s, true);

/** Rules ≥ 41: one road may lead back where an older story was. */
export const roadBack = (
  state: CampaignState,
  campaign: Campaign,
  random: Random,
  chance = S().after,
): { place: Place; lead: string } | undefined => {
  if (!hasStories(campaign, state.arc) || !state.world) return undefined;
  const open = AFTER.filter(
    (s) =>
      !samePlace(placeOf(s.story!.at!), state.place) &&
      afterFits(state, campaign, s),
  );
  if (!open.length || random.next() >= chance) return undefined;
  const s = random.pick(open);
  return { place: placeOf(s.story!.at!), lead: s.id };
};

/** The company is back there. */
export const comeBack = (
  state: CampaignState,
  campaign: Campaign,
  lead: string | undefined,
) => {
  const s = lead ? situationOf(lead) : undefined;
  if (!s?.story || !afterFits(state, campaign, s)) return false;
  start(
    state,
    campaign,
    s,
    createRandom(`${campaign.seed}:story:after:${state.index}`),
  );
  return true;
};

/** The arc is over: the world remembers how. */
export const closeStory = (
  state: CampaignState,
  ending: string,
  fate: string | undefined,
) => {
  if (!state.story) return;
  const id = state.story.id;
  remember(state, `over:${id}`);
  remember(state, `end:${id}:${ending}`);
  if (ending === 'victory' || ending === 'bittersweet')
    remember(state, `won:${id}`);
  if (fate) remember(state, `fate:${id}:${fate}`);
  delete state.story.heading;
};

/**
 * A clue the story has just taught, a lieutenant's fate: conditions read them like any flag. What was learned belongs
 * to its own story: the next one starts from nothing.
 */
export const rememberClue = (state: CampaignState, kind: ClueKind) => {
  if (state.story) remember(state, `clue:${state.story.id}:${kind}`);
};
export const rememberLieutenant = (
  state: CampaignState,
  id: string,
  fate: string,
) => {
  if (state.story) remember(state, `${id}:${fate}`);
};

/** The company reaches the adversary's own place. */
export const storyLair = (state: CampaignState) => {
  const story = STORIES.get(state.story?.id ?? '');
  if (!story) return;
  const place = placeOf(story.lair);
  state.town = undefined;
  if (samePlace(state.place, place)) return;
  visit(state, place);
  announce(state, 'lair-wild', [], undefined, undefined, { place });
};
