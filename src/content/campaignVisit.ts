/**
 * Campaign towns (spec 018 stage 3, research R9): a visit's buildings and services, prices and stock, infiltration and
 * arrests (rules ≥ 13), districts and incidents (rules ≥ 14). Moved out of `campaign.ts`, which steps a visit's
 * choices through `resolveTown` and `resolveService`.
 */

import type { Skill } from '../types/arena';
import { BUILDINGS } from '../types/campaign';
import type {
  BuildingKind,
  Campaign,
  CampaignState,
  ClueKind,
  CompanyFlag,
  CureTarget,
  Decision,
  DistrictId,
  Entry,
  LootSize,
  MemberState,
  OptionView,
  Place,
  ServiceKind,
  Situation,
} from '../types/campaign';
import { isClosed, placeKey } from './campaignAdversary';
import { cluesFor } from './campaignClues';
import { itemToLose } from './campaignCosts';
import { G, happens } from './campaignGrades';
import { lootOf, lootSize } from './campaignLoot';
import { relicInLoot } from './campaignRelics';
import {
  hasMarks,
  openDebts,
  standingFactor,
  standingOf,
} from './campaignMarks';
import { townRemembers } from './campaignLegacy';
import {
  hasHubs,
  hasInfiltration,
  hasLeadingRumours,
  rulesOf,
} from './campaignPlot';
import {
  gradedRefusal,
  greetingsOf,
  hasLivingTowns,
  refusalOf,
  regardWord,
  rulerHere,
  streetChance,
  townData,
  townPriceFactor,
  townRegard,
  townWeight,
} from './campaignTowns';
import { ARENA, CAMPAIGN, STARTING_ITEMS } from './data';
import { createRandom } from './random';
import type { Context } from './campaignOutcome';
import {
  castOf,
  characterOf,
  drawSituation,
  fits,
  freeMembers,
  hasDire,
  HUB,
  inRules,
  isFriendly,
  isHostile,
  ITEMS,
  pacedTurn,
  situationOf,
  startSituation,
  T,
  weightedPick,
} from './campaign';
import {
  announce,
  applyCost,
  applyEffect,
  contextFor,
  flush,
  passDays,
} from './campaignOutcome';
import { hailRivals } from './campaignLair';
import { placeRumour, samePlace } from './campaignRoad';
import { remember, storyRumour, townStories } from './campaignStory';

// --- Towns (stage 3, research R9) -------------------------------------------------

const ERRANDS = CAMPAIGN.situations.filter((s) => s.kind === 'errand');

const RECIPES = ARENA.events.flatMap((k) => (k.craft ? [k.craft] : []));

/** A town's size and buildings: fixed per name, so a town that comes back is the same. */
export const townOf = (place: Place) =>
  CAMPAIGN.towns[place.name] ?? CAMPAIGN.towns[0];

export const forgetUpgrade = (m: MemberState, itemId: string) => {
  if (!m.items.includes(itemId) && m.upgrades?.[itemId]) {
    delete m.upgrades[itemId];
  }
};

export const wanted = (state: CampaignState) =>
  state.companyStates.some((d) => d.id === 'outlawed' || d.id === 'hunted');

/** What a service or an item costs now: reputation lowers it, a price on the company's head raises it. */
export const priceOf = (state: CampaignState, base: number) => {
  const price = Math.round(base * (1 - T.priceStep * state.reputation));
  // Spec 020 stage 5: a town that welcomes the company sells cheaper, a cold one dearer.
  const standing = state.town ? standingFactor(state, state.town.place) : 1;
  // Spec 021 stage 5: the town's people, kin and ruler (rules ≥ 11).
  const town = state.town?.factor ?? 1;
  return Math.max(
    1,
    Math.round(price * (wanted(state) ? T.wantedFactor : 1) * standing * town),
  );
};

const basePrice = (id: string) => CAMPAIGN.prices[id] ?? 10;

const servicePrice = (state: CampaignState, id: string) =>
  priceOf(state, basePrice(`service.${id}`));

/** The skill an item serves: the blacksmith's, else its first bonus. */
const itemSkill = (itemId: string): Skill | undefined =>
  CAMPAIGN.forge[itemId] ??
  (Object.keys(ITEMS.get(itemId)?.bonuses ?? {})[0] as Skill | undefined);

/** Who takes a bought item: the free member who gains most, with room to carry it. */
export const receiverOf = (state: CampaignState, itemId: string) => {
  const room = freeMembers(state).filter(
    (id) => state.members[id].items.length < T.maxItems,
  );
  const skill = itemSkill(itemId);
  let best: string | undefined;
  for (const id of room) {
    if (!best) {
      best = id;
      continue;
    }
    const a = state.members[id];
    const b = state.members[best];
    const better = skill
      ? a.skills.values[skill] > b.skills.values[skill]
      : a.items.length < b.items.length;
    if (better) best = id;
  }
  return best;
};

/** The merchant's stock: the same during an arc (`${seed}:stock:${arc}:${name}`). */
export const stockOf = (
  state: CampaignState,
  campaign: Campaign,
  building: BuildingKind,
) => {
  const place = state.town?.place ?? state.place;
  const data = CAMPAIGN.buildings[building];
  const random = createRandom(
    `${campaign.seed}:stock:${state.arc}:${place.name}:${building}`,
  );
  if (building === 'merchant') {
    const size = townOf(place).size;
    const items = random
      .shuffle(STARTING_ITEMS.map((i) => i.id))
      .slice(0, T.stock[size]);
    if (size === 'city') {
      const rare = ARENA.items.filter((i) => i.rarity === 'rare');
      items.push(random.pick(rare).id);
    }
    return items;
  }
  const sells = data.sells ?? [];
  return data.stock ? random.shuffle([...sells]).slice(0, data.stock) : sells;
};

