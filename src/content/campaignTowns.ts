import type {
  AppliedEffect,
  BuildingKind,
  Campaign,
  CampaignState,
  Faction,
  FactionKind,
  Place,
  RegardWord,
  Rule,
  Ruler,
  RulerKind,
  SituationWhen,
  Temper,
  TownMood,
} from '../types/campaign';
import {
  CharacterRaces,
  Genders,
  type CharacterRace,
  type Gender,
} from '../types/character';
import { placeKey } from './campaignAdversary';
import { hasLivingTowns } from './campaignPlot';

export { hasLivingTowns };
import type { Locale } from '../i18n';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { G as TG, happens } from './campaignGrades';
import { createRandom, type Random } from './random';
import { firstNamesFor } from './template';

/*
 * Living towns (spec 021 stage 5, research R6): each town has its people, districts and factions; who rules it is
 * drawn per campaign (and again after a fall); peoples, factions and rulers remember the company (regard −2..+2).
 * Everything here is replayed from the seed and the choices, never stored.
 */

const TT = () => CAMPAIGN.tuning.towns;

/** A council's or a merchant body's name: an index into the locale's list (three each). */
export const COUNCIL_NAMES = 3;

const TEMPERS: readonly Temper[] = ['welcoming', 'wary', 'hostile'];
const RULES: readonly Rule[] = ['loved', 'feared', 'persecuting'];
const RACES = Object.values(CharacterRaces);
const GENDERS: readonly Gender[] = Object.values(Genders);

export const townData = (place: Place) =>
  CAMPAIGN.towns[place.name] ?? CAMPAIGN.towns[0];

const FACTIONS = new Map(CAMPAIGN.factions.map((f) => [f.id, f]));
export const factionById = (id: string): Faction | undefined =>
  FACTIONS.get(id);

/** The place the company stands in (the town it visits, else where it is). */
export const placeHere = (state: CampaignState) =>
  state.town?.place ?? state.place;

const isTown = (place: Place) => place.kind === 'town';

// --- Regard keys ---------------------------------------------------------------------

export const peopleKey = (race: CharacterRace) => `people:${race}`;
export const factionKey = (id: string) => `faction:${id}`;
/** A ruler is remembered per town and per reign: `ruler:town:<name>:<falls>`. */
export const rulerKey = (place: Place, falls: number) =>
  `ruler:${placeKey(place)}:${falls}`;

/** The town and reign a ruler key names. */
export const parseRulerKey = (
  key: string,
): { place: Place; falls: number } | undefined => {
  const match = /^ruler:town:(\d+):(\d+)$/.exec(key);
  return match
    ? {
        place: { kind: 'town', name: Number(match[1]) },
        falls: Number(match[2]),
      }
    : undefined;
};

export const regardValue = (state: CampaignState, key: string) =>
  state.marks.regard?.[key] ?? 0;

export const regardWord = (value: number): RegardWord =>
  value <= -2
    ? 'hated'
    : value < 0
      ? 'shunned'
      : value >= 2
        ? 'honoured'
        : value > 0
          ? 'liked'
          : 'neutral';

/** The town's own people, if one people holds it. */
export const peopleOf = (place: Place): CharacterRace | undefined => {
  const people = townData(place).people;
  return people && people !== 'mixed' ? people : undefined;
};

/** How the townsfolk see the company: its people's regard, or the town's own standing where many peoples live. */
export const townRegard = (state: CampaignState, place: Place) => {
  const people = peopleOf(place);
  return people
    ? regardValue(state, peopleKey(people))
    : (state.marks.standing[placeKey(place)] ?? 0);
};

// --- Rulers ----------------------------------------------------------------------------

const weighted = <K extends string>(
  random: Random,
  weights: [K, number][],
): K => {
  const total = weights.reduce((s, [, w]) => s + w, 0);
  let roll = random.next() * total;
  for (const [key, weight] of weights) {
    roll -= weight;
    if (roll < 0) return key;
  }
  return weights[weights.length - 1][0];
};

export const fallsOf = (state: CampaignState, place: Place) =>
  state.marks.falls?.[placeKey(place)] ?? 0;

const rulers = new Map<string, Ruler | undefined>();

/**
 * Who rules a town in a campaign, for the reign after `falls` fallen rulers (`${seed}:ruler:<name>[:<falls>]`). A
 * ruler who follows a fall never persecutes: the town has just thrown one out.
 */
