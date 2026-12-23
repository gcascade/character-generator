import { z } from 'zod';
import {
  CAST_ROLES,
  MAX_COMPANY,
  MAX_TRACES,
  MIN_COMPANY,
  PLACE_KINDS,
  TRACE_KINDS,
  type Arc,
  type PlaceKind,
  type Campaign,
  type CastMember,
  type CastRole,
  type Member,
  type Trace,
} from '../types/campaign';
import { castFor, drawArc, recruitsFor } from './campaignStart';
import { CAMPAIGN } from './data';
import { clampRules } from './campaignPlot';
import { isWorldPlace, worldPlace } from './campaignStory';
import { storedCharacterSchema } from './storedCharacter';
import { parseNpc } from './storedNpc';

export const CAMPAIGNS_KEY = 'campaigns';
/** Campaigns kept in this browser (spec 018 FR-016). */
export const MAX_CAMPAIGNS = 20;
const MAX_ARCS = 200;
// Town visits add many decisions, and a shop lists many options (stage 3).
const MAX_DECISIONS = 2000;
export const MAX_OPTIONS = 99;

const id = z.string().min(1).max(100);

const memberSchema = z.object({
  id: z.string().min(1).max(20),
  character: storedCharacterSchema,
  joinedArc: z.number().int().min(0).max(MAX_ARCS).catch(0),
  origin: z.enum(['collection', 'generated']).optional().catch(undefined),
});

const castSchema = z
  .object({
    id,
    npc: z.unknown(),
    sourceId: z.string().max(220).optional(),
    role: z.enum(CAST_ROLES as [CastRole, ...CastRole[]]),
  })
  .transform((cast): CastMember | undefined => {
    const npc = parseNpc(cast.npc);
    return npc && { ...cast, npc };
  });

/** Spec 026 stage 2: a trace of a finished campaign, dropped alone when unreadable. */
const traceSchema = z
  .object({
    id,
    kind: z.enum(TRACE_KINDS),
    tone: z.enum(['bright', 'dark']),
    campaign: id.optional().catch(undefined),
    company: z.object({
      name: z.string().trim().min(1).max(60).optional().catch(undefined),
      index: z.number().int().min(0).max(999),
    }),
    villainId: z
      .string()
      .refine((v) => CAMPAIGN.villains.some((x) => x.id === v && !x.hand)),
    goalId: z.string().refine((g) => CAMPAIGN.goals.some((x) => x.id === g)),
    place: z.object({
      kind: z.enum(PLACE_KINDS as [PlaceKind, ...PlaceKind[]]),
      name: z.number().int().min(0),
    }),
    member: storedCharacterSchema.optional(),
    relic: z.string().max(80).optional(),
  })
  .refine(({ place }) =>
    isWorldPlace(place)
      ? worldPlace(place)?.kind === place.kind
      : place.name < CAMPAIGN.places[place.kind].names,
  )
  .refine((t) => !['veteran', 'grave'].includes(t.kind) || !!t.member)
  .refine(
    (t) => t.kind !== 'relic' || CAMPAIGN.relics.some((r) => r.id === t.relic),
  )
  .transform((t): Trace => {
    const trace = { ...t, company: { ...t.company } } as Trace;
    if (!trace.campaign) delete trace.campaign;
    if (!trace.company.name) delete trace.company.name;
    if (!trace.member) delete trace.member;
    if (!trace.relic) delete trace.relic;
    return trace;
  })
  .nullable()
  .catch(null);

const arcSchema = z.object({
  villainId: z.string().max(80),
  goalId: z.string().max(80),
  placeId: z.string().max(80).optional().catch(undefined),
  cast: z
    .array(castSchema)
    .max(20)
    .transform((list) => list.filter((c): c is CastMember => !!c))
    .optional()
    .catch(undefined),
  recruits: z.array(memberSchema).max(6).optional().catch(undefined),
  legacy: z
    .array(traceSchema)
    .transform((list) =>
      list
        .filter((t): t is Trace => !!t)
        .filter((t, i, all) => all.findIndex((o) => o.id === t.id) === i)
        .slice(0, MAX_TRACES),
    )
    .optional()
    .catch(undefined),
  /** Spec 020: plot rules (integer, clamped to `0..PLOT_RULES`; anything else is dropped). */
  rules: z
    .number()
    .int()
    .min(0)
    .transform(clampRules)
    .optional()
    .catch(undefined),
});