/**
 * Spec 022 stage 1: the find goes to whoever found it, else to a free member with room; with every bag full it is sold
 * on the spot for what a buyer would pay. Gold is gold.
 */
export const findLoot = (
  ctx: Context,
  size: LootSize,
  outcome: 'success' | 'critical-success',
) => {
  const { state, campaign } = ctx;
  // Spec 027 stage 3: now and then, something with a past lies among the rest.
  const relic = relicInLoot(ctx, lootSize(size, outcome));
  if (relic) {
    ctx.applied.push(relic);
    return;
  }
  const loot = lootOf(campaign.seed, state.index, size, outcome);
  if (loot.item) {
    const room = (id: string) => state.members[id].items.length < T.maxItems;
    const free = freeMembers(state);
    const member =
      ctx.actor && free.includes(ctx.actor) && room(ctx.actor)
        ? ctx.actor
        : free.find(room);
    if (member) {
      state.members[member].items.push(loot.item);
      ctx.applied.push({
        kind: 'loot',
        size: loot.size,
        item: loot.item,
        member,
      });
      return;
    }
    const gold = Math.max(1, Math.floor(basePrice(loot.item) * T.sellRate));
    state.gold += gold;
    ctx.applied.push({
      kind: 'loot',
      size: loot.size,
      item: loot.item,
      sold: true,
      gold,
    });
    return;
  }
  state.gold += loot.gold!;
  ctx.applied.push({ kind: 'loot', size: loot.size, gold: loot.gold });
};

/** The town's buildings, in their order, then "Leave". */
export const townDecision = (
  state: CampaignState,
  campaign?: Campaign,
): Decision => {
  const place = state.town?.place ?? state.place;
  const own = townOf(place).buildings;
  // Spec 021 stage 5: districts, and doors shut by the townsfolk or a faction (rules ≥ 11).
  const living = !!campaign && hasLivingTowns(campaign, state.arc);
  const districts = living ? townData(place).districts : undefined;
  // Spec 020 stage 4: a town the adversary bought keeps its doors shut.
  const closed = isClosed(state, place);
  // Spec 020 stage 5: a town that barred the company keeps its buildings shut too (graded rules: door by door).
  const graded = !!campaign && !!state.graded;
  const barred = !graded && !closed && standingOf(state, place) === 'barred';
  const listed = BUILDINGS.filter((b) => own.includes(b));
  // Spec 021 stage 6: in a town of several districts, the company is in one of them at a time (rules ≥ 14).
  const walks =
    !!districts && districts.length > 1 && hasHubs(campaign!, state.arc);
  const here = walks ? state.town?.district : undefined;
  const buildings = walks
    ? here
      ? listed.filter((b) =>
          districts!.find((d) => d.id === here)?.buildings.includes(b),
        )
      : []
    : districts
      ? districts.flatMap((d) => listed.filter((b) => d.buildings.includes(b)))
      : listed;
  // Stage 4: one member may go about their own business while the others visit.
  const free = freeMembers(state);
  const errands =
    free.length >= 2 && !state.errand && !closed
      ? free.map((member) => ({
          id: `errand:${member}`,
          service: 'errand' as const,
          member,
        }))
      : [];
  // Rules ≥ 13: a door that refused the company can be slipped through (a row of its own, after the building).
  const sneaky = !!campaign && hasInfiltration(campaign, state.arc);
  const rows: Omit<OptionView, 'index'>[] = [];
  for (const building of buildings) {
    const refused = closed
      ? undefined
      : graded
        ? gradedRefusal(campaign!, state, place, building)
        : living && !barred
          ? refusalOf(campaign!, state, place, building)
          : undefined;
    const district = districts?.find((d) => d.buildings.includes(building))?.id;
    const shut = closed || barred || !!refused;
    rows.push({
      id: building,
      building,
      modifiers: [],
      available: !shut,
      ...(closed && { reason: 'closed' }),
      ...(barred && { reason: 'barred' }),
      ...(refused && { reason: refused }),
      ...(district && { district }),
    });
    if (shut && sneaky) {
      rows.push({
        id: `sneak:${building}`,
        service: 'sneak',
        building,
        modifiers: [],
        available: true,
        ...(district && { district }),
      });
    }
  }
  if (walks) {
    for (const d of districts!) {
      if (d.id === here) continue;
      rows.push({
        id: `district:${d.id}`,
        service: 'district',
        district: d.id,
        modifiers: [],
        available: true,
      });
    }
  }
  for (const errand of errands) {
    rows.push({ ...errand, modifiers: [], available: true });
  }
  rows.push({
    id: 'leave',
    service: 'leave',
    modifiers: [],
    available: true,
  });
  return {
    kind: 'town',
    place,
    options: rows.map((row, index) => ({ ...row, index })),
  };
};

type Offer = Omit<OptionView, 'index' | 'modifiers' | 'available'> & {
  available?: boolean;
  reason?: string;
};

