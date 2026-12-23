/**
 * What was prepared is seen at the confrontation (spec 027 stage 2, rules ≥ 38): the hidden way in, the insider a
 * clue spoke of, friends and favours, lieutenants beaten, spared or fled, and what the company left behind (a debt
 * never paid, a grudge, a sworn enemy, a town's feelings). Everything is drawn, few are told, each names what it was,
 * and none gives away what the company does not know. Replayed, never stored. Part of `campaign.ts`; no module-level
 * value may call into the cycle.
 */
import type {
  AppliedEffect,
  Campaign,
  CampaignState,
  CastMember,
  Entry,
  Prepared,
  PreparedId,
} from '../types/campaign';
import { lieutenantsOf } from './campaignAdversary';
import { foundOfKind } from './campaignClues';
import { openFavours, standingValue } from './campaignMarks';
import { hasPrepared } from './campaignPlot';
import {
  castFateOf,
  castGone,
  isHiddenRival,
  rivalryOf,
  roleOf,
  settleCast,
} from './campaignRivals';
import { relicsAtHand } from './campaignRelics';
import { holds, lost, remember, storyOf, worldId } from './campaignStory';
import { createRandom } from './random';
import type { Random } from './random';
import { castMember, castOf, freeMembers, situationById, T } from './campaign';
import { announce } from './campaignOutcome';

const P = () => T.duel.prepared!;

/** One thing that may be told: how likely it is next to the others, and what its announcement carries. */
type Candidate = {
  id: PreparedId;
  weight: number;
  extra?: Partial<Entry>;
  cast?: string;
  /** Spec 028: which of the story's own. */
  story?: string;
  /** Who carries the relic that matters here. */
  member?: string;
  grudge?: Prepared['grudge'];
};

const weighted = (random: Random, list: Candidate[]) => {
  let at = random.next() * list.reduce((sum, c) => sum + c.weight, 0);
  for (const c of list) {
    at -= c.weight;
    if (at < 0) return c;
  }
  return list.at(-1);
};

/** The node an own confrontation opens on: by the hidden way when the company knows it, else its ordinary start. */
export const openingNode = (
  campaign: Campaign,
  state: CampaignState,
  situationId: string,
): string | undefined => {
  if (!hasPrepared(campaign, state.arc)) return undefined;
  const nodes = situationById(situationId)?.nodes;
  return nodes?.way && foundOfKind(campaign, state, 'wayIn')
    ? 'way'
    : undefined;
};

/** Before the fight: a lieutenant whose place is empty, who came back for the company, or who stands guard. */
const lieutenantsAt = (campaign: Campaign, state: CampaignState) =>
  lieutenantsOf(campaign, state.arc, state).flatMap(
    ({ id, fate }): Candidate[] => {
      const told =
        fate === 'beaten'
          ? 'beaten'
          : fate === 'escaped'
            ? 'escaped'
            : fate === 'met'
              ? 'present'
              : undefined;
      return told
        ? [{ id: told, weight: P().weights[told], extra: { lieutenant: id } }]
        : [];
    },
  );

export const tellLieutenants = (state: CampaignState, campaign: Campaign) => {
  if (!hasPrepared(campaign, state.arc)) return;
  const random = createRandom(`${campaign.seed}:prepared:${state.arc}`);
  const open = lieutenantsAt(campaign, state);
  if (!open.length || random.next() >= P().opening) return;
  const told = weighted(random, open)!;
  announce(state, 'prepared', [], undefined, undefined, {
    ...told.extra,
    prepared: { id: told.id },
  });
};

/** Someone the company met who can come: alive, free, not held, and not already part of this fight. */
const available = (state: CampaignState, id: string) =>
  state.lastSeen[id] !== undefined &&
  !castGone(state, id) &&
  id !== state.hostage &&
  !state.duel?.involved?.includes(id);

