/**
 * Clues (spec 020 stage 2, research R4, contracts/plot-engine.md): what the company may learn about the adversary in
 * an arc, and what it changes. Clues are drawn again from the seed, never stored; only the ids found are replayed.
 *
 * Nothing here is ever shown on an option before a choice (FR-012): helped options look like any other, and an option
 * opened by a clue takes its partner's place, so the number and order of options never change.
 */
import type {
  ArcEnding,
  Campaign,
  CampaignState,
  Clue,
  ClueKind,
  Modifier,
  OptionView,
  Outcome,
  SceneOption,
} from '../types/campaign';
import { arcOf } from './campaign';
import {
  hasPrepared,
  hasSensibleClues,
  hasSpentClues,
  rulesOf,
} from './campaignPlot';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const T = CAMPAIGN.tuning;

/** Clue kinds a missing clue makes the confrontation harder for. */
const KEY_KINDS: readonly ClueKind[] = ['weakness', 'wayIn'];

const cache = new Map<string, Clue[]>();
/** Per stored arc, the last answer (replays ask thousands of times); checked against what it was drawn from. */
const byArc = new WeakMap<
  object,
  {
    seed: string;
    arc: number;
    villainId: string;
    goalId: string;
    clues: Clue[];
  }
>();
const NONE: Clue[] = [];

/** The arc's clues: 3–4 of its villain's, one per kind at most, the weakness first; none before stage 2. */
export const cluesFor = (campaign: Campaign, arc: number): Clue[] => {
  const stored = campaign.arcs[arc];
  if (stored) {
    if ((stored.rules ?? 0) < 2) return NONE;
    const hit = byArc.get(stored);
    if (
      hit &&
      hit.seed === campaign.seed &&
      hit.arc === arc &&
      hit.villainId === stored.villainId &&
      hit.goalId === stored.goalId
    ) {
      return hit.clues;
    }
  }
  if (rulesOf(campaign, arc) < 2) return NONE;
  const { villainId, goalId } = arcOf(campaign, arc);
  const key = `${campaign.seed}|${arc}|${villainId}|${goalId}`;
  const known = cache.get(key);
  if (known) {
    if (stored)
      byArc.set(stored, {
        seed: campaign.seed,
        arc,
        villainId,
        goalId,
        clues: known,
      });
    return known;
  }
  const villain = CAMPAIGN.villains.find((v) => v.id === villainId);
  // Spec 028: a written story says itself what there is to learn, and has a scene for each of them.
  const story = CAMPAIGN.stories.find((s) => s.goal === goalId);
  const all = story?.clues ?? villain?.clues ?? [];
  const random = createRandom(`${campaign.seed}:clues:${arc}`);
  const [min, max] = T.clueCount;
  const count = story ? all.length : min + random.int(max - min + 1);
  const kinds = [...new Set(all.map((c) => c.kind))].filter(
    (k) => k !== 'weakness',
  );
  const chosen: ClueKind[] = all.some((c) => c.kind === 'weakness')
    ? ['weakness']
    : [];
  while (chosen.length < count && kinds.length) {
    const kind = random.pick(kinds);
    kinds.splice(kinds.indexOf(kind), 1);
    chosen.push(kind);
  }
  const clues = chosen.map((kind) =>
    random.pick(all.filter((c) => c.kind === kind)),
  );
  cache.set(key, clues);
  if (stored)
    byArc.set(stored, { seed: campaign.seed, arc, villainId, goalId, clues });
  return clues;
};

/** The arc a clue belongs to (its adversary, or the story told about it, has it). */
export const clueArc = (campaign: Campaign, id: string) =>
  Math.max(
    0,
    campaign.arcs.findIndex((a) =>
      (
        CAMPAIGN.stories.find((s) => s.goal === a.goalId) ??
        CAMPAIGN.villains.find((v) => v.id === a.villainId)
      )?.clues?.some((c) => c.id === id),
    ),
  );

/** Ids of the clues found in the current arc, in the arc's order. */
export const foundClues = (campaign: Campaign, state: CampaignState) =>
  cluesFor(campaign, state.arc)
    .filter((c) => state.clues.includes(c.id))
    .map((c) => c.id);

/** Ids of the clues still unknown in the current arc, in the arc's order. */
export const unknownClues = (campaign: Campaign, state: CampaignState) =>
  cluesFor(campaign, state.arc)
    .filter((c) => !state.clues.includes(c.id))
    .map((c) => c.id);

/** The found clue of a kind, if any. */
export const foundOfKind = (
  campaign: Campaign,
  state: CampaignState,
  kind: ClueKind,
) =>
  cluesFor(campaign, state.arc).find(
    (c) => c.kind === kind && state.clues.includes(c.id),
  );

/** Whether a clue of that kind (or any) is still to be found in this arc. */
export const clueWanted = (
  campaign: Campaign,
  state: CampaignState,
  kind: ClueKind | 'any',
) =>
  cluesFor(campaign, state.arc).some(
    (c) => !state.clues.includes(c.id) && (kind === 'any' || c.kind === kind),
  );