const cureOffers = (state: CampaignState, building: BuildingKind): Offer[] => {
  const offers: Offer[] = [];
  const lifts = building === 'temple' || building === 'mageTower';
  for (const member of freeMembers(state)) {
    const m = state.members[member];
    const add = (cure: CureTarget, price: string) =>
      offers.push({
        id: `cure:${member}:${cure.wound ?? cure.ailment ?? cure.dire}`,
        service: 'cure',
        member,
        cure,
        price: servicePrice(state, price),
      });
    if (building !== 'mageTower') {
      for (const wound of m.wounds) add({ wound }, 'cure.wound');
      for (const a of m.ailments) add({ ailment: a.id }, 'cure.ailment');
      for (const d of m.dire) {
        if (d.family === 'body') add({ dire: d.id }, 'cure.body');
      }
    }
    if (lifts && hasDire(m, 'cursed')) {
      add(
        { dire: 'cursed' },
        building === 'temple' ? 'cure.cursed' : 'cure.cursed.tower',
      );
    }
  }
  return offers;
};

const sellOffers = (state: CampaignState, full: boolean): Offer[] => {
  const seen = new Set<string>();
  const offers: Offer[] = [];
  for (const member of freeMembers(state)) {
    for (const item of state.members[member].items) {
      if (seen.has(item)) continue;
      seen.add(item);
      const base = basePrice(item);
      offers.push({
        id: `sell:${item}`,
        service: 'sell',
        item,
        member,
        price: Math.max(1, full ? base : Math.floor(base * T.sellRate)),
      });
    }
  }
  return offers;
};

/** The arc's merchants (stage 5): a friendly one lowers the prices, a hostile one turns the company away. */
export const merchantMood = (state: CampaignState, campaign: Campaign) => {
  const moods = castOf(campaign, state.arc)
    .filter((c) => c.role === 'merchant')
    .map((c) => state.attitudes[c.id] ?? 0);
  if (state.graded) {
    // Graded rules: per visit, warmth may lower prices and coldness may shut the stall, never for certain.
    const key = `${campaign.seed}:merchant:${state.town?.visit ?? state.index}`;
    const best = Math.max(0, ...moods);
    const worst = Math.min(0, ...moods);
    if (happens(`${key}:friendly`, best, G().friendly))
      return 'friendly' as const;
    if (happens(`${key}:hostile`, -worst, G().merchant))
      return 'hostile' as const;
    return undefined;
  }
  if (moods.some(isFriendly)) return 'friendly' as const;
  if (moods.some(isHostile)) return 'hostile' as const;
  return undefined;
};

const merchantPrice = (
  state: CampaignState,
  campaign: Campaign,
  base: number,
) =>
  merchantMood(state, campaign) === 'friendly'
    ? Math.max(1, Math.round(priceOf(state, base) * (1 - T.friendlyDiscount)))
    : priceOf(state, base);

const buyOffers = (
  state: CampaignState,
  campaign: Campaign,
  building: BuildingKind,
): Offer[] => {
  const merchant = building === 'merchant';
  const refused = merchant && merchantMood(state, campaign) === 'hostile';
  return stockOf(state, campaign, building).map((item) => {
    const member = receiverOf(state, item);
    return {
      id: `buy:${item}`,
      service: 'buy',
      item,
      ...(member && { member }),
      price: merchant
        ? merchantPrice(state, campaign, basePrice(item))
        : priceOf(state, basePrice(item)),
      ...(!member && { available: false, reason: 'full' }),
      ...(refused && { available: false, reason: 'hostile' }),
    };
  });
};

/**
 * Rules ≥ 26: whether the tavern talks of the adversary (`tuning.rumours.adversary`, always once every other rumour
 * is heard): a clue kind still unknown and not yet pointed to, else nothing.
 */
const adversaryRumour = (
  state: CampaignState,
  campaign: Campaign,
  noneLeft: boolean,
): ClueKind | undefined => {
  if (!hasLeadingRumours(campaign, state.arc)) return undefined;
  const unknown = cluesFor(campaign, state.arc).filter(
    (c) => !state.clues.includes(c.id) && !state.leads?.includes(c.kind),
  );
  if (!unknown.length) return undefined;
  const random = createRandom(
    `${campaign.seed}:rumour:adversary:${state.index}`,
  );
  if (!noneLeft && random.next() >= (CAMPAIGN.tuning.rumours?.adversary ?? 0))
    return undefined;
  return random.pick(unknown).kind;
};

/** A friendly informant tells one rumour per arc for nothing (stage 5). */
export const informantFree = (state: CampaignState, campaign: Campaign) =>
  !state.informed.includes(state.arc) &&
  castOf(campaign, state.arc).some((c) => {
    const attitude = state.attitudes[c.id] ?? 0;
    if (c.role !== 'informant') return false;
    // Graded rules: a warm informant may share for nothing, drawn per visit.
    return state.graded
      ? happens(
          `${campaign.seed}:informant:${state.town?.visit ?? state.index}:${c.id}`,
          attitude,
          G().friendly,
        )
      : isFriendly(attitude);
  });

const smithOffers = (state: CampaignState): Offer[] => {
  const offers: Offer[] = [];
  for (const member of freeMembers(state)) {
    const m = state.members[member];
    for (const item of new Set(m.items)) {
      if (!CAMPAIGN.forge[item]) continue;
      const level = (m.upgrades?.[item] ?? 0) + 1;
      if (level > T.forgeMax) continue;
      offers.push({
        id: `upgrade:${member}:${item}`,
        service: 'upgrade',
        member,
        item,
        level,
        price: priceOf(state, T.forgePrice * level),
      });
    }
  }
  for (const recipe of RECIPES) {
    const [first, second] = recipe.from;
    const holder = freeMembers(state).find((id) =>
      state.members[id].items.includes(first),
    );
    const other = freeMembers(state).find((id) => {
      const items = state.members[id].items;
      return first === second
        ? items.filter((i) => i === second).length > (id === holder ? 1 : 0)
        : items.includes(second);
    });
    if (!holder || !other) continue;
    offers.push({
      id: `forge:${recipe.to}`,
      service: 'forge',
      member: holder,
      item: first,
      to: recipe.to,
      price: priceOf(state, T.craftPrice),
    });
  }
  return offers;
};

