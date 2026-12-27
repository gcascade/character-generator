/**
 * Spec 020 (FR-030, SC-007): campaigns played before the plot replay exactly as they were told.
 *
 * `campaigns-pre-020.json` was recorded on the engine of spec 018/019, before any plot rule
 * (`RECORD_FIXTURES=pre`); `campaigns-020-rules1.json` on the engine of stage 1, before stage 2
 * (`RECORD_FIXTURES=rules1`); `campaigns-020-rules2.json` on the engine of stage 2, before stage 3
 * (`RECORD_FIXTURES=rules2`); `campaigns-020-rules3.json` on the engine of stage 3, before stage 4
 * (`RECORD_FIXTURES=rules3`); `campaigns-020-rules4.json` on the engine of stage 4, before stage 5
 * (`RECORD_FIXTURES=rules4`, which also writes `drawArc-stage4.json`: arcs drawn with foes); `campaigns-020-rules5.json`
 * on the engine of spec 020 stage 5, before spec 021 stage 1 (`RECORD_FIXTURES=rules5`); `campaigns-021-rules6.json` on the
 * engine of spec 021 stage 1, before stage 2 (`RECORD_FIXTURES=rules6`); `campaigns-021-rules7.json` on the engine of spec
 * 021 stage 2, before stage 3 (`RECORD_FIXTURES=rules7`); `campaigns-021-rules8.json` on the engine of spec 021
 * stage 3, before graded costs (`RECORD_FIXTURES=rules8`); `campaigns-021-rules9.json` on graded costs, before stage 4
 * (`RECORD_FIXTURES=rules9`); `campaigns-021-rules10.json` on afflictions, before stage 5 (`RECORD_FIXTURES=rules10`);
 * `campaigns-021-rules11.json` on living towns, before graded thresholds (`RECORD_FIXTURES=rules11`);
 * `campaigns-021-rules12.json` on graded rules, before infiltration (`RECORD_FIXTURES=rules12`);
 * `campaigns-021-rules13.json` on infiltration, before hubs (`RECORD_FIXTURES=rules13`); `campaigns-022-rules14.json` on
 * hubs, before spec 022 (`RECORD_FIXTURES=rules14`); `campaigns-022-rules15.json` on loot, before conversations
 * (`RECORD_FIXTURES=rules15`); `campaigns-022-rules16.json` on road conversations, before town conversations
 * (`RECORD_FIXTURES=rules16`); `campaigns-022-rules17.json` on town conversations, before harsh defeats
 * (`RECORD_FIXTURES=rules17`); `campaigns-022-rules18.json` on harsh defeats, before the content pass
 * (`RECORD_FIXTURES=rules18`); `campaigns-022-rules19.json` on the content pass, before varied duel grounds
 * (`RECORD_FIXTURES=rules19`); `campaigns-022-rules20.json` on varied duel grounds, before clues that match what an
 * option does (`RECORD_FIXTURES=rules20`); `campaigns-022-rules21.json` on clues that make sense, before personal quests
 * (`RECORD_FIXTURES=rules21`); `campaigns-023-rules22.json` on personal quests, before camp conversations
 * (`RECORD_FIXTURES=rules22`); `campaigns-023-rules23.json` on camp conversations, before the council
 * (`RECORD_FIXTURES=rules23`); `campaigns-023-rules24.json` on councils, before the hidden hand
 * (`RECORD_FIXTURES=rules24`); `campaigns-023-rules25.json` on the hidden hand, before rumours that lead somewhere
 * (`RECORD_FIXTURES=rules25`); `campaigns-024-rules26.json` on rumours that lead somewhere, before story rivals
 * (`RECORD_FIXTURES=rules26`); `campaigns-024-rules27.json` on story rivals, before their endings
 * (`RECORD_FIXTURES=rules27`); `campaigns-024-rules28.json` on rival endings, before one-shot clue tricks
 * (`RECORD_FIXTURES=rules28`); `campaigns-024-rules29.json` on clue slots given back, before the rivals' sequels
 * (`RECORD_FIXTURES=rules29`); `campaigns-024-rules30.json` on the rivals' sequels, before the playtest fixes
 * (`RECORD_FIXTURES=rules30`); `campaigns-025-rules31.json` on the playtest fixes, before spec 025's variety
 * (`RECORD_FIXTURES=rules31`); `campaigns-025-rules32.json` on spec 025's variety, before the second playtest's fixes
 * (`RECORD_FIXTURES=rules32`); `campaigns-026-rules33.json` on those fixes, before spec 026's last act
 * (`RECORD_FIXTURES=rules33`); `campaigns-026-rules34.json` on the last act, before the legacy of finished campaigns
 * (`RECORD_FIXTURES=rules34`); `campaigns-026-rules35.json` on that legacy, before the third playtest's fixes
 * (`RECORD_FIXTURES=rules35`); `campaigns-027-rules36.json` on those fixes, before spec 027's confrontations
 * (`RECORD_FIXTURES=rules36`); `campaigns-027-rules37.json` on those confrontations, before what was prepared is seen
 * there (`RECORD_FIXTURES=rules37`); `campaigns-027-rules38.json` on that, before storied relics
 * (`RECORD_FIXTURES=rules38`); `campaigns-027-rules39.json` on that, before the fourth playtest
 * (`RECORD_FIXTURES=rules39`); `campaigns-028-rules40.json` on that playtest, before spec 028's written stories
 * (`RECORD_FIXTURES=rules40`); `campaigns-028-rules41.json` on the first written story, before the second
 * (`RECORD_FIXTURES=rules41`: every campaign opens on that story, then goes on with ordinary arcs; it also
 * guards rules 41 against the sleepless nights of rules 42); `campaigns-029-rules42.json` on the eighteen written
 * stories, before the grand finale (`RECORD_FIXTURES=rules42`: written stories only).
 * Record again only if that engine itself is meant to change:
 * `RECORD_FIXTURES=<set> npx vitest run src/content/campaign.compat.test.ts`.
 */
