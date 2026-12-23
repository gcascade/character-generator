import type { Locale } from '../i18n';
import type { Campaign, CampaignState, Entry } from '../types/campaign';
import { characterOf, situationById } from './campaign';
import { CAMPAIGN_TEXTS } from './data';
import { withDepth } from './depth';
import { createRandom } from './random';

/**
 * Spec 024 stage 3 (research R8): narration beats. When a scene opens, a member present may react in character (from
 * their trait, weakness or class) and what is at stake may be said. Rendering only: drawn on `${seed}:beat:<index>`
 * (the decision's index, the same when the scene waits and when the journal tells it), never stored, no rule changed.
 */
export type Beats = { reaction?: string; stake?: string };

/** Kinds with a stake line; climaxes, bosses, town errands and duels tell their own. */
const STAKE_KINDS = new Set([
  'social',
  'encounter',
  'discovery',
  'investigation',
  'rest',
  'journey',
  'twist',
  'recruit',
]);

/** Kinds no beat is told in. */
const SILENT_KINDS = new Set(['climax', 'boss', 'errand']);

const REACTION_CHANCE = 0.75;
const STAKE_CHANCE = 0.6;

/**
 * The members with the company before history position `at`: the starting company and recruits, less the dead,
 * captives, those who left or are away (back at an arc's start, or when they rejoin).
 */
export const presentAt = (
  campaign: Campaign,
  state: CampaignState,
  at: number,
): string[] => {
  const roll = rollCall(campaign);
  for (const entry of state.history.slice(0, at)) roll.read(entry);
  return roll.present(state);
};

/** Who is with the company, kept up to date entry after entry. */
const rollCall = (campaign: Campaign) => {
  const present = new Set(campaign.company.map((m) => m.id));
  const away = new Set<string>();
  const read = (entry: Entry) => {
    if (entry.kind === 'arcEnd') {
      for (const id of away) present.add(id);
      away.clear();
    }
    // A member sent away comes back with the narrator's line (`announce-rejoin` names them, with no effect).
    if (entry.announce === 'rejoin' && entry.member) {
      present.add(entry.member);
      away.delete(entry.member);
    }
    for (const effect of entry.effects) {
      if (!('member' in effect) || !effect.member) continue;
      const id = effect.member;
      switch (effect.kind) {
        case 'joined':
        case 'rescued':
        case 'rejoined':
          present.add(id);
          away.delete(id);
          break;
        case 'away':
          present.delete(id);
          away.add(id);
          break;
        case 'death':
        case 'captured':
        case 'left':
        case 'betrayed':
          present.delete(id);
          away.delete(id);
          break;
      }
    }
  };
  return {
    read,
    present: (state: CampaignState) =>
      state.order.filter((id) => present.has(id)),
  };
};

/** Whether history position `at` opens a scene of `situationId` (the previous decision belongs to another one). */
const opensScene = (history: Entry[], at: number, situationId: string) => {
  for (let j = at - 1; j >= 0; j--) {
    const before = history[j];
    // Terms refused in the middle of a duel end no scene.
    if (before.kind === 'announcement' || before.kind === 'bargain') continue;
    return !(before.kind === 'situation' && before.situationId === situationId);
  }
  return true;
};

/** Fourth playtest: members of one class share out its lines, so three bards do not all hum the same tune. */
const classLines = (
  campaign: Campaign,
  member: string,
  lines: readonly string[] = [],
) => {
  const own = characterOf(campaign, member)?.characterClass;
  const alike = campaign.company
    .filter((m) => m.character.characterClass === own)
    .map((m) => m.id);
  const place = alike.indexOf(member);
  // A recruit is not in the first company: they keep every line.
  return place < 0 ? lines : lines.filter((_, i) => i % alike.length === place);
};

/**
 * A member's reaction: everything their trait, their weakness and their class may have them do, in an order of their
 * own. Third playtest: the lines take turns (`told` = how often this member reacted before), so a habit is long to come
 * back; drawn afresh each time, the same boots were muddied six times in a campaign.
 */
const reactionOf = (
  campaign: Campaign,
  member: string,
  locale: Locale,
  told: number,
): string | undefined => {
  const beats = CAMPAIGN_TEXTS[locale].beats;
  const character = characterOf(campaign, member);
  if (!beats || !character) return undefined;
  const depth = character.content
    ? withDepth(character, character.content)
    : undefined;
  const lines = [
    ...((depth?.traitId && beats.trait[depth.traitId]) || []),
    ...((depth?.weaknessId && beats.weakness[depth.weaknessId]) || []),
    ...classLines(campaign, member, beats.class[character.characterClass]),
  ];
  if (!lines.length) return undefined;
  const order = createRandom(`${campaign.seed}:reactions:${member}`).shuffle(
    lines,
  );
  return order[told % order.length].replace(/\{name\}/g, character.firstName);
};