export const rulerOf = (
  campaign: Campaign,
  place: Place,
  falls = 0,
): Ruler | undefined => {
  if (!isTown(place)) return undefined;
  const id = `${campaign.seed}:ruler:${place.name}${falls ? `:${falls}` : ''}`;
  if (rulers.has(id)) return rulers.get(id);
  const town = townData(place);
  const random = createRandom(id);
  const weights = { ...TT().rulers[town.size], ...town.rulers };
  const kind = weighted(
    random,
    Object.entries(weights).filter(([, w]) => (w ?? 0) > 0) as [
      RulerKind | 'none',
      number,
    ][],
  );
  let ruler: Ruler | undefined;
  if (kind !== 'none') {
    const shift = TT().shift[kind] ?? {};
    const temper = weighted(
      random,
      TEMPERS.map((t) => [t, TT().tempers[t] * (shift[t] ?? 1)]),
    );
    let rule = weighted(
      random,
      RULES.map((r) => [r, TT().rules[r] * (shift[r] ?? 1)]),
    );
    if (falls && rule === 'persecuting') rule = 'loved';
    if (kind === 'council' || kind === 'merchants') {
      ruler = { kind, temper, rule, body: random.int(COUNCIL_NAMES), falls };
    } else {
      const own = peopleOf(place);
      const people =
        own && random.next() < TT().ownPeople ? own : random.pick(RACES);
      const gender = random.pick(GENDERS);
      const name = random.pick(firstNamesFor(people, gender));
      ruler = { kind, temper, rule, name, gender, people, falls };
    }
  }
  if (rulers.size > 2000) rulers.clear();
  rulers.set(id, ruler);
  return ruler;
};

/** Who rules the town the company stands in, now. */
export const rulerHere = (campaign: Campaign, state: CampaignState) => {
  const place = placeHere(state);
  return isTown(place)
    ? rulerOf(campaign, place, fallsOf(state, place))
    : undefined;
};

/** The key the current ruler is remembered by, if someone rules here. */
export const rulerKeyHere = (campaign: Campaign, state: CampaignState) => {
  const place = placeHere(state);
  const falls = fallsOf(state, place);
  return rulerOf(campaign, place, falls) ? rulerKey(place, falls) : undefined;
};

// --- Factions --------------------------------------------------------------------------

export const factionsOf = (place: Place): Faction[] =>
  (townData(place).factions ?? [])
    .map(factionById)
    .filter((f): f is Faction => !!f);

/** A faction of a kind in a town, drawn for a scene. */
export const factionIn = (
  place: Place,
  kind: FactionKind,
  random: Random,
): string | undefined => {
  const fitting = factionsOf(place).filter((f) => f.kind === kind);
  return fitting.length ? random.pick(fitting).id : undefined;
};

// --- Scenes ------------------------------------------------------------------------------

/** Whether a town scene's conditions hold where the company stands (members aside). */
export const townFits = (
  campaign: Campaign,
  state: CampaignState,
  when: SituationWhen,
) => {
  if (!when.ruler && !when.rule && !when.regard && !when.townFaction) {
    return true;
  }
  const place = placeHere(state);
  if (!isTown(place)) return false;
  const ruler = rulerHere(campaign, state);
  if (when.ruler === 'none' && ruler) return false;
  if (when.ruler && when.ruler !== 'none') {
    if (!ruler || (when.ruler !== 'any' && ruler.temper !== when.ruler)) {
      return false;
    }
  }
  if (when.rule && ruler?.rule !== when.rule) return false;
  if (when.regard) {
    const word = regardWord(townRegard(state, place));
    const low = word === 'hated' || word === 'shunned';
    const high = word === 'honoured' || word === 'liked';
    if (
      (when.regard === 'shunned' && !low) ||
      (when.regard === 'hated' && word !== 'hated') ||
      (when.regard === 'liked' && !high) ||
      (when.regard === 'honoured' && word !== 'honoured')
    ) {
      return false;
    }
  }
  if (
    when.townFaction &&
    !factionsOf(place).some((f) => f.kind === when.townFaction)
  ) {
    return false;
  }
  return true;
};

/** Whether a member fits a town scene about kin or distrust (their people against the town's). */
export const townMemberFits = (
  state: CampaignState,
  when: SituationWhen,
  race: CharacterRace | undefined,
) => {
  if (!when.kin && !when.distrusted) return true;
  const place = placeHere(state);
  if (!isTown(place) || !race) return false;
  if (when.kin && peopleOf(place) !== race) return false;
  if (when.distrusted && !townData(place).distrusts?.includes(race)) {
    return false;
  }
  return true;
};

/** Town scenes that answer the town's state come first. */
export const townWeight = (when: SituationWhen | undefined) =>
  when &&
  (when.ruler ||
    when.rule ||
    when.regard ||
    when.kin ||
    when.distrusted ||
    when.townFaction)
    ? CAMPAIGN.tuning.markWeight
    : 1;

/** The chance of a street scene on entering a town: higher where the ruler persecutes. */
export const streetChance = (campaign: Campaign, state: CampaignState) => {
  const ruler = rulerHere(campaign, state);
  return Math.min(
    0.9,
    TT().streetChance * (ruler?.rule === 'persecuting' ? TT().ruleWeight : 1),
  );
};

