/**
 * The legacy (spec 026 stage 2, rules ≥ 35, research R8–R10): what the player's finished campaigns leave on the roads
 * of a later one. A finished campaign gives traces (a tale, a former member, a grave, a town that remembers, an
 * adversary who got away); a new arc keeps a few of them among its inputs, so nothing that happens later to the
 * finished campaign changes a campaign under way. When a trace is met is drawn, graded, and never shown.
 *
 * The mastermind of a campaign never leaves a trace: another campaign has its own, and it would be given away.
 * This module is part of the engine's import cycle: no module-level value may call into it.
 */
import type {
  Arc,
  Campaign,
  CampaignState,
  Place,
  Situation,
  Trace,
  TraceKind,
} from '../types/campaign';
import type { Character } from '../types/character';
import { inRules, situationOf, startSituation, weightedPick } from './campaign';
import { arcFate } from './campaignAdversary';
import { happens } from './campaignGrades';
import { samePlace } from './campaignRoad';
import { hasLegacy, rulesOf } from './campaignPlot';
import { canInherit } from './campaignRelics';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { createRandom } from './random';

const T = () => CAMPAIGN.tuning.legacy!;

/** A finished campaign's traces, by campaign. */
export type Finished = {
  id: string;
  traces: Trace[];
  /** Spec 029: the finale it told, by its adversary. */
  finale?: string;
};

const isHand = (villainId: string | undefined) =>
  !!CAMPAIGN.villains.find((v) => v.id === villainId)?.hand;

const WON = ['victory', 'bittersweet'];

/** The company's name as given by the player, and the drawn one's index (told in the reader's language). */
const companyRef = (campaign: Campaign): Trace['company'] => ({
  ...(campaign.name.trim() && { name: campaign.name.trim().slice(0, 60) }),
  index: createRandom(`${campaign.seed}:company`).int(
    CAMPAIGN_TEXTS.en.companyNames.length,
  ),
});

/** Everything a finished campaign leaves (nothing while it is still played). */
export const tracesOf = (campaign: Campaign, state: CampaignState): Trace[] => {
  if (!state.ending) return [];
  const company = companyRef(campaign);
  const lastPlace = (arc: number): Place =>
    state.trail.findLast((s) => s.arc === arc)?.place ?? state.place;
  // The arc people talk about: the last one won, else the last one lived; never the mastermind's.
  const arcs = campaign.arcs
    .slice(0, state.arc + 1)
    .map((_, n) => n)
    .filter((n) => !isHand(campaign.arcs[n].villainId));
  const won = (n: number) => WON.includes(state.endings[n] ?? '');
  const great = arcs.findLast(won) ?? arcs.at(-1);
  if (great === undefined) return [];
  const about = (arc: number) => ({
    campaign: campaign.id,
    company,
    villainId: campaign.arcs[arc].villainId,
    goalId: campaign.arcs[arc].goalId,
    place: lastPlace(arc),
  });
  const traces: Omit<Trace, 'id'>[] = [
    { ...about(great), kind: 'tale', tone: won(great) ? 'bright' : 'dark' },
  ];
  const everyone = [
    ...campaign.company,
    ...campaign.arcs.flatMap((a) => a.recruits ?? []),
  ];
  for (const m of everyone) {
    const status = state.members[m.id]?.status;
    const fallen = state.fallen[m.id];
    if (status === 'dead')
      traces.push({
        ...about(great),
        ...(fallen && { place: fallen.place }),
        kind: 'grave',
        tone: 'dark',
        member: m.character,
      });
    // Those held or lost with the company are never met: nobody knows what became of them.
    else if (status === 'gone' || (status && state.ending === 'retired'))
      if (status !== 'captured')
        traces.push({
          ...about(great),
          kind: 'veteran',
          tone: status === 'gone' ? 'dark' : 'bright',
          member: m.character,
        });
  }
  for (const [key, value] of Object.entries(state.marks.standing)) {
    if (!value || !key.startsWith('town:')) continue;
    traces.push({
      ...about(great),
      kind: 'town',
      tone: value > 0 ? 'bright' : 'dark',
      place: { kind: 'town', name: Number(key.slice(5)) },
    });
  }
  // An adversary's last known fate decides: only one still free may be met again.
  const last = new Map(arcs.map((n) => [campaign.arcs[n].villainId, n]));
  for (const [villainId, arc] of last) {
    const fate = arcFate(state, arc);
    const free =
      fate === undefined || ['escaped', 'holds', 'bargained'].includes(fate);
    if (free && state.foes[villainId] !== 'beaten')
      traces.push({ ...about(arc), kind: 'foe', tone: 'dark' });
  }
  // Spec 027 stage 3: a relic entrusted to someone, for others after them.
  for (const [relic, r] of Object.entries(state.relics ?? {}))
    if (r.state === 'passed')
      traces.push({
        ...about(great),
        ...(r.place && { place: r.place }),
        kind: 'relic',
        tone: 'bright',
        relic,
      });
  return traces.map((t, i) => ({ ...t, id: `${campaign.id}:${i}` }));
};