/** What a scene's opening draws: who reacts, whether the stake is said (`${seed}:beat:<index>`). */
const drawBeats = (
  campaign: Campaign,
  situationId: string,
  index: number,
  present: string[],
) => {
  const situation = situationById(situationId);
  if (
    !situation ||
    SILENT_KINDS.has(situation.kind) ||
    situation.camp ||
    // Spec 028: a story's scene says itself who does what in it.
    situation.story
  )
    return undefined;
  const stakes =
    STAKE_KINDS.has(situation.kind) &&
    !situation.talk &&
    // Spec 026 stage 2: a memory puts nothing at stake.
    !situation.when?.trace &&
    !situation.when?.relic;
  const random = createRandom(`${campaign.seed}:beat:${index}`);
  let reacts = present.length > 0 && random.next() < REACTION_CHANCE;
  const says = stakes && random.next() < STAKE_CHANCE;
  // Every scene gets one beat at least: a reaction when nobody says what is at stake.
  if (!says && present.length) reacts = true;
  return {
    kind: situation.kind,
    says,
    member: reacts ? random.pick(present) : undefined,
  };
};

type Told = { length: number; reactions: { at: number; member: string }[] };

/** Every reaction of a history, read once however many scenes ask (the journal asks for each of them). */
const TOLD = new WeakMap<Entry[], Told>();
const reactionsOf = (campaign: Campaign, state: CampaignState) => {
  const { history } = state;
  const kept = TOLD.get(history);
  if (kept?.length === history.length) return kept.reactions;
  const roll = rollCall(campaign);
  const reactions: Told['reactions'] = [];
  history.forEach((entry, at) => {
    if (
      entry.kind === 'situation' &&
      entry.situationId &&
      opensScene(history, at, entry.situationId)
    ) {
      const member = drawBeats(
        campaign,
        entry.situationId,
        entry.index,
        roll.present(state),
      )?.member;
      if (member) reactions.push({ at, member });
    }
    roll.read(entry);
  });
  TOLD.set(history, { length: history.length, reactions });
  return reactions;
};

/** How many entries answered a scene of that kind before history position `at`. */
const toldBefore = (history: Entry[], at: number, kind: string) => {
  let n = 0;
  for (let j = 0; j < at && j < history.length; j++)
    if (situationById(history[j].situationId ?? '')?.kind === kind) n += 1;
  return n;
};

const beatsFor = (
  campaign: Campaign,
  state: CampaignState,
  situationId: string,
  index: number,
  at: number,
  locale: Locale,
): Beats => {
  const beats = CAMPAIGN_TEXTS[locale].beats;
  if (!beats) return {};
  const drawn = drawBeats(
    campaign,
    situationId,
    index,
    presentAt(campaign, state, at),
  );
  if (!drawn) return {};
  const { kind, member } = drawn;
  const stakes = drawn.says ? beats.stakes[kind] : undefined;
  return {
    ...(member && {
      reaction: reactionOf(
        campaign,
        member,
        locale,
        reactionsOf(campaign, state).filter(
          (r) => r.at < at && r.member === member,
        ).length,
      ),
    }),
    // Second playtest: the stakes of one kind take turns, so a line is long to come back.
    ...(stakes?.length && {
      stake:
        stakes[
          (createRandom(`${campaign.seed}:stakes:${kind}`).int(stakes.length) +
            toldBefore(state.history, at, kind)) %
            stakes.length
        ],
    }),
  };
};

/** The beats of the scene opened by the history entry at `at` (nothing when it continues a scene). */
export const beatsAt = (
  campaign: Campaign,
  state: CampaignState,
  at: number,
  locale: Locale,
): Beats => {
  const entry = state.history[at];
  if (
    entry?.kind !== 'situation' ||
    !entry.situationId ||
    !opensScene(state.history, at, entry.situationId)
  )
    return {};
  return beatsFor(campaign, state, entry.situationId, entry.index, at, locale);
};

/** The beats of the scene now waiting, when it has just begun (the same words `beatsAt` tells later). */
export const pendingBeats = (
  campaign: Campaign,
  state: CampaignState,
  locale: Locale,
): Beats => {
  const id = state.situation?.id;
  if (
    state.pending?.kind !== 'situation' ||
    !id ||
    !opensScene(state.history, state.history.length, id)
  )
    return {};
  return beatsFor(
    campaign,
    state,
    id,
    state.index,
    state.history.length,
    locale,
  );
};