const flagOffer = (
  state: CampaignState,
  service: 'study' | 'cart' | 'bless',
  flag: CompanyFlag,
): Offer => ({
  id: service,
  service,
  price: servicePrice(state, service),
  ...(state.flags.includes(flag) && { available: false, reason: 'flag' }),
});

const rumourOffer = (
  state: CampaignState,
  campaign: Campaign,
  price: string,
): Offer => ({
  id: 'rumour',
  service: 'rumour',
  price: informantFree(state, campaign) ? 0 : servicePrice(state, price),
  ...(CAMPAIGN.rumours.every((r) => state.heard.includes(r)) &&
    !(state.story && storyRumour(state)) && {
      available: false,
      reason: 'rumours',
    }),
});

/** A building's services, each with its price (research R9), then "Back to the town". */
export const serviceDecision = (
  state: CampaignState,
  campaign: Campaign,
  building: BuildingKind,
): Decision => {
  refreshTownFactor(state, campaign);
  const offers: Offer[] = [];
  switch (building) {
    case 'merchant':
      offers.push(...buyOffers(state, campaign, building), {
        id: 'supplies',
        service: 'supplies',
        price: merchantPrice(state, campaign, basePrice('service.supplies')),
        ...(merchantMood(state, campaign) === 'hostile' && {
          available: false,
          reason: 'hostile',
        }),
      });
      offers.push(...sellOffers(state, false));
      break;
    case 'blacksmith':
      offers.push(...smithOffers(state));
      break;
    case 'healer':
      offers.push(...cureOffers(state, building));
      break;
    case 'temple': {
      const refused = state.companyStates.some((d) => d.id === 'outlawed');
      offers.push(
        ...cureOffers(state, building).map((o) =>
          refused ? { ...o, available: false, reason: 'outlawed' } : o,
        ),
      );
      break;
    }
    case 'tavern':
      offers.push(
        {
          id: 'inn',
          service: 'inn',
          price: priceOf(
            state,
            basePrice('service.inn') * freeMembers(state).length,
          ),
        },
        rumourOffer(state, campaign, 'rumour'),
      );
      break;
    case 'library':
      offers.push(rumourOffer(state, campaign, 'rumour.library'));
      offers.push(flagOffer(state, 'study', 'studied'));
      break;
    case 'mageTower':
      offers.push(...cureOffers(state, building));
      offers.push(...buyOffers(state, campaign, building));
      break;
    case 'guildHall':
      offers.push(...buyOffers(state, campaign, building));
      offers.push(...sellOffers(state, true));
      break;
    case 'stables':
      offers.push(flagOffer(state, 'cart', 'cart'));
      break;
    case 'arena': {
      const fight = CAMPAIGN.buildings.arena.situations[0];
      const told = state.told[fight] === state.arc;
      offers.push({
        id: 'fight',
        service: 'fight',
        price: servicePrice(state, 'fight'),
        ...(told && { available: false, reason: 'told' }),
      });
      break;
    }
    case 'shrine':
      offers.push(flagOffer(state, 'bless', 'blessed'));
      break;
  }
  offers.push({ id: 'back', service: 'back' });
  const place = state.town?.place ?? state.place;
  return {
    kind: 'service',
    place,
    building,
    options: offers.map(({ available, reason, ...offer }, index) => {
      const short =
        available !== false &&
        offer.service !== 'sell' &&
        (offer.price ?? 0) > state.gold;
      return {
        ...offer,
        index,
        modifiers: [],
        available: available !== false && !short,
        ...((reason || short) && { reason: reason ?? 'gold' }),
      };
    }),
  };
};

/** The company reaches a town: guards at the gate if it is hunted, else its streets. */
export const enterTown = (state: CampaignState, campaign: Campaign) => {
  state.town = {
    place: state.place,
    entered: [],
    ...(state.graded && { visit: state.index }),
  };
  if (hasLivingTowns(campaign, state.arc)) greet(state, campaign);
  // Spec 020 stage 4: a town the adversary bought turns the company away (the next one reached, if none yet).
  if (state.closedTown === '*') state.closedTown = placeKey(state.place);
  hailRivals(state, campaign);
  const random = createRandom(`${campaign.seed}:guards:${state.index}`);
  const guards = situationOf(CAMPAIGN.guards);
  if (
    guards &&
    state.companyStates.some((d) => d.id === 'hunted') &&
    random.next() < T.guardChance &&
    fits(state, campaign, guards)
  ) {
    startSituation(state, campaign, guards, random, true);
    return;
  }
  // Spec 020 stage 5: a debt from an earlier arc may wait at the gate.
  const collector = situationOf(DEBT_COLLECTOR);
  const due = openDebts(state).find((d) =>
    state.graded
      ? happens(
          `${campaign.seed}:debt:${state.index}:${d.creditor}`,
          state.arc - d.arc + 1,
          G().debt,
        )
      : d.arc + T.debtDue <= state.arc,
  );
  if (
    collector &&
    due &&
    hasMarks(campaign, state.arc) &&
    state.told[collector.id] !== state.arc &&
    createRandom(`${campaign.seed}:marks:${state.index}:due`).next() <
      T.debtCallChance &&
    fits(state, campaign, collector)
  ) {
    announce(state, 'debt-due', [], undefined, undefined, {
      creditor: due.creditor,
    });
    startSituation(state, campaign, collector, random, true);
    return;
  }
  // Spec 026 stage 2: the town may remember an earlier company.
  if (townRemembers(state, campaign)) return;
  // Spec 028: what waits here belongs to the story, or to an older one.
  if (townScene(state, campaign)) return;
  if (state.story) {
    state.pending = townDecision(state, campaign);
    return;
  }
  // Spec 021 stage 5: sometimes the streets have a story of their own.
  const street = streetFor(state, campaign);
  if (street) {
    startSituation(
      state,
      campaign,
      street,
      createRandom(`${campaign.seed}:streets:${state.index}:who`),
      true,
    );
    return;
  }
  // Spec 021 stage 6: incidents break out on arrival in a town walked as one (else in each district).
  const districts = townData(state.place).districts ?? [];
  if (districts.length <= 1 && startIncident(state, campaign)) return;
  state.pending = townDecision(state, campaign);
};