/** A traitor or a rival the company has not seen through: they stay away, which tells nothing. */
const masked = (state: CampaignState, c: CastMember) =>
  isHiddenRival(state, c) ||
  (c.role === 'traitor' &&
    castFateOf(state, c.id) !== 'turned' &&
    !state.revealed.includes(`cast:${c.id}`));

/** Why someone wronged comes, in words the company knows (a grudge kept secret reads as mere hostility). */
const grudgeOf = (state: CampaignState, id: string): Prepared['grudge'] => {
  const why = rivalryOf(state, id)?.why;
  return !why || why === 'hidden' ? 'hostile' : why;
};

/** Spec 027 stage 3: something in a bag that the adversary knows, and the company knows a little too. */
const relicsThere = (
  campaign: Campaign,
  state: CampaignState,
  told: ReadonlySet<PreparedId>,
): Candidate[] =>
  state.relics
    ? relicsAtHand(campaign, state).flatMap(({ id, member, feared }) => {
        const kind = feared ? 'relicFears' : 'relicWants';
        const weight = P().weights[kind];
        return told.has(kind) || weight <= 0
          ? []
          : [{ id: kind, weight, extra: { relic: id }, member } as Candidate];
      })
    : [];

/** What may step into the fight now, for the company or against it. */
const steppingIn = (campaign: Campaign, state: CampaignState): Candidate[] => {
  const w = P().weights;
  const told = new Set(state.duel?.prepared);
  const list: Candidate[] = [];
  const add = (c: Candidate) => {
    if (!told.has(c.id) && c.weight > 0) list.push(c);
  };
  // Spec 028: a written story knows who comes, and why.
  const story = storyOf(campaign, state.arc);
  for (const s of story?.stepIns ?? []) {
    const cast = s.person && worldId(s.person);
    if (
      state.duel?.involved?.includes(`story:${s.id}`) ||
      (cast && state.duel?.involved?.includes(cast)) ||
      (s.person && lost(state, s.person)) ||
      !holds(state, s.when)
    )
      continue;
    list.push({
      id: 'story',
      weight: s.weight ?? 1,
      story: s.id,
      ...(cast && { cast }),
    });
  }
  if (story) return [...list, ...relicsThere(campaign, state, told)];
  // The insider belongs to the adversary's own house.
  if (
    situationById(state.situation?.id ?? '')?.villain &&
    foundOfKind(campaign, state, 'insideAlly')
  )
    add({ id: 'inside', weight: w.inside });
  for (const { id, fate } of lieutenantsOf(campaign, state.arc, state))
    if (fate === 'spared')
      add({ id: 'spared', weight: w.spared, extra: { lieutenant: id } });
  const owed = openFavours(state, 'owed').filter(({ who }) => {
    if (!who.startsWith('cast:')) return who.startsWith('creditor:');
    const cast = castMember(campaign, who.slice(5));
    return (
      !!cast &&
      available(state, cast.id) &&
      !masked(state, cast) &&
      (state.attitudes[cast.id] ?? 0) >= 0
    );
  });
  for (const { who } of owed)
    add({
      id: 'favour',
      weight: w.favour,
      extra: { creditor: who },
      ...(who.startsWith('cast:') && { cast: who.slice(5) }),
    });
  for (const c of castOf(campaign, state.arc)) {
    if (!available(state, c.id) || masked(state, c)) continue;
    const attitude = state.attitudes[c.id] ?? 0;
    const role = roleOf(state, c);
    if (attitude > 0 && role !== 'rival' && role !== 'traitor')
      add({ id: 'friend', weight: w.friend * attitude ** 2, cast: c.id });
    if (attitude < 0)
      add({
        id: 'grudge',
        weight: w.grudge * attitude ** 2,
        cast: c.id,
        grudge: grudgeOf(state, c.id),
      });
  }
  for (const d of state.marks.debts)
    if (d.state === 'broken' && !d.creditor.startsWith('villain:')) {
      const cast = d.creditor.startsWith('cast:')
        ? d.creditor.slice(5)
        : undefined;
      const who = cast ? castMember(campaign, cast) : undefined;
      if (cast && (!who || !available(state, cast) || masked(state, who)))
        continue;
      add({
        id: 'debt',
        weight: w.debt,
        extra: { creditor: d.creditor },
        ...(cast && { cast }),
      });
    }
  const sworn = state.sworn?.by;
  if (sworn) {
    const cast = sworn.startsWith('cast:') ? sworn.slice(5) : undefined;
    const who = cast ? castMember(campaign, cast) : undefined;
    if (!cast || (who && available(state, cast) && !masked(state, who)))
      add({
        id: 'sworn',
        weight: w.sworn,
        extra: { swornBy: sworn },
        ...(cast && { cast }),
      });
  }
  list.push(...relicsThere(campaign, state, told));
  const place = state.lairTown?.place;
  if (place) {
    const standing = standingValue(state, place);
    if (standing > 0)
      add({
        id: 'townHelp',
        weight: w.townHelp * standing,
        extra: { place },
      });
    if (standing < 0)
      add({
        id: 'townHarm',
        weight: w.townHarm * -standing,
        extra: { place },
      });
  }
  return list;
};