import { writeFileSync } from 'node:fs';
import type {
  Arc,
  Campaign,
  CampaignState,
  Entry,
  FoeFate,
} from '../types/campaign';
import {
  choose,
  drawArc,
  replay,
  retire,
  startCampaign,
  startState,
} from './campaign';
import { storyShare } from './campaignStoryShare';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';
import pre020 from './__fixtures__/campaigns-pre-020.json';
import rules1 from './__fixtures__/campaigns-020-rules1.json';
import rules2 from './__fixtures__/campaigns-020-rules2.json';
import rules3 from './__fixtures__/campaigns-020-rules3.json';
import rules4 from './__fixtures__/campaigns-020-rules4.json';
import rules5 from './__fixtures__/campaigns-020-rules5.json';
import rules6 from './__fixtures__/campaigns-021-rules6.json';
import rules7 from './__fixtures__/campaigns-021-rules7.json';
import rules8 from './__fixtures__/campaigns-021-rules8.json';
import rules9 from './__fixtures__/campaigns-021-rules9.json';
import rules10 from './__fixtures__/campaigns-021-rules10.json';
import rules11 from './__fixtures__/campaigns-021-rules11.json';
import rules12 from './__fixtures__/campaigns-021-rules12.json';
import rules13 from './__fixtures__/campaigns-021-rules13.json';
import rules14 from './__fixtures__/campaigns-022-rules14.json';
import rules15 from './__fixtures__/campaigns-022-rules15.json';
import rules16 from './__fixtures__/campaigns-022-rules16.json';
import rules17 from './__fixtures__/campaigns-022-rules17.json';
import rules18 from './__fixtures__/campaigns-022-rules18.json';
import rules19 from './__fixtures__/campaigns-022-rules19.json';
import rules20 from './__fixtures__/campaigns-022-rules20.json';
import rules21 from './__fixtures__/campaigns-022-rules21.json';
import rules22 from './__fixtures__/campaigns-023-rules22.json';
import rules23 from './__fixtures__/campaigns-023-rules23.json';
import rules24 from './__fixtures__/campaigns-023-rules24.json';
import rules25 from './__fixtures__/campaigns-023-rules25.json';
import rules26 from './__fixtures__/campaigns-024-rules26.json';
import rules27 from './__fixtures__/campaigns-024-rules27.json';
import rules28 from './__fixtures__/campaigns-024-rules28.json';
import rules29 from './__fixtures__/campaigns-024-rules29.json';
import rules30 from './__fixtures__/campaigns-024-rules30.json';
import rules31 from './__fixtures__/campaigns-025-rules31.json';
import rules32 from './__fixtures__/campaigns-025-rules32.json';
import rules33 from './__fixtures__/campaigns-026-rules33.json';
import rules34 from './__fixtures__/campaigns-026-rules34.json';
import rules35 from './__fixtures__/campaigns-026-rules35.json';
import rules36 from './__fixtures__/campaigns-027-rules36.json';
import rules37 from './__fixtures__/campaigns-027-rules37.json';
import rules38 from './__fixtures__/campaigns-027-rules38.json';
import rules39 from './__fixtures__/campaigns-027-rules39.json';
import rules40 from './__fixtures__/campaigns-028-rules40.json';
import rules41 from './__fixtures__/campaigns-028-rules41.json';
import rules42 from './__fixtures__/campaigns-029-rules42.json';
import drawnStage4 from './__fixtures__/drawArc-stage4.json';

