/**
 * Spec 020 (FR-030, SC-007): campaigns played before the plot replay exactly as they were told.
 *
 * The fixtures were recorded on the engine of spec 018/019, before any plot rule. To record them again (only if the
 * pre-feature engine itself is meant to change): `RECORD_FIXTURES=1 npx vitest run src/content/campaign.compat.test.ts`.
 */
import { writeFileSync } from 'node:fs';
import type { Campaign, CampaignState, Entry } from '../types/campaign';
import { choose, replay, retire, startCampaign, startState } from './campaign';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';
import fixtures from './__fixtures__/campaigns-pre-020.json';

type Fixture = { campaign: Campaign; arcs: string[] };

const FIXTURE_FILE = 'src/content/__fixtures__/campaigns-pre-020.json';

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
  return arcs.map((entries) => hash(JSON.stringify(entries.map(told))));
};

/** A campaign of 2–4 arcs with seeded choices, sometimes retired mid-arc. */
const record = (i: number): Fixture => {
  const seed = `compat-${i}`;
  const random = createRandom(`${seed}:pick`);
  const company = withSeededRandom(`${seed}:company`, () =>
    Array.from({ length: 1 + (i % 6) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = {
    ...startCampaign(company, seed),
    id: `compat-${i}`,
    createdAt: '2026-12-01T00:00:00.000Z',
  };
  let state = startState(campaign);
  const arcs = 2 + (i % 3);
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
    const picked =
      leave && random.next() < 0.4 ? leave : random.pick(options);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return {
    campaign: { ...campaign, playedAt: '2026-12-01T00:00:00.000Z' },
    arcs: digests(state),
  };
};

describe('campaigns played before the plot (spec 020)', () => {
  if (process.env.RECORD_FIXTURES) {
    it('records the fixtures', () => {
      const recorded = Array.from({ length: 20 }, (_, i) => record(i));
      writeFileSync(FIXTURE_FILE, JSON.stringify(recorded));
      expect(recorded).toHaveLength(20);
    });
    return;
  }

  it.each((fixtures as unknown as Fixture[]).map((f, i) => [i, f] as const))(
    'replays fixture %i as it was told',
    (_, fixture) => {
      expect(digests(replay(fixture.campaign))).toEqual(fixture.arcs);
    },
  );
});