const sameCharacter = (a: Character, b: Character) =>
  (!!a.id && a.id === b.id) ||
  (a.firstName === b.firstName &&
    a.lastName === b.lastName &&
    a.race === b.race &&
    a.characterClass === b.characterClass);

/** Whether two traces tell the same thing of the same campaign (their ids change from one arc to another). */
const sameTrace = (a: Trace, b: Trace) =>
  a.kind === b.kind &&
  a.campaign === b.campaign &&
  (a.kind === 'foe'
    ? a.villainId === b.villainId
    : a.kind === 'town'
      ? a.place.name === b.place.name
      : a.kind === 'relic'
        ? a.relic === b.relic
        : a.member && b.member
          ? sameCharacter(a.member, b.member)
          : a.member === b.member);

/** The former members a campaign may meet: they never join it as someone new. */
export const outsideLegacy = (pool: Character[], arcs: Arc[]) => {
  const met = arcs
    .flatMap((a) => a.legacy ?? [])
    .flatMap((t) => t.member ?? []);
  return met.length
    ? pool.filter((c) => !met.some((m) => sameCharacter(m, c)))
    : pool;
};

/** The adversary of an earlier campaign who may be this arc's (research R10), if the draw allows one. */
export const legacyFoe = (
  seed: string,
  n: number,
  finished: Finished[],
  earlier: Arc[],
): Trace | undefined => {
  const met = new Set(earlier.map((a) => a.villainId));
  const foes = finished
    .flatMap((f) => f.traces)
    .filter((t) => t.kind === 'foe' && !met.has(t.villainId));
  if (!foes.length) return undefined;
  const random = createRandom(`${seed}:legacy:${n}:foe`);
  return random.next() < T().foe ? random.pick(foes) : undefined;
};

/**
 * The traces a new arc keeps (research R9): none to `MAX_TRACES`, from campaigns and of kinds not met yet as far as
 * possible; never a former member who is in the company or among the arc's recruits, nor a tale of the very adversary
 * the arc is about.
 */
export const tracesFor = (
  seed: string,
  n: number,
  finished: Finished[],
  arc: Arc,
  company: Character[],
  earlier: Arc[],
  foe?: Trace,
): Trace[] => {
  const random = createRandom(`${seed}:legacy:${n}`);
  const used = earlier.flatMap((a) => a.legacy ?? []);
  const kept: Trace[] = foe && foe.villainId === arc.villainId ? [foe] : [];
  const everyone = [
    ...company,
    ...(arc.recruits ?? []).map((m) => m.character),
    ...earlier.flatMap((a) => a.recruits ?? []).map((m) => m.character),
  ];
  let open = finished
    .flatMap((f) => f.traces)
    .filter(
      (t) =>
        t.kind !== 'foe' &&
        t.villainId !== arc.villainId &&
        !used.some((u) => sameTrace(u, t)) &&
        !(t.member && everyone.some((c) => sameCharacter(c, t.member!))),
    );
  for (const chance of T().perArc) {
    if (random.next() >= chance || !open.length) break;
    if (kept.length >= T().perArc.length) break;
    const told = [...used, ...kept];
    // A long campaign leaves many traces: each campaign weighs the same, then each kind.
    const weigh = (t: Trace) =>
      T().kinds[t.kind] /
      open.filter((o) => o.campaign === t.campaign && o.kind === t.kind)
        .length /
      (1 + 3 * told.filter((u) => u.campaign === t.campaign).length) /
      (1 + 2 * told.filter((u) => u.kind === t.kind).length);
    const picked = weightedPick(random, open, weigh);
    kept.push(picked);
    open = open.filter((t) => t !== picked);
  }
  return kept.map((t, i) => ({ ...t, id: `t${n}-${i + 1}` }));
};

/** A trace of this campaign, by id. */
export const traceOf = (campaign: Campaign, id: string | undefined) =>
  id === undefined
    ? undefined
    : campaign.arcs.flatMap((a) => a.legacy ?? []).find((t) => t.id === id);

