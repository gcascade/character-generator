/**
 * Storied relics (spec 027 stage 3, rules ≥ 39, research R12–R14): an item with a past. Once found it serves like any
 * other, and now and then an evening tells a piece of its story, until the company chooses what becomes of it. It can
 * be lost, seen again in other hands, inherited from an earlier company, feared or wanted by an adversary.
 *
 * Everything is drawn on its own streams and graded: no scene comes at a count. Its scenes are told beside the hunt
 * (no turn, no pace), one aside at a time with personal quests and traces. Replayed, never stored. This module is part
 * of the engine's import cycle: no module-level value may call into it.
 */
import type {
  AppliedEffect,
  Campaign,
  CampaignState,
  Effect,
  LootSize,
  RelicData,
  RelicState,
  RelicStatus,
  Situation,
} from '../types/campaign';
import { LOOT_SIZES } from '../types/campaign';
import {
  freeMembers,
  inRules,
  startSituation,
  T,
  weightedPick,
} from './campaign';
import { happens } from './campaignGrades';
import type { Context } from './campaignOutcome';
import { announce } from './campaignOutcome';
import { hasRelics, rulesOf } from './campaignPlot';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const R = () => CAMPAIGN.tuning.relics!;

export const RELICS: ReadonlyMap<string, RelicData> = new Map(
  CAMPAIGN.relics.map((r) => [r.id, r]),
);

const relicList = (state: CampaignState) =>
  Object.entries(state.relics ?? {}) as [string, RelicState][];

/** Who has it in their bag, whatever became of them. */
export const holderOf = (state: CampaignState, id: string) =>
  state.order.find((m) => state.members[m].items.includes(id));

const hasRoom = (state: CampaignState, member: string) =>
  state.members[member].items.length < T.maxItems;

const isFree = (state: CampaignState, member: string | undefined) =>
  !!member && state.members[member].status === 'free';

/** With the company, its story still being told: no other relic is found meanwhile. */
const isOpen = (r: RelicState) => r.state === 'carried' && !r.kept;

/** A free member takes it: the one named when they have room, else the first who has; a kept one serves better. */
const give = (
  state: CampaignState,
  id: string,
  first?: string,
): string | undefined => {
  const free = freeMembers(state);
  const wanted = first && free.includes(first) ? [first, ...free] : free;
  const member = wanted.find((m) => hasRoom(state, m)) ?? wanted[0];
  if (!member) return undefined;
  const m = state.members[member];
  m.items.push(id);
  if (state.relics?.[id]?.kept)
    m.upgrades = { ...m.upgrades, [id]: R().keptLevel };
  return member;
};

const takeFrom = (state: CampaignState, id: string, member: string) => {
  const m = state.members[member];
  m.items.splice(m.items.indexOf(id), 1);
  if (m.upgrades?.[id]) delete m.upgrades[id];
};

/**
 * Wherever a relic went (stolen, sold, broken, its carrier dead, gone or taken), its story follows. Told once each
 * time it changes hands; a captive's waits for them.
 */
export const syncRelics = (state: CampaignState) => {
  if (!state.relics || state.ending) return;
  for (const [id, relic] of relicList(state)) {
    if (relic.state !== 'carried' && relic.state !== 'lost') continue;
    const holder = holderOf(state, id);
    if (relic.state === 'lost') {
      if (!holder || state.members[holder].status === 'gone') continue;
      relic.state = 'carried';
      relic.at = state.situations;
      if (relic.kept)
        state.members[holder].upgrades = {
          ...state.members[holder].upgrades,
          [id]: R().keptLevel,
        };
      continue;
    }
    const status = holder && state.members[holder].status;
    if (status === 'dead') {
      if (!freeMembers(state).length) continue;
      takeFrom(state, id, holder!);
      const member = give(state, id)!;
      announce(
        state,
        'relic-heir',
        [{ kind: 'relic', relic: id, change: 'heir', member }],
        member,
        undefined,
        { relic: id },
      );
    } else if (status === 'gone') {
      takeFrom(state, id, holder!);
      relic.state = 'lost';
      relic.at = state.situations;
      announce(state, 'relic-gone-with', [], undefined, undefined, {
        relic: id,
      });
    } else if (!holder) {
      const broken = state.lost.findLast((l) => l.item === id)?.how;
      relic.state = broken === 'broken' ? 'gone' : 'lost';
      relic.at = state.situations;
      announce(
        state,
        relic.state === 'gone' ? 'relic-gone' : 'relic-lost',
        [],
        undefined,
        undefined,
        { relic: id },
      );
    }
  }
};

/** What an earlier company left behind is met through its trace, never found by chance. */
const promised = (campaign: Campaign) =>
  campaign.arcs.flatMap((a) => a.legacy ?? []).flatMap((t) => t.relic ?? []);