/** Spec 021 stage 5: what the town does to prices, as the company stands now. */
const refreshTownFactor = (state: CampaignState, campaign: Campaign) => {
  if (!state.town || !hasLivingTowns(campaign, state.arc)) return;
  state.town.factor = townPriceFactor(
    campaign,
    state,
    freeMembers(state).map((id) => characterOf(campaign, id)?.race),
  );
};

/** Spec 021 stage 5: the first time the company reaches a town in an arc, kin are greeted and distrust shows. */
const greet = (state: CampaignState, campaign: Campaign) => {
  const place = state.place;
  const stops = state.trail.filter(
    (s) => s.arc === state.arc && samePlace(s.place, place),
  ).length;
  if (stops > 1) return;
  const random = createRandom(`${campaign.seed}:greet:${state.index}`);
  const { kin, distrusted } = greetingsOf(
    place,
    freeMembers(state).map((id) => ({
      id,
      race: characterOf(campaign, id)?.race,
    })),
  );
  if (kin.length) announce(state, 'town-kin', [], random.pick(kin));
  if (distrusted.length)
    announce(state, 'town-distrust', [], random.pick(distrusted));
};

/** Spec 021 stage 5: a street scene on entering a town (`${seed}:streets:${index}`), or none. */
const streetFor = (state: CampaignState, campaign: Campaign) => {
  if (!hasLivingTowns(campaign, state.arc)) return undefined;
  const random = createRandom(`${campaign.seed}:streets:${state.index}`);
  if (random.next() >= streetChance(campaign, state)) return undefined;
  const rules = rulesOf(campaign, state.arc);
  const free = freeMembers(state).length;
  const pool = CAMPAIGN.streets
    .map(situationOf)
    .filter(
      (s): s is Situation =>
        !!s &&
        inRules(s, rules) &&
        state.told[s.id] !== state.arc &&
        fits(state, campaign, s, free),
    );
  return pool.length
    ? weightedPick(random, pool, (s) => (s.weight ?? 1) * townWeight(s.when))
    : undefined;
};

const DEBT_COLLECTOR = 'debt-collector';

const logTown = (state: CampaignState, entry: Omit<Entry, 'index' | 'day'>) => {
  const full: Entry = { ...entry, index: state.index, day: state.day };
  state.log.push(full);
  state.history.push(full);
  state.index += 1;
};

// --- Infiltration (rules ≥ 13) ------------------------------------------------------------------------------

const SNEAK_SCENE = 'town-sneak';

/** Slipping in and arrests carry their own price (heat, prison, a seized item): no ordinary failure cost on top. */
export const isInfiltration = (id: string) =>
  id === SNEAK_SCENE ||
  id.startsWith('town-arrest-') ||
  id.startsWith('town-chase-');

/** How a slip into a refused building went. */
export const applySneak = (
  ctx: Context,
  effect: { sneak: 'in' | 'out' | 'caught'; heat?: number },
) => {
  const town = ctx.state.town;
  if (!town?.sneaking) return;
  town.heat = (town.heat ?? 0) + (effect.heat ?? 0);
  if (effect.sneak === 'in') {
    town.building = town.sneaking;
    if (!town.entered.includes(town.sneaking)) town.entered.push(town.sneaking);
    ctx.applied.push({ kind: 'sneaked', building: town.sneaking });
  } else if (effect.sneak === 'out') {
    ctx.applied.push({ kind: 'turnedBack' });
  } else {
    town.after = 'arrest';
    ctx.applied.push({ kind: 'caught' });
  }
  delete town.sneaking;
};

/** How an arrest ends: free (fled or talked out), in prison (a city), or driven out; the town is left after. */
export const applyArrest = (
  ctx: Context,
  how: 'free' | 'prison' | 'driven',
) => {
  const { state, campaign } = ctx;
  const town = state.town;
  if (!town) return;
  town.after = 'leave';
  if (how === 'free') {
    ctx.applied.push({ kind: 'slipped' });
    return;
  }
  if (how === 'driven') {
    ctx.applied.push({ kind: 'driven' });
    applyEffect(ctx, { standing: -1 });
    return;
  }
  // Prison: days behind bars (fed, if poorly), a fine, and something seized.
  const random = createRandom(`${campaign.seed}:prison:${state.index}`);
  const [d0, d1] = G().prisonDays;
  const days = d0 + random.int(d1 - d0 + 1);
  const [f0, f1] = G().prisonFine;
  const fine = Math.round(state.gold * (f0 + random.next() * (f1 - f0)));
  ctx.applied.push({ kind: 'jailed', days });
  passDays(ctx, days, true);
  if (fine > 0) applyEffect(ctx, { gold: -fine });
  const item = itemToLose(state, random, undefined, false);
  if (item) applyCost(ctx, { kind: 'seizure', heavy: false, item });
  applyEffect(ctx, { standing: -1 });
};

