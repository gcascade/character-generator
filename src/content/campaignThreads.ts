/**
 * Personal quests (spec 023 stage 1, research R1–R4): each member's past (secret), weakness or goal becomes a quest
 * of their own. Drawn from the seed and the character's depth, replayed from the choices, never stored.
 *
 * How far a quest has gone (`progress`), whether its end may come (`due`) and how long it has slept (`last`) are
 * hidden: nothing here is ever rendered as a number, and no quest ends after a fixed count of scenes.
 */
import type { Skill } from '../types/arena';
import type { Character } from '../types/character';
import type {
  Campaign,
  CampaignState,
  MemberStatus,
  SituationWhen,
  Thread,
  ThreadChange,
  ThreadEnd,
  ThreadKind,
} from '../types/campaign';
import { THREAD_KINDS } from '../types/campaign';
import { happens } from './campaignGrades';
import { CAMPAIGN } from './data';
import { withDepth } from './depth';
import { createRandom } from './random';

const T = () => CAMPAIGN.tuning.threads!;
const DATA = () => CAMPAIGN.threads!;

/** The fragments a character's quest may come from (a secret already out cannot start one). */
const sourcesOf = (character: Character | undefined, revealed: boolean) => {
  const content = character?.content;
  if (!character || !content) return undefined;
  const depth = withDepth(character, content);
  return {
    past: revealed ? undefined : depth.secretId,
    weakness: depth.weaknessId,
    goal: content.goalId,
  } satisfies Record<ThreadKind, string | undefined>;
};

/** A member's quest as it begins: kind, motif, figure and title, all from `${seed}:thread:${member}`. */
export const threadFor = (
  seed: string,
  member: string,
  character: Character | undefined,
  revealed: boolean,
  arc: number,
  situations: number,
): Thread => {
  const random = createRandom(`${seed}:thread:${member}`);
  const sources = sourcesOf(character, revealed);
  const kinds = THREAD_KINDS.filter((k) => !sources || sources[k]);
  const weights = kinds.map((k) => T().kinds[k]);
  const total = weights.reduce((s, w) => s + w, 0);
  let roll = random.next() * total;
  let kind = kinds[kinds.length - 1];
  for (let i = 0; i < kinds.length; i++) {
    roll -= weights[i];
    if (roll < 0) {
      kind = kinds[i];
      break;
    }
  }
  const ref = sources?.[kind];
  const mapped = ref ? DATA().byFragment[ref] : undefined;
  const motif = mapped ?? random.pick(DATA().motifs[kind]);
  return {
    kind,
    motif,
    ...(ref && { ref }),
    figure: random.int(DATA().figures[motif] ?? 1),
    title: random.int(DATA().titles[motif] ?? 1),
    state: 'dormant',
    progress: 0,
    last: situations,
    arc,
    skills: {},
  };
};

/** Gives every member without a quest their own (rules ≥ 22: at each arc's start and when someone joins). */
export const startThreads = (
  state: CampaignState,
  campaign: Campaign,
  characterOf: (id: string) => Character | undefined,
) => {
  const threads = (state.threads ??= {});
  for (const id of state.order) {
    if (threads[id]) continue;
    threads[id] = threadFor(
      campaign.seed,
      id,
      characterOf(id),
      state.revealed.includes(id),
      state.arc,
      state.situations,
    );
  }
};

export const threadOf = (state: CampaignState, member: string) =>
  state.threads?.[member];

const isOpen = (thread: Thread) =>
  thread.state === 'dormant' || thread.state === 'open';

/** Whether a member's quest is where a scene of it needs it to be. */
export const threadFits = (
  state: CampaignState,
  member: string,
  wanted: NonNullable<SituationWhen['thread']>,
) => {
  const thread = threadOf(state, member);
  if (!thread) return false;
  if (wanted.kind && thread.kind !== wanted.kind) return false;
  if (wanted.motif && thread.motif !== wanted.motif) return false;
  switch (wanted.family) {
    case 'meet':
      return thread.state === 'dormant';
    case 'step':
    case 'setback':
      return thread.state === 'open';
    case 'resolve':
      return thread.state === 'open' && !!thread.due;
  }
};

