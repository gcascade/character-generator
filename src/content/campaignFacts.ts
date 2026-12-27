/**
 * What a finished campaign has to tell (spec 026 stage 1): facts read from the replayed state, without any words, so
 * both languages tell the same ones. Nothing a company never learned is a fact: a traitor never unmasked leaves a doubt
 * at most, a hidden rival is only someone it met. Rendering only: every campaign, whatever its rules.
 */
import type {
  Campaign,
  CampaignState,
  ClosingMade,
  Place,
} from '../types/campaign';
import { arcFate } from './campaignAdversary';
import { castMet, stillHeld } from './campaignClosing';
import { finaleAt } from './campaignFinale';
import { handFateOf } from './campaignHand';
import { activeRival, openDebts, openFavours } from './campaignMarks';
import { castFateOf, castGone, roleOf } from './campaignRivals';
import { relicStatus } from './campaignRelics';
import { closingKey } from './campaignTextNarrator';
import { CAMPAIGN } from './data';
import { createRandom } from './random';
import { castOf } from './campaign';

export type FactChapter =
  'company' | 'adversaries' | 'people' | 'promises' | 'places';

export type Fact = {
  /** The texts that tell it (`closing.facts.<kind>`). */
  kind: string;
  chapter: FactChapter;
  /** Whom or what it is about: one fact per subject and chapter. */
  subject: string;
  /** The arc whose adversary its texts name. */
  arc: number;
  weight: number;
  cast?: string;
  place?: Place;
  member?: string;
  /** The second member of a pair. */
  other?: string;
  creditor?: string;
  rival?: string;
  lieutenant?: string;
  /** Spec 027 stage 3: the storied relic it tells the end of. */
  relic?: string;
};

const FOE_KINDS = {
  slain: 'foe.dead',
  fallen: 'foe.dead',
  taken: 'foe.captive',
  surrendered: 'foe.broken',
  broken: 'foe.broken',
  banished: 'foe.broken',
  beaten: 'foe.broken',
  escaped: 'foe.escaped',
  bargained: 'foe.bargained',
  holds: 'foe.holds',
} as const;

const T = () => CAMPAIGN.tuning.closing!;

const wonArc = (state: CampaignState, arc: number) =>
  state.endings[arc] === 'victory' || state.endings[arc] === 'bittersweet';

const placeId = (place: Place) => `${place.kind}:${place.name}`;

type Draft = Omit<Fact, 'weight'> & { extra?: number };

/** The last evening's choices, always told. */
const closingFacts = (state: CampaignState): Draft[] => {
  const closing = state.closing;
  if (!closing) return [];
  const made = (choice: ClosingMade | undefined): Draft[] =>
    choice
      ? [
          {
            kind: closingKey(choice.id, choice.to),
            chapter: 'company',
            subject: choice.id,
            arc: state.arc,
            ...(choice.to?.cast && { cast: choice.to.cast }),
            ...(choice.to?.place && { place: choice.to.place }),
            ...(choice.to?.member && { member: choice.to.member }),
            ...(choice.to?.creditor && { creditor: choice.to.creditor }),
          },
        ]
      : [];
  return [
    ...(closing.tone
      ? [
          {
            kind: `farewell.${closing.tone}`,
            chapter: 'company' as const,
            subject: 'farewell',
            arc: state.arc,
            member: closing.pair?.[0],
            other: closing.pair?.[1],
          },
        ]
      : []),
    ...made(closing.holdings),
    ...made(closing.future),
  ];
};

