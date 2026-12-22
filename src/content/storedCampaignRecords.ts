import { z } from 'zod';
import { WOUNDS, type Wound } from '../types/arena';
import {
  PLACE_KINDS,
  type Campaign,
  type CampaignState,
  type Place,
} from '../types/campaign';
import { arcOf, characterOf } from './campaign';
import { VETERAN_ARCS } from './campaignEpilogue';

/** Campaign results of saved characters (spec 018 US5, FR-018). */
export const CAMPAIGN_RECORDS_KEY = 'campaignRecords';

/** Arcs remembered as counted, so that a replay or a reload never counts twice. */
const MAX_COUNTED = 2000;

export type CampaignRecord = {
  arcs: number;
  won: number;
  /** `quest:<goalId>` (`bane:<villainId>` in older records), `veteran`, `lastStanding`. */
  titles: string[];
  /** Wound parts held at an arc's end. */
  scars: Wound[];
  /** Where they fell: the campaign's name (or its first goal), and the place. */
  fell?: { name: string; goalId: string; place: Place };
};

export type CampaignRecords = {
  records: Record<string, CampaignRecord>;
  counted: string[];
};

export const emptyCampaignRecords = (): CampaignRecords => ({
  records: {},
  counted: [],
});

const count = z.number().int().min(0).max(1_000_000).catch(0);

const recordSchema = z.object({
  arcs: count,
  won: count,
  titles: z
    .array(z.string().max(120))
    .max(100)
    .catch([])
    .transform((list) => [...new Set(list)]),
  scars: z
    .array(z.string())
    .max(10)
    .catch([])
    .transform((list) =>
      [...new Set(list)].filter((w): w is Wound =>
        (WOUNDS as readonly string[]).includes(w),
      ),
    ),
  fell: z
    .object({
      name: z.string().max(200),
      goalId: z.string().max(80),
      place: z.object({
        kind: z.enum(PLACE_KINDS as [string, ...string[]]),
        name: z.number().int().min(0).max(1000),
      }),
    })
    .optional()
    .catch(undefined),
});

const storedSchema = z.object({
  version: z.literal(1),
  records: z.record(z.string().max(220), z.unknown()),
  counted: z.array(z.string().max(300)).max(MAX_COUNTED).catch([]),
});

/** Stored records, field by field: a broken record is dropped, the others kept. */
export const parseCampaignRecords = (raw: string | null): CampaignRecords => {
  if (!raw) return emptyCampaignRecords();
  try {
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return emptyCampaignRecords();
    const records: Record<string, CampaignRecord> = {};
    for (const [id, value] of Object.entries(parsed.data.records)) {
      const record = recordSchema.safeParse(value);
      if (!record.success) continue;
      const { fell, ...rest } = record.data;
      records[id] = {
        ...rest,
        ...(fell && { fell: fell as CampaignRecord['fell'] }),
      };
    }
    return { records, counted: parsed.data.counted };
  } catch {
    return emptyCampaignRecords();
  }
};

export const saveCampaignRecords = (records: CampaignRecords) => {
  try {
    localStorage.setItem(
      CAMPAIGN_RECORDS_KEY,
      JSON.stringify({ version: 1, ...records }),
    );
  } catch {
    // Storage full or blocked: the record simply won't be kept.
  }
};

const empty = (): CampaignRecord => ({
  arcs: 0,
  won: 0,
  titles: [],
  scars: [],
});

/**
 * Adds what a campaign has lived since it was last counted (spec 018 FR-018): each arc's end once
 * (`${campaign.id}:${arc}`), the campaign's last arc when it ends without one (`:end`), and each fall (`:fell:<member>`).
 * Only saved characters (with an id) keep a record; the characters themselves are never changed.
 */
export const addCampaign = (
  current: CampaignRecords,
  campaign: Campaign,
  state: CampaignState,
): CampaignRecords => {
  const counted = new Set(current.counted);
  const added: string[] = [];
  const records = { ...current.records };
  const savedId = (member: string) => characterOf(campaign, member)?.id;
  const update = (member: string, change: (r: CampaignRecord) => void) => {
    const id = savedId(member);
    if (!id) return;
    const record = { ...(records[id] ?? empty()) };
    record.titles = [...record.titles];
    record.scars = [...record.scars];
    change(record);
    if (record.arcs >= VETERAN_ARCS && !record.titles.includes('veteran')) {
      record.titles.push('veteran');
    }
    records[id] = record;
  };
  const once = (key: string, apply: () => void) => {
    if (counted.has(key)) return;
    counted.add(key);
    added.push(key);
    apply();
  };
  for (const end of state.arcEnds) {
    once(`${campaign.id}:${end.arc}`, () => {
      for (const member of end.present) {
        update(member, (r) => {
          r.arcs += 1;
          for (const wound of end.wounds[member] ?? []) {
            if (!r.scars.includes(wound)) r.scars.push(wound);
          }
          if (end.ending !== 'victory' || !end.free.includes(member)) return;
          r.won += 1;
          const quest = `quest:${arcOf(campaign, end.arc).goalId}`;
          if (!r.titles.includes(quest)) r.titles.push(quest);
          if (end.free.length === 1 && !r.titles.includes('lastStanding')) {
            r.titles.push('lastStanding');
          }
        });
      }
    });
  }
  // The campaign is over in the middle of an arc: that arc counts for whoever was still there.
  if (state.ending && !state.arcEnds.some((e) => e.arc === state.arc)) {
    once(`${campaign.id}:end`, () => {
      for (const member of state.order) {
        if (
          !['free', 'away', 'captured'].includes(state.members[member].status)
        )
          continue;
        update(member, (r) => {
          r.arcs += 1;
        });
      }
    });
  }
  for (const [member, fall] of Object.entries(state.fallen)) {
    once(`${campaign.id}:fell:${member}`, () => {
      update(member, (r) => {
        r.fell = {
          name: campaign.name,
          goalId: arcOf(campaign, fall.arc).goalId,
          place: fall.place,
        };
      });
    });
  }
  if (!added.length) return current;
  return {
    records,
    counted: [...current.counted, ...added].slice(-MAX_COUNTED),
  };
};