const isoDate = z.string().max(40);

export const campaignSchema = z
  .object({
    id,
    name: z.string().max(200).catch(''),
    seed: z.string().min(1).max(40),
    createdAt: isoDate,
    playedAt: isoDate.optional().catch(undefined),
    company: z.array(memberSchema).min(MIN_COMPANY).max(MAX_COMPANY),
    partyId: z.string().max(100).optional().catch(undefined),
    arcs: z.array(arcSchema).min(1).max(MAX_ARCS),
    choices: z
      .array(
        z.array(z.number().int().min(0).max(MAX_OPTIONS)).max(MAX_DECISIONS),
      )
      .max(MAX_ARCS),
    startSeason: z.number().int().min(0).max(3).optional().catch(undefined),
    retired: z.boolean().optional().catch(undefined),
  })
  .refine((c) => new Set(c.company.map((m) => m.id)).size === c.company.length)
  .transform((campaign): Campaign => {
    // Unknown villains or goals (content changed) are drawn again from the seed.
    const arcs: Arc[] = [];
    campaign.arcs.forEach((arc, n) => {
      const drawn = drawArc(campaign.seed, n, arcs);
      const villainId = CAMPAIGN.villains.some((v) => v.id === arc.villainId)
        ? arc.villainId
        : drawn.villainId;
      const goalId = CAMPAIGN.goals.some((g) => g.id === arc.goalId)
        ? arc.goalId
        : drawn.goalId;
      const repaired: Arc = { ...arc, villainId, goalId };
      if (!repaired.placeId) delete repaired.placeId;
      if (!repaired.rules) delete repaired.rules;
      if (!repaired.legacy?.length) delete repaired.legacy;
      // Arcs from before stage 5 meet a generated cast (the same for a seed and an arc).
      repaired.cast =
        (arc.cast as CastMember[] | undefined) ?? castFor(campaign.seed, n);
      // Arcs from before stage 4 meet their generated recruit (the same for a seed and an arc).
      repaired.recruits =
        (arc.recruits as Member[] | undefined)?.map((m) => {
          const member = { ...m };
          if (!member.origin) delete member.origin;
          return member;
        }) ??
        recruitsFor(campaign.seed, n, campaign.company as Member[], arcs, []);
      arcs.push(repaired);
    });
    const result: Campaign = {
      ...campaign,
      company: campaign.company as Member[],
      arcs,
    };
    for (const key of [
      'playedAt',
      'partyId',
      'startSeason',
      'retired',
    ] as const) {
      if (result[key] === undefined) delete result[key];
    }
    return result;
  });

export type StoredCampaigns = {
  campaigns: Campaign[];
  /** Saved side characters used by campaigns (stage 5): NPC id → campaign ids. */
  npcUse: Record<string, string[]>;
};

export const EMPTY_CAMPAIGNS: StoredCampaigns = { campaigns: [], npcUse: {} };

const storedSchema = z.object({
  version: z.literal(1),
  campaigns: z.array(z.unknown()).max(MAX_CAMPAIGNS * 2),
  npcUse: z
    .record(
      z.string().max(100),
      z.array(z.string().max(100)).max(MAX_CAMPAIGNS),
    )
    .catch({}),
});

/** Stored campaigns: invalid ones are dropped, unknown content ids repaired. */
export const parseStoredCampaigns = (raw: string | null): StoredCampaigns => {
  if (!raw) return EMPTY_CAMPAIGNS;
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return EMPTY_CAMPAIGNS;
    const campaigns = parsed.data.campaigns
      .map((c) => campaignSchema.safeParse(c))
      .flatMap((r) => (r.success ? [r.data] : []))
      .slice(0, MAX_CAMPAIGNS);
    return { campaigns, npcUse: parsed.data.npcUse };
  } catch {
    return EMPTY_CAMPAIGNS;
  }
};

export const saveCampaigns = (stored: StoredCampaigns) => {
  try {
    localStorage.setItem(
      CAMPAIGNS_KEY,
      JSON.stringify({
        version: 1,
        campaigns: stored.campaigns.slice(0, MAX_CAMPAIGNS),
        npcUse: stored.npcUse,
      }),
    );
  } catch {
    // Storage full or blocked: campaigns simply won't survive a reload.
  }
};
