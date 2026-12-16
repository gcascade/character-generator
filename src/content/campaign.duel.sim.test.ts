/**
 * Duel simulations (spec 021 stage 2, SC-002, SC-003): rules-7 arcs played with random choices up to the end of their
 * confrontation. The fight lasts as long as it does, the adversary acts in most duels, every end names the
 * adversary's fate, and no victory ends with the adversary getting away.
 */
import type {
  Campaign,
  CampaignState,
  DuelAction,
  Entry,
} from '../types/campaign';
import { choose, startCampaign, startState } from './campaign';
import { DUEL_ACTIONS } from './campaignDuel';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const D = CAMPAIGN.tuning.duel;
const ARCS = 3;
// About a thousand duels: some arcs go cold before their confrontation, and some companies fall.
const CAMPAIGNS = 420;

const play = (i: number) => {
  const random = createRandom(`duel:${i}`);
  const company = withSeededRandom(`duel:company:${i}`, () =>
    Array.from({ length: 1 + random.int(6) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `duel:seed:${i}`);
  let state: CampaignState = startState(campaign);
  for (let guard = 0; guard < 900 && !state.ending && state.pending; guard++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc + 1 >= ARCS) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.4 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return { campaign, state };
};

type Fight = {
  exchanges: number;
  actions: DuelAction[];
  chases: number;
  ending?: string;
  fate?: string;
};

/** Each confrontation fought to its end: exchanges, the adversary's actions, how it ended. */
const fightsOf = (state: CampaignState): Fight[] => {
  const chunks: Entry[][] = [[]];
  for (const e of state.history) {
    chunks.at(-1)!.push(e);
    if (e.kind === 'arcEnd') chunks.push([]);
  }
  if (state.pending?.kind === 'arcEnd') chunks.push([]);
  return chunks.slice(0, -1).flatMap((entries, arc) => {
    const exchanges = entries.filter((e) => e.duel).length;
    if (!exchanges) return [];
    const end = state.arcEnds.find((a) => a.arc === arc);
    return [
      {
        exchanges,
        actions: entries
          .filter((e) => e.announce?.startsWith('duel-'))
          .map((e) => e.announce!.slice(5) as DuelAction),
        chases: entries.filter((e) => e.duel?.chase).length,
        ending: end?.ending,
        fate: end?.fate,
      },
    ];
  });
};

describe('duel simulations (spec 021 stage 2)', () => {
  const games = Array.from({ length: CAMPAIGNS }, (_, i) => play(i));
  const fights = games.flatMap(({ state }) => fightsOf(state));
  const ended = fights.filter((f) => f.ending);

  it('plays about a thousand duels', () => {
    expect(ended.length).toBeGreaterThanOrEqual(900);
  });

  it('lasts as long as the fight does (SC-002)', () => {
    const counts = ended.map((f) => f.exchanges).sort((a, b) => a - b);
    expect(counts[0]).toBeLessThanOrEqual(2);
    expect(counts.at(-1)!).toBeGreaterThanOrEqual(7);
    const most = Math.max(
      ...[...new Set(counts)].map((n) => counts.filter((c) => c === n).length),
    );
    expect(most / counts.length).toBeLessThanOrEqual(0.35);
    expect(counts.at(-1)!).toBeLessThanOrEqual(D.duelCeiling);
  });

  it('lets the adversary act in most duels, every action reached', () => {
    const acting = ended.filter((f) => f.actions.length);
    expect(acting.length / ended.length).toBeGreaterThan(0.5);
    const seen = new Set(ended.flatMap((f) => f.actions));
    for (const action of DUEL_ACTIONS) expect(seen).toContain(action);
  });

  it('names a fate at every end, never a victory with a flight (SC-003)', () => {
    for (const f of ended) {
      expect(f.fate).toBeDefined();
      if (f.ending === 'victory') expect(f.fate).not.toBe('escaped');
      if (f.ending === 'escape') expect(f.fate).toBe('escaped');
    }
    expect(ended.some((f) => f.ending === 'escape')).toBe(true);
  });

  it('reports the measured distribution', () => {
    const counts = ended.map((f) => f.exchanges).sort((a, b) => a - b);
    const q = (p: number) => counts[Math.floor(p * (counts.length - 1))];
    const share = (pick: (f: Fight) => string | undefined) =>
      Object.fromEntries(
        [...new Set(ended.map(pick))].map((k) => [
          k,
          Math.round(
            (ended.filter((f) => pick(f) === k).length / ended.length) * 100,
          ),
        ]),
      );
    const actions = ended.flatMap((f) => f.actions);
    console.info(
      JSON.stringify({
        duels: ended.length,
        exchanges: [counts[0], q(0.25), q(0.5), q(0.75), counts.at(-1)],
        acting: Math.round(
          (ended.filter((f) => f.actions.length).length / ended.length) * 100,
        ),
        actions: Object.fromEntries(
          DUEL_ACTIONS.map((a) => [
            a,
            Math.round(
              (actions.filter((x) => x === a).length / actions.length) * 100,
            ),
          ]),
        ),
        endings: share((f) => f.ending),
        fates: share((f) => `${f.ending}:${f.fate}`),
      }),
    );
    expect(counts.length).toBeGreaterThan(0);
  });

  it('moves the exchanges between grounds, never the same twice in a row (rules 20)', () => {
    let pairs = 0;
    let nodes = new Set<string>();
    let grounds = 0;
    for (const { state } of games) {
      let previous: Entry | undefined;
      for (const e of state.history) {
        const exchange = e.kind === 'situation' && e.duel?.text === 'exchange';
        if (exchange && previous && previous.situationId === e.situationId) {
          pairs++;
          expect(e.node, e.situationId).not.toBe(previous.node);
        }
        if (exchange) nodes.add(`${e.situationId}:${e.node}`);
        if (e.kind === 'arcEnd') {
          grounds = Math.max(grounds, nodes.size);
          nodes = new Set();
        }
        previous = exchange ? e : e.kind === 'situation' ? undefined : previous;
      }
    }
    expect(pairs).toBeGreaterThan(500);
    expect(grounds).toBeGreaterThanOrEqual(3);
  });
});