/** Each adversary's last known fate, the hunt left unfinished, the lieutenants still about. */
const adversaryFacts = (campaign: Campaign, state: CampaignState): Draft[] => {
  const facts: Draft[] = [];
  const isHand = (id: string) =>
    CAMPAIGN.villains.some((v) => v.id === id && v.hand && !v.finale);
  const last = new Map<string, Draft>();
  // Third playtest: the reader has just left the last arc's adversary; what became of them is always wanted.
  const latest = (arc: number) =>
    arc === state.arc ? { extra: T().lastFoe } : {};
  for (const end of state.arcEnds) {
    const villainId = campaign.arcs[end.arc]?.villainId;
    if (!villainId || isHand(villainId)) continue;
    const kind = FOE_KINDS[arcFate(state, end.arc) ?? 'escaped'];
    last.set(villainId, {
      kind,
      chapter: 'adversaries',
      subject: villainId,
      arc: end.arc,
      ...latest(end.arc),
    });
  }
  const now = campaign.arcs[state.arc]?.villainId;
  if (
    now &&
    !isHand(now) &&
    state.ending &&
    !state.arcEnds.some((e) => e.arc === state.arc)
  )
    last.set(now, {
      kind: 'foe.unfinished',
      chapter: 'adversaries',
      subject: now,
      arc: state.arc,
      ...latest(state.arc),
    });
  facts.push(...last.values());
  for (const [id, fate] of Object.entries(state.lieutenants)) {
    if (fate !== 'spared' && fate !== 'escaped') continue;
    const arc = campaign.arcs.findIndex((a) =>
      CAMPAIGN.villains
        .find((v) => v.id === a.villainId)
        ?.lieutenants?.includes(id),
    );
    facts.push({
      kind: `lieutenant.${fate}`,
      chapter: 'adversaries',
      subject: id,
      arc: Math.max(0, arc),
      lieutenant: id,
    });
  }
  // Spec 029: a finale's own aftermath has just told it.
  if (!finaleAt(campaign, state.arc) && handFateOf(campaign, state))
    facts.push({
      kind: 'hand',
      chapter: 'adversaries',
      subject: 'hand',
      arc: state.arc,
    });
  return facts;
};

/** The side characters met, as the company knew them. */
const peopleFacts = (campaign: Campaign, state: CampaignState): Draft[] =>
  castMet(campaign, state).flatMap((c): Draft[] => {
    const arc = Math.max(
      0,
      campaign.arcs.findIndex((_, arc) =>
        castOf(campaign, arc).some((x) => x.id === c.id),
      ),
    );
    const met = state.acquainted?.[c.id] ?? 1;
    const fact = (kind: string, extra = 0): Draft[] => [
      {
        kind,
        chapter: 'people',
        subject: c.id,
        arc,
        cast: c.id,
        extra: extra + met * 0.1,
      },
    ];
    const fate = castFateOf(state, c.id);
    if (fate === 'dead') return fact('cast.dead');
    if (castGone(state, c.id)) return [];
    if (stillHeld(state, c.id)) return fact('cast.held');
    const attitude = state.attitudes[c.id] ?? 0;
    const known = state.revealed.includes(`cast:${c.id}`);
    if (c.role === 'traitor')
      return known
        ? fact(fate === 'turned' ? 'traitor.turned' : 'traitor')
        : fact('cast.doubt');
    if (roleOf(state, c) === 'rival')
      return fact(fate === 'spared' ? 'rival.spared' : 'rival.grudge');
    const rivalry = state.rivals?.rivalries[c.id];
    if (rivalry?.ended !== undefined) return fact('rival.won');
    if (attitude >= 2)
      // A doubt now and then about an honest friend too: a doubt gives nobody away.
      return createRandom(`${campaign.seed}:epilogue:doubt:${c.id}`).next() <
        T().doubt
        ? fact('cast.doubt')
        : fact('cast.friend', attitude);
    return attitude <= -2 ? fact('rival.grudge') : fact('cast.met');
  });

/** What was promised and left open: debts, favours, the rival companies. */
const promiseFacts = (state: CampaignState): Draft[] => {
  const facts: Draft[] = [];
  const add = (kind: string, subject: string, about: Partial<Draft>) =>
    facts.push({
      kind,
      chapter: 'promises',
      subject,
      arc: state.arc,
      ...about,
    });
  for (const debt of openDebts(state))
    add('debt', debt.creditor, {
      creditor: debt.creditor,
      extra: debt.size === 'heavy' ? 2 : 0,
    });
  for (const favour of openFavours(state, 'owed'))
    add('favour', favour.who, { creditor: favour.who });
  const main = activeRival(state) ?? state.marks.rivals.at(-1);
  for (const r of state.marks.rivals) {
    const kind = r.lost
      ? 'rivals.lost'
      : r.freed !== undefined
        ? r.repaid
          ? 'rivals.repaid'
          : 'rivals.freed'
        : r.id === main?.id
          ? `rivals.${r.fortune}`
          : undefined;
    if (kind) add(kind, `rivals:${r.id}`, { rival: r.id });
  }
  return facts;
};