/** The arrest's scene: a city threatens prison, a smaller town only wants the company gone; fight, talk, or both. */
const arrestScene = (state: CampaignState, campaign: Campaign) => {
  const place = state.town?.place ?? state.place;
  const prefix = townOf(place).size === 'city' ? 'town-arrest' : 'town-chase';
  const ruler = rulerHere(campaign, state);
  const harsh =
    ruler?.temper === 'hostile' ||
    ruler?.rule === 'persecuting' ||
    regardWord(townRegard(state, place)) === 'hated';
  const mild = ruler?.temper === 'welcoming' || ruler?.rule === 'loved';
  const w = G().arrestWeights;
  const weights = {
    both: w.both,
    fight: w.fight * (harsh ? G().arrestHarsh : 1),
    talk: w.talk * (mild ? G().arrestMild : 1),
  };
  const random = createRandom(`${campaign.seed}:arrest:${state.index}`);
  const variant = weightedPick(
    random,
    ['both', 'fight', 'talk'] as const,
    (id) => weights[id],
  );
  return situationOf(`${prefix}-${variant}`);
};

/** The town's watch closes in: the arrest scene starts, in town. */
export const startArrest = (state: CampaignState, campaign: Campaign) => {
  const scene = arrestScene(state, campaign);
  if (!scene || !state.town) return false;
  state.town.building = undefined;
  startSituation(
    state,
    campaign,
    scene,
    createRandom(`${campaign.seed}:arrest:${state.index}:start`),
    true,
  );
  return true;
};

/** After slipping in somewhere, each step in town may get the company spotted (`${seed}:spotted:${index}`). */
const spotted = (state: CampaignState, campaign: Campaign) =>
  (state.town?.heat ?? 0) > 0 &&
  happens(
    `${campaign.seed}:spotted:${state.index}`,
    state.town!.heat!,
    G().spotted,
  );

/** The company leaves the town; a member sent on an errand comes back with a story of their own (stage 4). */
export const leaveTown = (state: CampaignState, campaign: Campaign) => {
  state.town = undefined;
  const errand = state.errand;
  if (errand) {
    // The member sent away comes back with a story of their own (stage 4).
    state.errand = undefined;
    const m = state.members[errand];
    if (m.status === 'away') m.status = 'free';
    const random = createRandom(`${campaign.seed}:errand:${state.index}`);
    const rules = rulesOf(campaign, state.arc);
    const pool = ERRANDS.filter(
      (s) => state.told[s.id] !== state.arc && inRules(s, rules),
    );
    if (m.status === 'free' && pool.length) {
      startSituation(state, campaign, random.pick(pool), random, false, errand);
      return;
    }
  }
  // Spec 028: what was learned in town counts before the next road.
  if (state.story && pacedTurn(state, campaign)) return;
  drawSituation(state, campaign);
};

/** Spec 028: a scene of the story (or of an older one) met in the street, on the way in. */
const townScene = (state: CampaignState, campaign: Campaign) => {
  const open = townStories(state, campaign, state.place);
  if (!open.length) return false;
  const random = createRandom(`${campaign.seed}:story:street:${state.index}`);
  startSituation(state, campaign, random.pick(open), random, true);
  return true;
};

// --- Hubs (spec 021 stage 6, rules ≥ 14) -----------------------------------------------------------------

/** A walk to another district: hours pass (a full day of them passes a day), then maybe an incident. */
const walkTo = (
  state: CampaignState,
  campaign: Campaign,
  option: string,
  choice: number,
  district: DistrictId,
) => {
  const town = state.town!;
  const ctx = contextFor(state, campaign, 'walk');
  const hours = (town.hours ?? 0) + HUB().districtHours;
  town.hours = hours % 24;
  if (hours >= 24) {
    ctx.applied.push({ kind: 'days', value: 1 });
    passDays(ctx, 1);
  }
  town.district = district;
  town.building = undefined;
  logTown(state, {
    kind: 'town',
    option,
    service: 'district',
    district,
    chosen: choice,
    place: town.place,
    outcome: 'auto',
    effects: ctx.applied,
  });
  if (startIncident(state, campaign)) return;
  state.pending = townDecision(state, campaign);
};

/** An incident breaking out where the company is (`${seed}:incident:${index}`), by the town's size; or none. */
const incidentFor = (state: CampaignState, campaign: Campaign) => {
  if (!hasHubs(campaign, state.arc) || !state.town || state.story)
    return undefined;
  const place = state.town.place;
  const random = createRandom(`${campaign.seed}:incident:${state.index}`);
  if (random.next() >= HUB().incidentChance[townOf(place).size]) {
    return undefined;
  }
  const rules = rulesOf(campaign, state.arc);
  const free = freeMembers(state).length;
  const district = state.town.district;
  const pool = CAMPAIGN.incidents
    .map(situationOf)
    .filter(
      (s): s is Situation =>
        !!s &&
        inRules(s, rules) &&
        (!s.acts || !state.act || s.acts.includes(state.act)) &&
        state.told[s.id] !== state.arc &&
        (!district || !s.districts || s.districts.includes(district)) &&
        fits(state, campaign, s, free),
    );
  return pool.length
    ? weightedPick(
        random,
        pool,
        (s) =>
          (s.weight ?? 1) *
          townWeight(s.when) *
          (s.acts?.length === 1 && s.acts[0] === 'hunt' ? HUB().huntAgents : 1),
      )
    : undefined;
};

