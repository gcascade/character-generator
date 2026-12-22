/**
 * Camp conversations (spec 023 stage 2, research R8–R10): at a vigil or between two arcs, two free members may talk by
 * the fire. Whether they do, who talks and what about come from what happened between them since the last camp: an
 * offence, a rescue, a friend lost, a quarrel, a long silence. Everything is drawn from the seed and replayed; the
 * weights and the chance are hidden, and nothing here is ever rendered as a number.
 */
import type {
  CampaignState,
  CampKind,
  Entry,
  AlignmentPart,
  Situation,
} from '../types/campaign';
import { CAMP_KINDS } from '../types/campaign';
import { happens } from './campaignGrades';
import { CAMPAIGN } from './data';
import { createRandom, type Random } from './random';

const T = () => CAMPAIGN.tuning.camp!;

export type CampEvent = 'offence' | 'rescue' | 'grief' | 'quarrel' | 'silence';

/** What the pair's members are, as far as a talk by the fire cares: class and alignment parts. */
export type CampPerson = { cls?: string; parts: readonly AlignmentPart[] };

type Pair = [string, string];

const OPPOSED: Record<AlignmentPart, AlignmentPart> = {
  lawful: 'chaotic',
  chaotic: 'lawful',
  good: 'evil',
  evil: 'good',
};

const both = (entry: Entry, a: string, b: string) =>
  (entry.actor === a && entry.other === b) ||
  (entry.actor === b && entry.other === a);

/**
 * What happened between `a` and `b` in `entries` (those since the last camp): one offended by the other's choice,
 * one rescued by the other, a friend of either lost, a bond broken between them, or nothing shared at all (silence).
 */
export const campEvents = (
  entries: readonly Entry[],
  a: string,
  b: string,
  bond: (x: string, y: string) => number,
): CampEvent[] => {
  const events: CampEvent[] = [];
  let shared = false;
  for (const entry of entries) {
    if (both(entry, a, b)) shared = true;
    for (const effect of entry.effects) {
      if (effect.kind === 'offended') {
        const by = entry.actor;
        if (
          (effect.member === a && by === b) ||
          (effect.member === b && by === a)
        )
          events.push('offence');
      } else if (effect.kind === 'rescued') {
        const by = entry.actor;
        if (
          (effect.member === a && by === b) ||
          (effect.member === b && by === a)
        )
          events.push('rescue');
      } else if (effect.kind === 'death') {
        const lost = effect.member;
        if (
          lost !== a &&
          lost !== b &&
          (bond(a, lost) > 0 || bond(b, lost) > 0)
        )
          events.push('grief');
      } else if (
        effect.kind === 'bond' &&
        effect.value < 0 &&
        ((effect.member === a && effect.other === b) ||
          (effect.member === b && effect.other === a))
      ) {
        events.push('quarrel');
      }
    }
  }
  if (!shared && entries.some((e) => e.kind === 'situation'))
    events.push('silence');
  return events;
};

/** How much the pair has to say to each other: the sum of their events' weights. */
export const campWeight = (events: readonly CampEvent[]) =>
  events.reduce((sum, event) => sum + T().events[event], 0);

/** Whether an event worth a talk happened (a silence alone is not one). */
/**
 * Spec 025 (rules 32): whether a camp talk suits the pair. Classes and alignments: one of the two matches; a close
 * bond is above zero, a strained one below; an event must be among those counted between them. No `pair`: anyone.
 */
export const pairFits = (
  pair: Situation['pair'],
  actor: CampPerson,
  other: CampPerson,
  bond: number,
  events: readonly CampEvent[],
) => {
  if (!pair) return true;
  const people = [actor, other];
  const classes: readonly string[] | undefined = pair.classes;
  if (classes && !people.some((p) => !!p.cls && classes.includes(p.cls)))
    return false;
  if (
    pair.alignments &&
    !people.some((p) => p.parts.some((part) => pair.alignments!.includes(part)))
  )
    return false;
  if (pair.bond === 'close' && bond <= 0) return false;
  if (pair.bond === 'strained' && bond >= 0) return false;
  if (pair.event && !events.includes(pair.event)) return false;
  return true;
};

export const notable = (events: readonly CampEvent[]) =>
  events.some((e) => e !== 'silence');