/** The places that marked the campaign, and the one where it began. */
const placeFacts = (campaign: Campaign, state: CampaignState): Draft[] => {
  const facts: Draft[] = [];
  const add = (
    kind: string,
    place: Place,
    arc: number,
    about: Partial<Draft> = {},
  ) =>
    facts.push({
      kind,
      chapter: 'places',
      subject: placeId(place),
      arc,
      place,
      ...about,
    });
  let arc = 0;
  for (const entry of state.history) {
    if (entry.kind === 'arcEnd') arc = Math.min(arc + 1, state.arc);
    if (entry.announce !== 'lair-town' || !entry.place) continue;
    if (state.endings[arc])
      add(wonArc(state, arc) ? 'lair.won' : 'lair.lost', entry.place, arc);
  }
  for (const [key, value] of Object.entries(state.marks.standing)) {
    if (!value || !key.startsWith('town:')) continue;
    add(
      value > 0 ? 'town.welcome' : 'town.hostile',
      { kind: 'town', name: Number(key.slice(5)) },
      state.arc,
      { extra: Math.abs(value) },
    );
  }
  if (state.closedTown?.startsWith('town:') && !wonArc(state, state.arc))
    add(
      'town.closed',
      { kind: 'town', name: Number(state.closedTown.slice(5)) },
      state.arc,
    );
  for (const [member, { place, arc: when }] of Object.entries(state.fallen))
    if (state.members[member]?.status === 'dead')
      add('place.fallen', place, when, { member });
  const first = state.trail[0];
  if (first) add('place.first', first.place, 0);
  return facts;
};

/**
 * Spec 027 stage 3: what became of each relic. One left without an end is told as such: nothing the company never
 * learned is given away. Whatever a company that was wiped out, or its captives, still carried is never seen again.
 */
const relicFacts = (state: CampaignState): Draft[] =>
  Object.keys(state.relics ?? {}).map((relic) => {
    const status = relicStatus(state, relic)!;
    const held = ['carried', 'kept', 'inherited', 'captive'].includes(status);
    const nobody = status === 'captive' || state.ending === 'gameover';
    return {
      kind: `relic.${held && nobody ? 'lost' : status}`,
      chapter: 'company',
      subject: relic,
      arc: state.arc,
      relic,
    };
  });

/** Every fact worth telling, one per subject and chapter, what mattered most first. */
export const factsOf = (campaign: Campaign, state: CampaignState): Fact[] => {
  const { weights } = T();
  const seen = new Set<string>();
  const told = closingFacts(state);
  // Whom the last evening already speaks of is not told again among the people or the places.
  for (const f of told) {
    if (f.cast) seen.add(`people:${f.cast}`);
    if (f.place) seen.add(`places:${placeId(f.place)}`);
    if (f.creditor) seen.add(`promises:${f.creditor}`);
  }
  return [
    ...told,
    ...relicFacts(state),
    ...adversaryFacts(campaign, state),
    ...peopleFacts(campaign, state),
    ...promiseFacts(state),
    ...placeFacts(campaign, state),
  ]
    .map(({ extra = 0, ...f }) => ({
      ...f,
      weight: (weights[f.kind] ?? 5) + extra,
    }))
    .sort((a, b) => b.weight - a.weight)
    .filter((f) => {
      const key = `${f.chapter}:${f.subject}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

/** The `room` heaviest facts, a kind already told weighing half as much each time: four grudges never fill a chapter. */
const varied = (facts: Fact[], room: number): Fact[] => {
  const left = [...facts];
  const kept: Fact[] = [];
  while (left.length && kept.length < room) {
    const worth = (f: Fact) =>
      f.weight / 2 ** kept.filter((k) => k.kind === f.kind).length;
    const best = left.reduce((a, b) => (worth(b) > worth(a) ? b : a));
    left.splice(left.indexOf(best), 1);
    kept.push(best);
  }
  return kept;
};

/** The facts an epilogue has room for, chapter by chapter; within a chapter, in the order of the tale. */
export const factsTold = (campaign: Campaign, state: CampaignState) => {
  const { budget } = T();
  const all = factsOf(campaign, state);
  return (
    ['company', 'adversaries', 'people', 'promises', 'places'] as const
  ).map((chapter) => {
    const own = all.filter((f) => f.chapter === chapter);
    return {
      chapter,
      facts:
        chapter === 'company'
          ? own
          : varied(own, budget[chapter]).sort((a, b) => a.arc - b.arc),
    };
  });
};