// --- Effects -----------------------------------------------------------------------------

const clamp = (value: number) => Math.max(-2, Math.min(2, value));

const moveRegard = (
  state: CampaignState,
  key: string,
  by: number,
): AppliedEffect[] => {
  const before = regardValue(state, key);
  const value = clamp(before + by);
  if (value === before) return [];
  (state.marks.regard ??= {})[key] = value;
  return [{ kind: 'regard', key, value, by: value - before }];
};

/**
 * How a people, a faction or the ruler sees the company changes. `people: 'town'` is the town's own people (its
 * standing where many peoples live, told as a standing change); a faction kind is the scene's faction, else the
 * town's first of that kind.
 */
export const applyRegard = (
  campaign: Campaign,
  state: CampaignState,
  regard: {
    people?: CharacterRace | 'town';
    faction?: string;
    ruler?: true;
    by: number;
  },
  sceneFaction?: string,
): AppliedEffect[] => {
  if (!hasLivingTowns(campaign, state.arc) || !regard.by) return [];
  const place = placeHere(state);
  const applied: AppliedEffect[] = [];
  if (regard.people) {
    if (regard.people !== 'town') {
      applied.push(...moveRegard(state, peopleKey(regard.people), regard.by));
    } else if (isTown(place)) {
      const people = peopleOf(place);
      if (people) {
        applied.push(...moveRegard(state, peopleKey(people), regard.by));
      } else {
        const town = placeKey(place);
        const before = state.marks.standing[town] ?? 0;
        const value = clamp(before + regard.by);
        if (value !== before) {
          state.marks.standing[town] = value;
          applied.push({ kind: 'standing', town, value, by: value - before });
        }
      }
    }
  }
  if (regard.faction) {
    const id = factionById(regard.faction)
      ? regard.faction
      : sceneFaction && factionById(sceneFaction)?.kind === regard.faction
        ? sceneFaction
        : isTown(place)
          ? factionsOf(place).find((f) => f.kind === regard.faction)?.id
          : undefined;
    if (id) applied.push(...moveRegard(state, factionKey(id), regard.by));
  }
  if (regard.ruler) {
    const key = rulerKeyHere(campaign, state);
    if (key) applied.push(...moveRegard(state, key, regard.by));
  }
  return applied;
};

/** A standing change in a town of one people moves that people's regard too (rules ≥ 11). */
export const echoStanding = (
  campaign: Campaign,
  state: CampaignState,
  by: number,
): AppliedEffect[] => {
  const place = placeHere(state);
  const people = isTown(place) ? peopleOf(place) : undefined;
  return people && hasLivingTowns(campaign, state.arc)
    ? moveRegard(state, peopleKey(people), by)
    : [];
};

/** The town's ruler falls: the next one is drawn for a new reign. */
export const fallRuler = (
  campaign: Campaign,
  state: CampaignState,
): AppliedEffect[] => {
  if (!hasLivingTowns(campaign, state.arc)) return [];
  const place = placeHere(state);
  if (!rulerHere(campaign, state)) return [];
  const town = placeKey(place);
  (state.marks.falls ??= {})[town] = fallsOf(state, place) + 1;
  return [{ kind: 'rulerFell', town }];
};

// --- Doors and prices --------------------------------------------------------------------

export type TownRefusal = 'shunned' | 'faction';

/**
 * Why a building turns the company away: the townsfolk hate it (some buildings, drawn per campaign and town), or
 * the faction holding it does.
 */
export const refusalOf = (
  campaign: Campaign,
  state: CampaignState,
  place: Place,
  building: BuildingKind,
): TownRefusal | undefined => {
  if (!hasLivingTowns(campaign, state.arc) || !isTown(place)) return undefined;
  const people = peopleOf(place);
  if (
    people &&
    regardValue(state, peopleKey(people)) <= -2 &&
    createRandom(`${campaign.seed}:shun:${place.name}:${building}`).next() <
      TT().shunChance
  ) {
    return 'shunned';
  }
  const holder = factionsOf(place).find((f) => f.building === building);
  if (holder && regardValue(state, factionKey(holder.id)) <= -2) {
    return 'faction';
  }
  return undefined;
};

/**
 * Graded rules (rules ≥ 12): each building may turn the company away on each visit, likelier as the town's standing,
 * its people's regard or its holder's regard sink below zero, never for certain and never at a set count. Draws
 * `${seed}:door:<visit>:<building>:<source>`.
 */