/** How long a member's quest has slept: the company's scenes since its last one. */
export const sleepOf = (state: CampaignState, member: string) =>
  state.situations - (threadOf(state, member)?.last ?? state.situations);

/**
 * Whether a quest takes the next evening: graded by how long the longest-sleeping quest has slept, never certain,
 * never on a fixed turn.
 */
export const questDrawn = (
  state: CampaignState,
  members: string[],
  key: string,
  spaced = false,
) => {
  const sleep = Math.max(0, ...members.map((id) => sleepOf(state, id)));
  // Rules 31: quests come a little more often, since fewer of them follow one another.
  // Rules 39: and more again beside relics, which take an evening of their own now and then.
  const chance =
    ((state.rules ?? 0) >= 39 && T().relicChance) ||
    (spaced && T().spacedChance) ||
    T().chance;
  if (!happens(key, sleep, chance)) return false;
  // Rules 31: right after another quest scene, a second one is seldom told (a draw of its own, never certain).
  const after =
    spaced &&
    state.questAt !== undefined &&
    state.situations - state.questAt <= 1;
  return !after || createRandom(`${key}:after`).next() < (T().afterQuest ?? 1);
};

/** Among members a quest scene fits, the one whose quest has slept longest (ties stay with the caller's draw). */
export const longestAsleep = (state: CampaignState, members: string[]) => {
  const sleep = Math.max(...members.map((id) => sleepOf(state, id)));
  return members.filter((id) => sleepOf(state, id) === sleep);
};

const ENDS: Partial<Record<ThreadChange, ThreadEnd>> = {
  resolved: 'resolved',
  betrayed: 'betrayed',
  abandoned: 'abandoned',
};

/**
 * Moves a member's quest. Returns the change applied (undefined when the member has no open quest). An advance is
 * worth more on a critical success, a setback takes some back; after a step forward, a graded draw on how far the
 * quest has gone may let its end come (`${seed}:thread:${member}:${index}`).
 */
export const moveThread = (
  state: CampaignState,
  seed: string,
  member: string,
  change: ThreadChange,
  critical: boolean,
  skill?: Skill,
): ThreadChange | undefined => {
  const thread = threadOf(state, member);
  if (!thread || !isOpen(thread)) return undefined;
  thread.last = state.situations;
  if (skill) thread.skills[skill] = (thread.skills[skill] ?? 0) + 1;
  const end = ENDS[change];
  if (end) {
    thread.state = end;
    thread.ended = state.arc;
    delete thread.due;
    return change;
  }
  if (change === 'met') {
    thread.state = 'open';
    thread.progress = 1;
  }
  if (change === 'advanced') thread.progress += critical ? 2 : 1;
  if (change === 'setback') {
    thread.progress = Math.max(0, thread.progress - 1);
    delete thread.due;
  }
  if (
    (change === 'advanced' || change === 'met') &&
    !thread.due &&
    happens(
      `${seed}:thread:${member}:${state.index}`,
      thread.progress,
      T().resolve,
    )
  ) {
    thread.due = true;
  }
  return change;
};

/** The skill a quest used most (what grows when it is seen through). */
export const threadSkill = (thread: Thread): Skill | undefined => {
  let best: Skill | undefined;
  for (const [skill, n] of Object.entries(thread.skills) as [Skill, number][])
    if (!best || n > (thread.skills[best] ?? 0)) best = skill;
  return best;
};

/** How a quest ended, or would end now (dead, captured, gone or never finished: unfinished). */
/**
 * How a quest ended, if it has: seen through, betrayed or let go, else unfinished once its member died or left or the
 * campaign is over (a captive's quest waits for the rescue). Rendering only.
 */
export const threadEnd = (
  thread: Thread,
  status?: MemberStatus,
  over = false,
): ThreadEnd | undefined => {
  if (!isOpen(thread)) return thread.state as ThreadEnd;
  return over || status === 'dead' || status === 'gone'
    ? 'unfinished'
    : undefined;
};

/** Whether a quest has been met (shown in the journal): dormant ones stay out of sight. */
export const threadMet = (thread: Thread) => thread.state !== 'dormant';