const startIncident = (state: CampaignState, campaign: Campaign) => {
  const incident = incidentFor(state, campaign);
  if (!incident) return false;
  state.town!.building = undefined;
  startSituation(
    state,
    campaign,
    incident,
    createRandom(`${campaign.seed}:incident:${state.index}:who`),
    true,
  );
  return true;
};

/** A building chosen, or the town left (stage 3). */
export const resolveTown = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const view = state.pending?.options[choice];
  const town = state.town;
  if (!view || !town) return false;
  // Rules ≥ 13: whoever slipped in somewhere may be spotted on the next step (even at the gate).
  if (view.service !== 'errand' && spotted(state, campaign)) {
    logTown(state, {
      kind: 'town',
      option: view.id,
      chosen: choice,
      place: town.place,
      outcome: 'auto',
      effects: [{ kind: 'caught' }],
    });
    return startArrest(state, campaign);
  }
  if (view.service === 'sneak' && view.building) {
    logTown(state, {
      kind: 'town',
      option: view.id,
      service: 'sneak',
      building: view.building,
      chosen: choice,
      place: town.place,
      outcome: 'auto',
      effects: [],
    });
    const scene = situationOf(SNEAK_SCENE);
    if (!scene) return false;
    town.sneaking = view.building;
    startSituation(
      state,
      campaign,
      scene,
      createRandom(`${campaign.seed}:sneak:${state.index}`),
      true,
    );
    return true;
  }
  if (view.service === 'district' && view.district) {
    walkTo(state, campaign, view.id, choice, view.district);
    return true;
  }
  if (view.service === 'leave') {
    logTown(state, {
      kind: 'town',
      option: 'leave',
      chosen: choice,
      place: town.place,
      outcome: 'auto',
      effects: [],
    });
    leaveTown(state, campaign);
    return true;
  }
  if (view.service === 'errand' && view.member) {
    state.members[view.member].status = 'away';
    state.errand = view.member;
    logTown(state, {
      kind: 'town',
      option: 'errand',
      service: 'errand',
      member: view.member,
      chosen: choice,
      place: town.place,
      outcome: 'auto',
      effects: [{ kind: 'away', member: view.member }],
    });
    state.pending = townDecision(state, campaign);
    return true;
  }
  const building = view.building!;
  logTown(state, {
    kind: 'town',
    option: building,
    building,
    chosen: choice,
    place: town.place,
    outcome: 'auto',
    effects: [],
  });
  town.building = building;
  const first = !town.entered.includes(building);
  if (first) town.entered.push(building);
  // Sometimes the building has a story of its own (once per visit).
  const story = first && buildingStory(state, campaign, building);
  if (story) {
    startSituation(state, campaign, story.situation, story.random, true);
    return true;
  }
  state.pending = serviceDecision(state, campaign, building);
  return true;
};

/**
 * The story a building tells on entering it, if any (drawn on `${seed}:visit:<index>:<building>`; `state` as it is
 * once the company stepped in). Returns the random stream so the scene goes on with it.
 */
const buildingStory = (
  state: CampaignState,
  campaign: Campaign,
  building: BuildingKind,
) => {
  const random = createRandom(
    `${campaign.seed}:visit:${state.index}:${building}`,
  );
  // Spec 028: someone waits there for a reason.
  const told = townStories(state, campaign, state.place, building);
  if (told.length) return { situation: random.pick(told), random };
  if (state.story) return undefined;
  const own = CAMPAIGN.buildings[building].situations
    .filter(
      (id) =>
        building !== 'arena' || id !== CAMPAIGN.buildings.arena.situations[0],
    )
    .map(situationOf)
    .filter(
      (s): s is Situation =>
        !!s &&
        inRules(s, rulesOf(campaign, state.arc)) &&
        state.told[s.id] !== state.arc &&
        fits(state, campaign, s),
    );
  if (!own.length || random.next() >= T.buildingSituationChance)
    return undefined;
  return { situation: random.pick(own), random };
};

/**
 * Maintainer feedback: the buildings of a town decision where something waits on entering (a "!" on the row). The
 * same draw as entering (the step it takes counted), so the mark never lies.
 */
export const storiesWaiting = (
  state: CampaignState,
  campaign: Campaign,
): Set<string> => {
  const waiting = new Set<string>();
  const town = state.town;
  if (state.pending?.kind !== 'town' || !town) return waiting;
  for (const view of state.pending.options) {
    const building = view.building;
    if (!building || view.service || !view.available) continue;
    if (town.entered.includes(building)) continue;
    const stepped: CampaignState = {
      ...state,
      index: state.index + 1,
      town: { ...town, building, entered: [...town.entered, building] },
    };
    if (buildingStory(stepped, campaign, building)) waiting.add(building);
  }
  return waiting;
};

const takeItem = (state: CampaignState, itemId: string, except?: string) => {
  const holder =
    freeMembers(state).find(
      (id) => id !== except && state.members[id].items.includes(itemId),
    ) ??
    freeMembers(state).find((id) => state.members[id].items.includes(itemId));
  if (!holder) return;
  const m = state.members[holder];
  m.items.splice(m.items.indexOf(itemId), 1);
  forgetUpgrade(m, itemId);
};