export const gradedRefusal = (
  campaign: Campaign,
  state: CampaignState,
  place: Place,
  building: BuildingKind,
): 'barred' | TownRefusal | undefined => {
  if (!isTown(place)) return undefined;
  const key = `${campaign.seed}:door:${state.town?.visit ?? state.index}:${building}`;
  const curve = TG().door;
  const standing = state.marks.standing[placeKey(place)] ?? 0;
  if (happens(`${key}:standing`, -standing, curve)) return 'barred';
  if (!hasLivingTowns(campaign, state.arc)) return undefined;
  const people = peopleOf(place);
  if (
    people &&
    happens(`${key}:people`, -regardValue(state, peopleKey(people)), curve)
  ) {
    return 'shunned';
  }
  const holder = factionsOf(place).find((f) => f.building === building);
  if (
    holder &&
    happens(`${key}:faction`, -regardValue(state, factionKey(holder.id)), curve)
  ) {
    return 'faction';
  }
  return undefined;
};

/**
 * Prices in a living town: the people's regard, kin in the company (cheaper), a distrusted member (dearer) and a
 * ruler hostile to strangers (dearer).
 */
export const townPriceFactor = (
  campaign: Campaign,
  state: CampaignState,
  races: (CharacterRace | undefined)[],
) => {
  const place = placeHere(state);
  if (!hasLivingTowns(campaign, state.arc) || !isTown(place)) return 1;
  let factor = 1;
  const people = peopleOf(place);
  if (people) {
    factor *= 1 - TT().peopleFactor * regardValue(state, peopleKey(people));
    if (races.includes(people)) factor *= 1 - TT().kinDiscount;
  }
  const distrusts = townData(place).distrusts ?? [];
  if (races.some((r) => r && distrusts.includes(r))) {
    factor *= 1 + TT().kinDiscount;
  }
  if (rulerHere(campaign, state)?.temper === 'hostile') {
    factor *= TT().hostileFactor;
  }
  return factor;
};

/** The streets' mood, in words (the page header). */
export const moodOf = (
  campaign: Campaign,
  state: CampaignState,
  place: Place,
): TownMood => {
  const ruler = rulerOf(campaign, place, fallsOf(state, place));
  const regard = townRegard(state, place);
  if (ruler?.rule === 'persecuting') return 'fearful';
  if (ruler?.rule === 'feared') return 'hushed';
  if (regard <= -1) return 'hostile';
  if (ruler?.rule === 'loved' || regard >= 1) return 'warm';
  return 'busy';
};

/** Members of the company the town greets as kin, and those it distrusts. */
export const greetingsOf = (
  place: Place,
  members: { id: string; race: CharacterRace | undefined }[],
) => {
  const people = peopleOf(place);
  const distrusts = townData(place).distrusts ?? [];
  return {
    kin: members.filter((m) => people && m.race === people).map((m) => m.id),
    distrusted: members
      .filter((m) => m.race && distrusts.includes(m.race))
      .map((m) => m.id),
  };
};

/** Every regard the company has earned, for the sheet (keys and values, neutral ones left out). */
export const regardsOf = (state: CampaignState) =>
  Object.entries(state.marks.regard ?? {}).filter(([, value]) => value !== 0);

// --- Words -----------------------------------------------------------------------------------

const FORM: Record<Gender, number> = { Male: 0, Female: 1, 'Non-binary': 2 };

const pickForm = (text: string, gender: Gender) =>
  text.replace(/\{\{([^}]*)\}\}/g, (_, forms: string) => {
    const parts = forms.split('|');
    return parts[FORM[gender]] ?? parts[0];
  });

/** A ruler by name: "Maera, elder of the village", or a council's name with its article. */
export const rulerName = (ruler: Ruler, locale: Locale) => {
  const texts = CAMPAIGN_TEXTS[locale].living;
  if (ruler.kind === 'council' || ruler.kind === 'merchants') {
    const names = texts.councils[ruler.kind];
    return names[(ruler.body ?? 0) % names.length];
  }
  const role = pickForm(
    texts.rulers[ruler.kind] ?? '',
    ruler.gender ?? 'Non-binary',
  );
  return `${ruler.name}, ${role}`;
};

/** The ruler a key names, by name. */
export const rulerNameOf = (
  campaign: Campaign,
  key: string,
  locale: Locale,
) => {
  const parsed = parseRulerKey(key);
  const ruler = parsed && rulerOf(campaign, parsed.place, parsed.falls);
  return ruler ? rulerName(ruler, locale) : undefined;
};

/** A faction's name, with its article ("the Lantern Guild", "la Guilde des Lanternes"). */
export const factionName = (id: string, locale: Locale) =>
  CAMPAIGN_TEXTS[locale].living.factions[id] ?? id;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Who a regard key names, capitalised for a chip or a line's start. */
export const regardWho = (campaign: Campaign, key: string, locale: Locale) => {
  if (key.startsWith('people:')) {
    return CAMPAIGN_TEXTS[locale].living.peoples[key.slice(7)] ?? key;
  }
  if (key.startsWith('faction:'))
    return capital(factionName(key.slice(8), locale));
  return capital(rulerNameOf(campaign, key, locale) ?? key);
};