/**
 * The pair who talk: the one with the most to say; with nothing between anyone, the member least heard from and
 * someone drawn. The first of the pair speaks for the company (the player's replies).
 */
export const campPair = (
  free: readonly string[],
  entries: readonly Entry[],
  bond: (x: string, y: string) => number,
  lastFeatured: (id: string) => number,
  random: Random,
): { pair: Pair; events: CampEvent[] } | undefined => {
  if (free.length < 2) return undefined;
  const byHeard = [...free].sort((x, y) => lastFeatured(x) - lastFeatured(y));
  let best: { pair: Pair; events: CampEvent[]; weight: number } | undefined;
  for (let i = 0; i < byHeard.length; i++) {
    for (let j = i + 1; j < byHeard.length; j++) {
      const pair: Pair = [byHeard[i], byHeard[j]];
      const events = campEvents(entries, pair[0], pair[1], bond);
      const weight = campWeight(events);
      if (!best || weight > best.weight) best = { pair, events, weight };
    }
  }
  if (best && notable(best.events)) return best;
  const actor = byHeard[0];
  const other = random.pick(byHeard.slice(1));
  return {
    pair: [actor, other],
    events: campEvents(entries, actor, other, bond),
  };
};

/**
 * How much the hunt asks for a council (rules 24): a base, more for each scene without progress and for each of
 * the weakness and the way in still unknown. Zero before rules 24, so older draws are unchanged.
 */
export const councilWeight = (stale: number, missing: number) => {
  const c = T().council;
  return c ? c.base + c.stale * stale + c.missing * missing : 0;
};

/** Whether the pair talk tonight: more likely the more happened between them, never certain. */
export const campDrawn = (
  key: string,
  events: readonly CampEvent[],
  council = 0,
) =>
  happens(
    key,
    1 + campWeight(events) + (T().council?.draw ?? 0) * council,
    T().chance,
  );

/**
 * What the talk is about: a grievance (disagreement), something to tell (confidence), a bond to mend
 * (reconciliation) or pride (rivalry). Drawn by weights from the events, the bond, class and alignment.
 */
export const campKind = (
  events: readonly CampEvent[],
  bond: number,
  a: CampPerson,
  b: CampPerson,
  hiddenSecret: boolean,
  random: Random,
  council = 0,
): CampKind => {
  const count = (event: CampEvent) => events.filter((e) => e === event).length;
  const k = T().kinds;
  const opposed = a.parts.filter((p) => b.parts.includes(OPPOSED[p])).length;
  const shared = a.parts.filter((p) => b.parts.includes(p)).length;
  const weights: Record<CampKind, number> = {
    disagreement:
      k.base +
      k.event * (count('offence') + count('quarrel')) +
      k.opposed * opposed,
    confidence:
      k.base +
      k.event * (count('rescue') + count('grief')) +
      (bond > 0 ? k.bond * bond : 0) +
      (hiddenSecret ? k.secret : 0),
    reconciliation:
      (bond < 0 ? k.base + k.bond * -bond : 0) + k.event * count('quarrel'),
    rivalry:
      k.base +
      (a.cls && a.cls === b.cls ? k.sameClass : 0) +
      k.shared * shared +
      k.event * count('silence'),
    council,
    farewell: 0,
  };
  const total = CAMP_KINDS.reduce((sum, kind) => sum + weights[kind], 0);
  let roll = random.next() * total;
  for (const kind of CAMP_KINDS) {
    roll -= weights[kind];
    if (roll < 0) return kind;
  }
  return 'confidence';
};

/** The camp conversation's scenes of one kind, drawn on their own stream. */
export const campRandom = (seed: string, arc: number, at: string) =>
  createRandom(`${seed}:camp:${arc}:${at}:talk`);

/** The opening mood of a talk between two members: their bond, leaning a little either way. */
export const campMood = (bond: number, random: Random) => {
  const drift = random.pick([-1, 0, 0, 1]);
  return Math.max(-2, Math.min(2, Math.sign(bond) + drift));
};

/** Where the history stands for the camp: entries since the last camp or vigil. */
export const sinceCamp = (state: CampaignState) => {
  const from = state.campAt ?? 0;
  return state.history.filter((e) => e.index >= from);
};