type Fixture = { campaign: Campaign; arcs: string[] };

const FIXTURES = {
  pre: {
    file: 'src/content/__fixtures__/campaigns-pre-020.json',
    prefix: 'compat',
    data: pre020,
  },
  rules1: {
    file: 'src/content/__fixtures__/campaigns-020-rules1.json',
    prefix: 'rules1',
    data: rules1,
  },
  rules2: {
    file: 'src/content/__fixtures__/campaigns-020-rules2.json',
    prefix: 'rules2',
    data: rules2,
  },
  rules3: {
    file: 'src/content/__fixtures__/campaigns-020-rules3.json',
    prefix: 'rules3',
    data: rules3,
  },
  rules4: {
    file: 'src/content/__fixtures__/campaigns-020-rules4.json',
    prefix: 'rules4',
    data: rules4,
  },
  rules5: {
    file: 'src/content/__fixtures__/campaigns-020-rules5.json',
    prefix: 'rules5',
    data: rules5,
  },
  rules6: {
    file: 'src/content/__fixtures__/campaigns-021-rules6.json',
    prefix: 'rules6',
    data: rules6,
  },
  rules7: {
    file: 'src/content/__fixtures__/campaigns-021-rules7.json',
    prefix: 'rules7',
    data: rules7,
  },
  rules8: {
    file: 'src/content/__fixtures__/campaigns-021-rules8.json',
    prefix: 'rules8',
    data: rules8,
  },
  rules9: {
    file: 'src/content/__fixtures__/campaigns-021-rules9.json',
    prefix: 'rules9',
    data: rules9,
  },
  rules10: {
    file: 'src/content/__fixtures__/campaigns-021-rules10.json',
    prefix: 'rules10',
    data: rules10,
  },
  rules11: {
    file: 'src/content/__fixtures__/campaigns-021-rules11.json',
    prefix: 'rules11',
    data: rules11,
  },
  rules12: {
    file: 'src/content/__fixtures__/campaigns-021-rules12.json',
    prefix: 'rules12',
    data: rules12,
  },
  rules13: {
    file: 'src/content/__fixtures__/campaigns-021-rules13.json',
    prefix: 'rules13',
    data: rules13,
  },
  rules14: {
    file: 'src/content/__fixtures__/campaigns-022-rules14.json',
    prefix: 'rules14',
    data: rules14,
  },
  rules15: {
    file: 'src/content/__fixtures__/campaigns-022-rules15.json',
    prefix: 'rules15',
    data: rules15,
  },
  rules16: {
    file: 'src/content/__fixtures__/campaigns-022-rules16.json',
    prefix: 'rules16',
    data: rules16,
  },
  rules17: {
    file: 'src/content/__fixtures__/campaigns-022-rules17.json',
    prefix: 'rules17',
    data: rules17,
  },
  rules18: {
    file: 'src/content/__fixtures__/campaigns-022-rules18.json',
    prefix: 'rules18',
    data: rules18,
  },
  rules19: {
    file: 'src/content/__fixtures__/campaigns-022-rules19.json',
    prefix: 'rules19',
    data: rules19,
  },
  rules20: {
    file: 'src/content/__fixtures__/campaigns-022-rules20.json',
    prefix: 'rules20',
    data: rules20,
  },
  rules21: {
    file: 'src/content/__fixtures__/campaigns-022-rules21.json',
    prefix: 'rules21',
    data: rules21,
  },
  rules22: {
    file: 'src/content/__fixtures__/campaigns-023-rules22.json',
    prefix: 'rules22',
    data: rules22,
  },
  rules23: {
    file: 'src/content/__fixtures__/campaigns-023-rules23.json',
    prefix: 'rules23',
    data: rules23,
  },
  rules26: {
    file: 'src/content/__fixtures__/campaigns-024-rules26.json',
    prefix: 'rules26',
    data: rules26,
  },
  rules27: {
    file: 'src/content/__fixtures__/campaigns-024-rules27.json',
    prefix: 'rules27',
    data: rules27,
  },
  rules28: {
    file: 'src/content/__fixtures__/campaigns-024-rules28.json',
    prefix: 'rules28',
    data: rules28,
  },
  rules29: {
    file: 'src/content/__fixtures__/campaigns-024-rules29.json',
    prefix: 'rules29',
    data: rules29,
  },
  rules30: {
    file: 'src/content/__fixtures__/campaigns-024-rules30.json',
    prefix: 'rules30',
    data: rules30,
  },
  rules31: {
    file: 'src/content/__fixtures__/campaigns-025-rules31.json',
    prefix: 'rules31',
    data: rules31,
  },
  rules32: {
    file: 'src/content/__fixtures__/campaigns-025-rules32.json',
    prefix: 'rules32',
    data: rules32,
  },
  rules33: {
    file: 'src/content/__fixtures__/campaigns-026-rules33.json',
    prefix: 'rules33',
    data: rules33,
  },
  rules34: {
    file: 'src/content/__fixtures__/campaigns-026-rules34.json',
    prefix: 'rules34',
    data: rules34,
  },
  rules35: {
    file: 'src/content/__fixtures__/campaigns-026-rules35.json',
    prefix: 'rules35',
    data: rules35,
  },
  rules36: {
    file: 'src/content/__fixtures__/campaigns-027-rules36.json',
    prefix: 'rules36',
    data: rules36,
  },
  rules37: {
    file: 'src/content/__fixtures__/campaigns-027-rules37.json',
    prefix: 'rules37',
    data: rules37,
  },
  rules38: {
    file: 'src/content/__fixtures__/campaigns-027-rules38.json',
    prefix: 'rules38',
    data: rules38,
  },
  rules39: {
    file: 'src/content/__fixtures__/campaigns-027-rules39.json',
    prefix: 'rules39',
    data: rules39,
  },
  rules40: {
    file: 'src/content/__fixtures__/campaigns-028-rules40.json',
    prefix: 'rules40',
    data: rules40,
  },
  rules41: {
    file: 'src/content/__fixtures__/campaigns-028-rules41.json',
    prefix: 'rules41',
    data: rules41,
  },
  rules42: {
    file: 'src/content/__fixtures__/campaigns-029-rules42.json',
    prefix: 'rules42',
    data: rules42,
  },
  rules25: {
    file: 'src/content/__fixtures__/campaigns-023-rules25.json',
    prefix: 'rules25',
    data: rules25,
  },
  rules24: {
    file: 'src/content/__fixtures__/campaigns-023-rules24.json',
    prefix: 'rules24',
    data: rules24,
  },
} as const;