/** The traces still to be met: this arc's and the earlier ones'. */
const waiting = (state: CampaignState, campaign: Campaign, kind?: TraceKind) =>
  hasLegacy(campaign, state.arc)
    ? campaign.arcs
        .slice(0, state.arc + 1)
        .flatMap((a) => a.legacy ?? [])
        .filter(
          (t) =>
            t.kind !== 'foe' &&
            (kind ? t.kind === kind : t.kind !== 'town') &&
            state.traces?.[t.id] === undefined &&
            (t.kind !== 'relic' || canInherit(state, t.relic)) &&
            // A stone or a friend "beyond" a place is met somewhere else.
            (!t.member || !samePlace(t.place, state.place)) &&
            t.villainId !== campaign.arcs[state.arc].villainId,
        )
    : [];

/** The scenes that tell each kind of trace, worked out once. */
let scenes: Situation[] | undefined;
const scenesFor = (
  state: CampaignState,
  campaign: Campaign,
  trace: Trace,
): Situation[] => {
  scenes ??= CAMPAIGN.situations.filter((s) => s.when?.trace);
  const rules = rulesOf(campaign, state.arc);
  const last = state.history.findLast((e) => e.kind !== 'announcement');
  return scenes.filter(
    (s) =>
      s.when!.trace!.kind === trace.kind &&
      s.when!.trace!.tone === trace.tone &&
      inRules(s, rules) &&
      (!s.places || s.places.includes(state.place.kind)) &&
      s.id !== last?.situationId,
  );
};

const tell = (
  state: CampaignState,
  campaign: Campaign,
  trace: Trace,
  key: string,
  inTown = false,
) => {
  const mine = scenesFor(state, campaign, trace);
  if (!mine.length) return false;
  const random = createRandom(`${key}:scene`);
  const situation = weightedPick(random, mine, (s) =>
    state.told[s.id] !== undefined ? T().livedWeight : 1,
  );
  (state.traces ??= {})[trace.id] = state.index;
  startSituation(state, campaign, situationOf(situation.id)!, random, inTown);
  state.situation!.trace = trace.id;
  if (trace.relic) state.situation!.relic = trace.relic;
  return true;
};

/**
 * Before an ordinary scene, a trace may take the evening: likelier as the arc goes on, never certain, and never right
 * after another scene beside the hunt (`${seed}:trace:${arc}:${situations}`).
 */
export const drawTrace = (state: CampaignState, campaign: Campaign) => {
  const open = waiting(state, campaign);
  if (!open.length) return false;
  if (state.questAt !== undefined && state.situations - state.questAt <= 1)
    return false;
  const key = `${campaign.seed}:trace:${state.arc}:${state.situations}`;
  if (!happens(key, state.turn, T().meet)) return false;
  const trace = createRandom(`${key}:which`).pick(open);
  if (!tell(state, campaign, trace, key)) return false;
  // A personal quest seldom follows at once either.
  state.questAt = state.situations;
  return true;
};

/** A town that remembers an earlier company shows it when this one walks in, most of the time. */
export const townRemembers = (state: CampaignState, campaign: Campaign) => {
  const trace = waiting(state, campaign, 'town').find(
    (t) => t.place.name === state.place.name,
  );
  if (!trace) return false;
  const key = `${campaign.seed}:trace:town:${state.index}`;
  if (createRandom(key).next() >= T().townSpeaks) return false;
  return tell(state, campaign, trace, key, true);
};

/** The town a crossroads may show because an earlier company left its mark there (own stream, not always). */
export const rememberingTown = (
  state: CampaignState,
  campaign: Campaign,
): Place | undefined => {
  const trace = waiting(state, campaign, 'town')[0];
  if (!trace) return undefined;
  const key = `${campaign.seed}:trace:road:${state.arc}:${state.turn}`;
  return createRandom(key).next() < T().townRoad ? trace.place : undefined;
};

/** This arc's adversary, when they come from an earlier campaign. */
export const foeTrace = (campaign: Campaign, arc: number) =>
  hasLegacy(campaign, arc)
    ? campaign.arcs[arc].legacy?.find(
        (t) => t.kind === 'foe' && t.villainId === campaign.arcs[arc].villainId,
      )
    : undefined;

/** Every trace met so far, with the history index of the entry that first tells it (as `meetingsOf` does). */
export const tracesMet = (campaign: Campaign, state: CampaignState) => {
  const seen = new Set<string>();
  const met: { trace: Trace; at: number }[] = [];
  const add = (id: string | undefined, at: number) => {
    const trace = traceOf(campaign, id);
    if (!trace || seen.has(trace.id)) return;
    seen.add(trace.id);
    met.push({ trace, at });
  };
  state.history.forEach((entry, at) => add(entry.trace, at));
  add(state.situation?.trace, state.history.length);
  return met;
};