/** The relic to be found: never one this campaign knows, likelier one that matters to the arc's adversary. */
const relicFor = (campaign: Campaign, state: CampaignState, key: string) => {
  const known = new Set([
    ...Object.keys(state.relics ?? {}),
    ...promised(campaign),
  ]);
  const open = [...RELICS.values()].filter((r) => !known.has(r.id));
  const villain = campaign.arcs[state.arc].villainId;
  const tied = (r: RelicData) =>
    r.fears.includes(villain) || r.wants.includes(villain);
  return open.length
    ? weightedPick(createRandom(`${key}:relic`), open, (r) =>
        tied(r) ? R().tied : 1,
      ).id
    : undefined;
};

/** Whether the company can take one in: no story under way, none still missed, someone with room. */
const canFind = (state: CampaignState) =>
  !relicList(state).some(([, r]) => isOpen(r) || r.state === 'lost') &&
  freeMembers(state).some((m) => hasRoom(state, m));

/** Each relic met makes the next one rarer. */
const rarer = (state: CampaignState) =>
  R().fade ** relicList(state).filter(([, r]) => !r.inherited).length;

/** Every place already searched makes another one less likely, whatever came of it. */
const searched = (state: CampaignState) =>
  R().tried **
  Object.keys(state.told).filter((id) => id.startsWith('relic-find-')).length;

/** The scenes about a relic, worked out once. */
let scenes: Situation[] | undefined;
const scenesWhere = (
  state: CampaignState,
  campaign: Campaign,
  asks: (
    relic: NonNullable<NonNullable<Situation['when']>['relic']>,
  ) => boolean,
) => {
  scenes ??= CAMPAIGN.situations.filter((s) => s.when?.relic);
  const rules = rulesOf(campaign, state.arc);
  return scenes.filter((s) => asks(s.when!.relic!) && inRules(s, rules));
};

type Drawn = { relic: string; scenes: Situation[]; member?: string };

/** What a relic has to tell this evening, if the draw allows it. */
const evening = (
  state: CampaignState,
  campaign: Campaign,
  key: string,
): Drawn | undefined => {
  const all = relicList(state);
  const slept = (r: RelicState) =>
    state.situations - Math.max(r.at, state.relicAt ?? 0);
  // One story at a time: the one that began first.
  const open = all.find(
    ([id, r]) => isOpen(r) && isFree(state, holderOf(state, id)),
  );
  if (open) {
    const [relic, r] = open;
    if (!happens(`${key}:piece`, slept(r), R().sleep)) return undefined;
    const early =
      r.told === 2 && createRandom(`${key}:early`).next() < R().early;
    const step = r.told >= 3 || early ? 'choice' : r.told + 1;
    return {
      relic,
      member: holderOf(state, relic),
      scenes: scenesWhere(
        state,
        campaign,
        (w) => w.id === relic && w.step === step,
      ),
    };
  }
  if (all.some(([, r]) => isOpen(r))) return undefined;
  const lost = all.find(([, r]) => r.state === 'lost');
  if (lost && happens(`${key}:seen`, slept(lost[1]), R().seen))
    return {
      relic: lost[0],
      scenes: scenesWhere(state, campaign, (w) => !!w.seen),
    };
  const chosen = all.find(([id, r]) => {
    if (r.after || r.inherited) return false;
    if (r.state === 'carried') return isFree(state, holderOf(state, id));
    return ['returned', 'destroyed', 'passed'].includes(r.state);
  });
  if (chosen && happens(`${key}:after`, slept(chosen[1]), R().after)) {
    const [relic, r] = chosen;
    const end = r.state === 'carried' ? 'kept' : r.state;
    return {
      relic,
      ...(end === 'kept' && { member: holderOf(state, relic) }),
      scenes: scenesWhere(state, campaign, (w) => w.after === end),
    };
  }
  const { find } = R();
  // The same draw at its highest chance first: when it says no there, it says no below (replays ask before each scene).
  if (
    happens(`${key}:find`, state.turn, find) &&
    canFind(state) &&
    happens(`${key}:find`, state.turn, {
      ...find,
      step: find.step * rarer(state) * searched(state),
      ceiling: find.ceiling * rarer(state) * searched(state),
    })
  ) {
    const relic = relicFor(campaign, state, key);
    if (relic)
      return {
        relic,
        scenes: scenesWhere(state, campaign, (w) => !!w.find),
      };
  }
  return undefined;
};

/**
 * Before an ordinary scene, a relic may take the evening (`${seed}:relic:${arc}:${situations}`), never right after
 * another scene beside the hunt.
 */
export const drawRelic = (state: CampaignState, campaign: Campaign) => {
  if (!hasRelics(campaign, state.arc)) return false;
  if (state.questAt !== undefined && state.situations - state.questAt <= 1)
    return false;
  const key = `${campaign.seed}:relic:${state.arc}:${state.situations}`;
  const drawn = evening(state, campaign, key);
  if (!drawn?.scenes.length) return false;
  const { relic, member } = drawn;
  const random = createRandom(`${key}:scene`);
  const situation = weightedPick(random, drawn.scenes, (s) =>
    state.told[s.id] !== undefined ? R().livedWeight : 1,
  );
  const known = state.relics?.[relic];
  if (known && situation.when!.relic!.after) known.after = true;
  if (known && situation.when!.relic!.seen) known.seen = (known.seen ?? 0) + 1;
  startSituation(
    state,
    campaign,
    situation,
    random,
    false,
    situation.scope === 'personal' ? member : undefined,
  );
  state.situation!.relic = relic;
  state.relicAt = state.situations;
  state.questAt = state.situations;
  return true;
};