/** A service bought (or an item sold): applied at once, then back to the building. */
export const resolveService = (
  state: CampaignState,
  campaign: Campaign,
  choice: number,
) => {
  const pending = state.pending;
  const view = pending?.options[choice];
  const town = state.town;
  if (!view || !view.available || !town || pending?.kind !== 'service') {
    return false;
  }
  const building = pending.building;
  // Rules ≥ 13: whoever slipped in somewhere may be spotted while busy inside.
  if (spotted(state, campaign)) {
    logTown(state, {
      kind: 'service',
      option: view.id,
      building,
      chosen: choice,
      place: town.place,
      outcome: 'auto',
      effects: [{ kind: 'caught' }],
    });
    return startArrest(state, campaign);
  }
  if (view.service === 'back') {
    state.index += 1;
    town.building = undefined;
    state.pending = townDecision(state, campaign);
    return true;
  }
  const ctx = contextFor(state, campaign, 'service');
  const service = view.service as ServiceKind;
  let rumour: string | undefined;
  if (service === 'sell') {
    takeItem(state, view.item!);
    ctx.applied.push({ kind: 'sold', item: view.item!, member: view.member! });
    applyEffect(ctx, { gold: view.price ?? 0 });
  } else {
    applyEffect(ctx, { gold: -(view.price ?? 0) });
  }
  const member = view.member;
  const m = member ? state.members[member] : undefined;
  switch (service) {
    case 'buy':
      m!.items.push(view.item!);
      ctx.applied.push({ kind: 'bought', item: view.item!, member: member! });
      break;
    case 'supplies':
      applyEffect(ctx, { supplies: T.supplyPack });
      break;
    case 'upgrade':
      m!.upgrades = { ...m!.upgrades, [view.item!]: view.level! };
      ctx.applied.push({
        kind: 'upgraded',
        item: view.item!,
        member: member!,
        level: view.level!,
      });
      break;
    case 'forge': {
      const recipe = RECIPES.find((r) => r.to === view.to)!;
      takeItem(state, recipe.from[0]);
      takeItem(state, recipe.from[1]);
      m!.items.push(recipe.to);
      ctx.applied.push({ kind: 'forged', item: recipe.to, member: member! });
      break;
    }
    case 'cure': {
      const cure = view.cure!;
      if (cure.wound) {
        m!.wounds = m!.wounds.filter((w) => w !== cure.wound);
        ctx.applied.push({ kind: 'cure', wound: cure.wound, member: member! });
      } else if (cure.ailment) {
        m!.ailments = m!.ailments.filter((a) => a.id !== cure.ailment);
        ctx.applied.push({
          kind: 'cure',
          ailment: cure.ailment,
          member: member!,
        });
      } else if (cure.dire) {
        m!.dire = m!.dire.filter((d) => d.id !== cure.dire);
        ctx.applied.push({ kind: 'cure', dire: cure.dire, member: member! });
      }
      break;
    }
    case 'inn':
      ctx.applied.push({ kind: 'days', value: 1 });
      passDays(ctx, 1, true);
      applyEffect(ctx, { rest: true });
      break;
    case 'rumour': {
      // Spec 028: in a written story, the talk is of it: it opens a road.
      const said = state.story && storyRumour(state);
      if (said) {
        for (const flag of [`heard:${said.id}`, ...said.sets])
          remember(state, flag);
        rumour = `story:${said.id}`;
        if (view.price === 0) state.informed.push(state.arc);
        break;
      }
      const left = CAMPAIGN.rumours.filter((r) => !state.heard.includes(r));
      // Rules ≥ 26: some talk is of the adversary, a lead on a clue still unknown.
      const lead = adversaryRumour(state, campaign, !left.length);
      if (lead) {
        (state.leads ??= []).push(lead);
        ctx.applied.push({ kind: 'hint', hint: 'lead', clue: lead });
        rumour = `adversary:${lead}`;
        if (view.price === 0) state.informed.push(state.arc);
        break;
      }
      rumour = createRandom(
        `${campaign.seed}:rumour:${state.heard.length}`,
      ).pick(left);
      state.heard.push(rumour);
      state.rumours.push(rumour);
      placeRumour(state, campaign, rumour);
      ctx.applied.push({ kind: 'rumour', rumour });
      if (view.price === 0) state.informed.push(state.arc);
      break;
    }
    case 'study':
    case 'cart':
    case 'bless': {
      const flag: CompanyFlag =
        service === 'study'
          ? 'studied'
          : service === 'cart'
            ? 'cart'
            : 'blessed';
      state.flags.push(flag);
      ctx.applied.push({ kind: 'flag', flag });
      if (service === 'bless') {
        for (const id of freeMembers(state)) {
          const before = state.members[id].ailments.length;
          state.members[id].ailments = state.members[id].ailments.filter(
            (a) => a.id !== 'exhausted',
          );
          if (state.members[id].ailments.length < before) {
            ctx.applied.push({
              kind: 'cure',
              ailment: 'exhausted',
              member: id,
            });
          }
        }
      }
      break;
    }
    default:
      break;
  }
  logTown(state, {
    kind: 'service',
    building,
    service,
    option: view.id,
    chosen: choice,
    place: town.place,
    ...(view.item && { item: view.to ?? view.item }),
    ...(member && { member }),
    ...(view.price !== undefined && { price: view.price }),
    ...(view.cure && { cure: view.cure }),
    ...(rumour && { rumour }),
    outcome: 'auto',
    effects: ctx.applied,
  });
  flush(ctx);
  if (service === 'fight') {
    const fight = situationOf(CAMPAIGN.buildings.arena.situations[0]);
    if (fight) {
      startSituation(
        state,
        campaign,
        fight,
        createRandom(`${campaign.seed}:fight:${state.index}`),
        true,
      );
      return true;
    }
  }
  state.pending = serviceDecision(state, campaign, building);
  return true;
};