/** What an entry told: enough to see any change of draw, roll or effect. */
const told = (e: Entry) => [
  e.kind,
  e.situationId,
  e.node,
  e.option,
  e.outcome,
  e.roll,
  e.rolls,
  e.chosen,
  e.actor,
  e.other,
  e.announce,
  e.place,
  e.building,
  e.service,
  e.item,
  e.effects,
  // Stage 3 on: each scene's sky (absent before, so older digests are unchanged).
  ...(e.sky ? [e.sky] : []),
  // Stage 4 on: the adversary's move, lieutenant and sworn enemy (absent before).
  ...(e.move || e.lieutenant || e.swornBy
    ? [e.move ?? null, e.lieutenant ?? null, e.swornBy ?? null]
    : []),
];

/** FNV-1a over the JSON of each arc's entries. */
const hash = (text: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
};

const digests = (state: CampaignState) => {
  const arcs: Entry[][] = [];
  let arc = 0;
  for (const entry of state.history) {
    (arcs[arc] ??= []).push(entry);
    if (entry.kind === 'arcEnd') arc += 1;
  }
  return arcs.map((entries, n) => {
    // Stage 4 on: what became of the adversary at the arc's end (absent before).
    const fate = state.arcEnds.find((end) => end.arc === n)?.fate;
    const text = entries.map(told);
    return hash(JSON.stringify(fate ? [...text, fate] : text));
  });
};