/** Finds the first unknown clue of that kind, else the oldest unknown one; returns its id. */
export const revealClue = (
  campaign: Campaign,
  state: CampaignState,
  kind: ClueKind | 'any',
) => {
  // Spec 028: a story teaches what its scene is about, nothing else.
  const exact = !!state.story && kind !== 'any';
  const unknown = cluesFor(campaign, state.arc).filter(
    (c) => !state.clues.includes(c.id),
  );
  const clue =
    (kind !== 'any' && unknown.find((c) => c.kind === kind)) ||
    (exact ? undefined : unknown[0]);
  if (!clue) return undefined;
  state.clues.push(clue.id);
  (state.cluesFound[state.arc] ??= []).push(clue.id);
  return clue.id;
};

/**
 * Spec 027 stage 2: a clue whose part was told on the spot (the company came in by the hidden way, the insider did
 * what they could) no longer helps in silence.
 */
const seenOnTheSpot = (
  campaign: Campaign,
  state: CampaignState,
  kind: ClueKind,
) =>
  hasPrepared(campaign, state.arc) &&
  ((kind === 'insideAlly' && !!state.duel?.prepared?.includes('inside')) ||
    (kind === 'wayIn' &&
      !!state.situation?.arrived &&
      state.situation.node !== 'way'));

/**
 * What the clues change for a confrontation option (sources `clue:<kind>` and `clues`): each found clue the option
 * relies on helps it (more if it was studied at a vigil); each key clue missing makes the climax harder.
 */
export const clueModifiers = (
  campaign: Campaign,
  state: CampaignState,
  option: SceneOption,
  climax: boolean,
): Modifier[] => {
  const clues = cluesFor(campaign, state.arc);
  if (!clues.length) return [];
  const modifiers: Modifier[] = [];
  const kinds =
    hasSensibleClues(campaign, state.arc) && option.relies
      ? option.relies
      : option.clues;
  for (const kind of kinds ?? []) {
    if (seenOnTheSpot(campaign, state, kind)) continue;
    const clue = clues.find((c) => c.kind === kind);
    if (!clue || !state.clues.includes(clue.id)) continue;
    const studied = state.studied.includes(clue.id);
    modifiers.push({
      source: `clue:${kind}`,
      value: T.clueBonus + (studied ? Math.floor(T.clueBonus / 2) : 0),
    });
  }
  if (climax) {
    const missing = clues.filter(
      (c) => KEY_KINDS.includes(c.kind) && !state.clues.includes(c.id),
    ).length;
    if (missing)
      modifiers.push({ source: 'clues', value: T.missingClue * missing });
  }
  return modifiers;
};

/** Whether an option's `needs.clue` is met (always, for options that need none). */
export const clueOpens = (
  campaign: Campaign,
  state: CampaignState,
  option: SceneOption,
) => !option.needs?.clue || !!foundOfKind(campaign, state, option.needs.clue);

/**
 * Rules ≥ 29 (maintainer feedback): a trick a clue opened is done once played in this scene (a duel's later grounds
 * come back to its node); its slot goes back to the ordinary option.
 */
const spent = (campaign: Campaign, state: CampaignState, option: SceneOption) =>
  hasSpentClues(campaign, state.arc) &&
  !!state.situation &&
  state.log.some(
    (e) => e.situationId === state.situation!.id && e.option === option.id,
  );

/** Whether a clue's option stands in its partner's place now. */
const clueStands = (
  campaign: Campaign,
  state: CampaignState,
  option: SceneOption,
) => clueOpens(campaign, state, option) && !spent(campaign, state, option);

/**
 * Which options of a node are shown: an option opened by a clue stands in its partner's place (`replaces`) once the
 * clue is found; otherwise the partner is shown and the opener is hidden. Views keep their indexes.
 */
export const withClueSlots = (
  campaign: Campaign,
  state: CampaignState,
  options: readonly SceneOption[],
  views: OptionView[],
): OptionView[] => {
  if (!options.some((o) => o.needs?.clue)) return views;
  return views.map((view, i) => {
    const option = options[i];
    if (option.needs?.clue) {
      const partner = options.findIndex((o) => o.id === option.replaces);
      return clueStands(campaign, state, option) && partner >= 0
        ? { ...view, slot: partner }
        : { ...view, hidden: true, available: false, reason: 'hidden' };
    }
    const opener = options.find((o) => o.replaces === option.id);
    return opener && clueStands(campaign, state, opener)
      ? { ...view, hidden: true, available: false, reason: 'hidden' }
      : view;
  });
};

/** The options a player sees, in the order shown: hidden ones left out, opened ones in their partner's place. */
export const shownOptions = <O extends OptionView>(options: readonly O[]) =>
  options
    .filter((o) => !o.hidden)
    .sort((a, b) => (a.slot ?? a.index) - (b.slot ?? b.index));

/**
 * The arc's ending, with what the company knew (R4): every clue found and a success → a clean victory; no clue found →
 * a victory is bitter at best. A defeat stays a defeat.
 */
export const endingWithClues = (
  ending: ArcEnding,
  outcome: Outcome,
  campaign: Campaign,
  state: CampaignState,
): ArcEnding => {
  const clues = cluesFor(campaign, state.arc);
  if (!clues.length || ending === 'defeat') return ending;
  const found = clues.filter((c) => state.clues.includes(c.id)).length;
  const succeeded = outcome === 'success' || outcome === 'critical-success';
  if (found === clues.length && succeeded) return 'victory';
  if (found === 0 && ending === 'victory') return 'bittersweet';
  return ending;
};