/** A chest may hold one instead of its ordinary find: likelier in a rich one, rarer with each relic met. */
export const relicInLoot = (
  ctx: Context,
  size: LootSize,
): AppliedEffect | undefined => {
  const { state, campaign } = ctx;
  if (!hasRelics(campaign, state.arc) || !canFind(state)) return undefined;
  const key = `${campaign.seed}:relic:loot:${state.index}`;
  const { loot } = R();
  const value = LOOT_SIZES.indexOf(size) + 1;
  const curve = {
    ...loot,
    step: loot.step * rarer(state),
    ceiling: loot.ceiling * rarer(state),
  };
  if (!happens(key, value, curve)) return undefined;
  const relic = relicFor(campaign, state, key);
  return relic ? found(state, relic, ctx.actor) : undefined;
};

const found = (
  state: CampaignState,
  relic: string,
  actor?: string,
): AppliedEffect | undefined => {
  (state.relics ??= {})[relic] = {
    state: 'carried',
    told: 0,
    at: state.situations,
    arc: state.arc,
  };
  const member = give(state, relic, actor);
  return member ? { kind: 'relic', relic, change: 'found', member } : undefined;
};

/** What a scene's outcome does to the relic it is about. */
export const relicDeed = (
  ctx: Context,
  { relic: deed }: Extract<Effect, { relic: unknown }>,
) => {
  const { state } = ctx;
  const id = state.situation?.relic;
  if (!id || !RELICS.has(id)) return;
  const relics = (state.relics ??= {});
  const push = (member?: string) =>
    ctx.applied.push({
      kind: 'relic',
      relic: id,
      change: deed,
      ...(member && { member }),
    });
  if (deed === 'found') {
    const done = found(state, id, ctx.actor);
    if (done) ctx.applied.push(done);
    return;
  }
  if (deed === 'inherit') {
    relics[id] = {
      state: 'carried',
      told: 3,
      at: state.situations,
      arc: state.arc,
      kept: true,
      inherited: true,
    };
    push(give(state, id, ctx.actor));
    return;
  }
  const relic = relics[id];
  if (!relic) return;
  relic.at = state.situations;
  if (deed === 'back') {
    relic.state = 'carried';
    for (const l of state.lost) if (l.item === id) l.recovered = true;
    push(give(state, id, ctx.actor));
    return;
  }
  if (deed === 'letgo') {
    relic.state = 'letgo';
    for (const l of state.lost) if (l.item === id) l.recovered = true;
    push();
    return;
  }
  // The choice: what was still unknown comes out with it.
  relic.told = 3;
  const holder = holderOf(state, id);
  if (deed === 'kept') {
    relic.kept = true;
    if (holder)
      state.members[holder].upgrades = {
        ...state.members[holder].upgrades,
        [id]: R().keptLevel,
      };
    push(holder);
    return;
  }
  if (holder) takeFrom(state, id, holder);
  relic.state = deed;
  if (deed === 'passed') relic.place = state.place;
  push();
};

/** A scene of its own story has been told: the company knows a little more, whatever the dice said. */
export const relicTold = (ctx: Context, situation: Situation) => {
  const step = situation.when?.relic?.step;
  const id = ctx.state.situation?.relic;
  const relic = id && ctx.state.relics?.[id];
  if (!relic || typeof step !== 'number') return;
  relic.told = Math.max(relic.told, step);
  relic.at = ctx.state.situations;
  ctx.applied.push({ kind: 'relic', relic: id, change: 'told' });
};

/** Relics in the hands of someone in this fight, whose story the company knows a little, that the adversary knows too. */
export const relicsAtHand = (campaign: Campaign, state: CampaignState) => {
  const villain = campaign.arcs[state.arc].villainId;
  return relicList(state).flatMap(([id, r]) => {
    const data = RELICS.get(id);
    const member = holderOf(state, id);
    if (!data || r.state !== 'carried' || !r.told || !isFree(state, member))
      return [];
    return data.fears.includes(villain)
      ? [{ id, member: member!, feared: true }]
      : data.wants.includes(villain)
        ? [{ id, member: member!, feared: false }]
        : [];
  });
};

/** Whether an earlier company's relic may be met now: unknown here, no other story under way, room for it. */
export const canInherit = (state: CampaignState, relic: string | undefined) =>
  !!relic && RELICS.has(relic) && !state.relics?.[relic] && canFind(state);

/** Where a relic stands, for words. */
export const relicStatus = (
  state: CampaignState,
  id: string,
): RelicStatus | undefined => {
  const relic = state.relics?.[id];
  if (!relic) return undefined;
  if (relic.state !== 'carried') return relic.state;
  const holder = holderOf(state, id);
  if (holder && state.members[holder].status === 'captured') return 'captive';
  return relic.inherited ? 'inherited' : relic.kept ? 'kept' : 'carried';
};