const DRAW_FILE = 'src/content/__fixtures__/drawArc-stage4.json';

/** Arcs drawn with the adversaries' fates, as stage 4 draws a new arc. */
const drawnWithFoes = () =>
  Array.from({ length: 200 }, (_, i) => {
    const arcs: Arc[] = [];
    const foes: Record<string, FoeFate> = {};
    for (let n = 0; n < 4; n++) {
      const arc = drawArc(`foes-${i}`, n, arcs, foes);
      arcs.push(arc);
      foes[arc.villainId] = n % 2 ? 'beaten' : 'escaped';
    }
    return arcs.map((a) => `${a.villainId}|${a.goalId}`).join(',');
  });

/** A campaign of 2–4 arcs with seeded choices, sometimes retired mid-arc. */
const record = (i: number, prefix: string): Fixture => {
  const seed = `${prefix}-${i}`;
  const random = createRandom(`${seed}:pick`);
  const company = withSeededRandom(`${seed}:company`, () =>
    Array.from({ length: 1 + (i % 6) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = {
    ...startCampaign(company, seed),
    id: seed,
    createdAt: '2026-12-01T00:00:00.000Z',
  };
  let state = startState(campaign);
  const arcs = (prefix === 'compat' ? 2 : 3) + (i % 3);
  const retireAt = i % 4 === 3 ? 20 + random.int(30) : -1;
  for (let guard = 0; guard < 600 && !state.ending; guard++) {
    if (guard === retireAt) {
      ({ campaign, state } = retire(campaign, state));
      break;
    }
    const pending = state.pending!;
    if (pending.kind === 'arcEnd') {
      if (state.arc + 1 >= arcs) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const options = pending.options.filter((o) => o.available);
    const leave = options.find((o) => o.id === 'leave' || o.id === 'back');
    const picked = leave && random.next() < 0.4 ? leave : random.pick(options);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return {
    campaign: { ...campaign, playedAt: '2026-12-01T00:00:00.000Z' },
    arcs: digests(state),
  };
};

describe('campaigns played before each plot stage (spec 020)', () => {
  const recording = process.env.RECORD_FIXTURES as keyof typeof FIXTURES;
  if (recording) {
    it(`records the ${recording} fixtures`, () => {
      const { file, prefix } = FIXTURES[recording];
      if (recording === 'rules41') storyShare.first = 1;
      if (recording === 'rules42') storyShare.ordinary = false;
      const recorded = Array.from({ length: 20 }, (_, i) => record(i, prefix));
      writeFileSync(file, JSON.stringify(recorded));
      if (recording === 'rules4')
        writeFileSync(DRAW_FILE, JSON.stringify(drawnWithFoes()));
      expect(recorded).toHaveLength(20);
    });
    return;
  }

  it('draws arcs with foes as stage 4 did', () => {
    expect(drawnWithFoes()).toEqual(drawnStage4);
  });

  for (const [set, { data }] of Object.entries(FIXTURES)) {
    it.each((data as unknown as Fixture[]).map((f, i) => [i, f] as const))(
      `replays ${set} fixture %i as it was told`,
      (_, fixture) => {
        expect(digests(replay(fixture.campaign))).toEqual(fixture.arcs);
      },
    );
  }
});