const HELPS: ReadonlySet<PreparedId> = new Set([
  'inside',
  'spared',
  'friend',
  'favour',
  'townHelp',
  'relicFears',
]);

/**
 * Between two exchanges, someone or something the company prepared (or left undone) may step in. It never ends the
 * fight by itself, and whoever comes to help risks something. Returns whether anything happened: the adversary then
 * has no time to act.
 */
export const stepIn = (state: CampaignState, campaign: Campaign): boolean => {
  const duel = state.duel;
  if (!duel || !hasPrepared(campaign, state.arc)) return false;
  const random = createRandom(
    `${campaign.seed}:prepared:${state.arc}:${duel.exchanges}`,
  );
  const before = duel.prepared?.length ?? 0;
  if (random.next() >= P().chance * P().fade ** before) return false;
  const open = steppingIn(campaign, state);
  if (!open.length) return false;
  const told = weighted(random, open)!;
  const { id, cast, extra } = told;
  const effects: AppliedEffect[] = [];
  const prepared: Prepared = {
    id,
    ...(told.grudge && { grudge: told.grudge }),
    ...(told.story && { story: told.story }),
  };
  const own = told.story
    ? storyOf(campaign, state.arc)?.stepIns?.find((s) => s.id === told.story)
    : undefined;
  if (own ? own.side === 'company' : HELPS.has(id))
    duel.foe = Math.max(1, duel.foe - P().help);
  else duel.company = Math.max(1, duel.company - P().harm);
  if (id === 'favour') {
    const favour = openFavours(state, 'owed').find(
      (f) => f.who === extra?.creditor,
    );
    if (favour) {
      favour.used = true;
      effects.push({
        kind: 'favour',
        who: favour.who,
        way: 'owed',
        used: true,
      });
    }
  }
  // Whoever comes to help may pay for it.
  if (id === 'friend' || id === 'favour' || own?.risk) {
    const risk = random.next();
    if (cast && risk < P().risk.dead) {
      prepared.risk = 'dead';
      if (own?.person) remember(state, `dead:${own.person}`);
      effects.push({
        kind: 'castFate',
        cast,
        fate: settleCast(state, campaign, cast, 'dead'),
      });
    } else if (risk < P().risk.dead + P().risk.hurt) prepared.risk = 'hurt';
  }
  (duel.prepared ??= []).push(id);
  const who = cast ?? extra?.lieutenant;
  if (who) (duel.involved ??= []).push(who);
  if (told.story) (duel.involved ??= []).push(`story:${told.story}`);
  // Spec 028: a story's own lines may name someone of the company.
  const seen = told.member ?? (own && random.pick(freeMembers(state)));
  announce(state, 'prepared', effects, seen, cast, {
    ...extra,
    prepared,
  });
  return true;
};
