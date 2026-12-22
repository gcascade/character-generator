/** Spec 026 stage 2: the traces a finished campaign leaves, and how a later one keeps, meets, stores and shares them. */
import type { Arc, Campaign, Trace } from '../types/campaign';
import type { Character } from '../types/character';
import {
  finishedCampaign,
  retireThrough,
} from '../../test/stubs/Campaign.stubs';
import { choose, replay, startCampaign, startState } from './campaign';
import {
  legacyFoe,
  outsideLegacy,
  tracesFor,
  tracesMet,
  tracesOf,
  type Finished,
} from './campaignLegacy';
import { introOf, meetingsOf } from './campaignIntros';
import { drawArc } from './campaignStart';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';
import { decodeCampaignArc, encodeCampaignArc } from './share';
import { parseStoredCampaigns } from './storedCampaigns';

const people = (seed: string, n = 3) =>
  withSeededRandom(seed, () =>
    Array.from({ length: n }, () => generateRandomCharacter()),
  );

const trace = (over: Partial<Trace> = {}): Trace => ({
  id: 'old:0',
  kind: 'tale',
  tone: 'bright',
  campaign: 'old',
  company: { index: 3 },
  villainId: 'villain-grey-ledger',
  goalId: 'goal-barrows',
  place: { kind: 'forest', name: 1 },
  ...over,
});

const veteran = (member: Character, over: Partial<Trace> = {}) =>
  trace({ id: `old:${member.firstName}`, kind: 'veteran', member, ...over });

const arc = (over: Partial<Arc> = {}): Arc => ({
  villainId: 'villain-lantern-widow',
  goalId: 'goal-reliquary',
  ...over,
});

const seeds = Array.from({ length: 60 }, (_, i) => `keep-${i}`);
const kept = (finished: Finished[], company: Character[] = [], a = arc()) =>
  seeds.flatMap((s) => tracesFor(s, 0, finished, a, company, []));

/** A campaign that keeps traces, played with random choices until it meets one of `kind`. */
const meeting = (kind: Trace['kind'], finished: Finished[]) => {
  for (let i = 0; i < 200; i++) {
    const seed = `meet-${kind}-${i}`;
    let campaign: Campaign = {
      ...startCampaign(
        people(seed),
        seed,
        undefined,
        undefined,
        [],
        [],
        {},
        finished,
      ),
      id: seed,
    };
    if (!campaign.arcs[0].legacy?.some((t) => t.kind === kind)) continue;
    let state = startState(campaign);
    const random = createRandom(seed);
    for (let n = 0; n < 150 && state.pending; n++) {
      if (tracesMet(campaign, state).some((m) => m.trace.kind === kind))
        return { campaign, state };
      if (state.pending.kind === 'arcEnd') break;
      const open = state.pending.options.filter((o) => o.available);
      ({ campaign, state } = choose(campaign, state, random.pick(open).index));
    }
  }
  throw new Error(`no ${kind} met`);
};

describe('what a finished campaign leaves', () => {
  const { campaign, state } = finishedCampaign(40);

  it('leaves nothing while it is still played', () => {
    expect(tracesOf(campaign, { ...state, ending: undefined })).toEqual([]);
  });

  it('leaves a tale and its members, never its mastermind', () => {
    const traces = tracesOf(campaign, state);
    expect(traces.filter((t) => t.kind === 'tale')).toHaveLength(1);
    const free = state.order.filter(
      (id) => state.members[id].status === 'free',
    );
    expect(
      traces.filter((t) => t.kind === 'veteran' && t.tone === 'bright'),
    ).toHaveLength(free.length);
    for (const t of traces) {
      expect(t.campaign).toBe(campaign.id);
      expect(CAMPAIGN.villains.find((v) => v.id === t.villainId)?.hand).toBe(
        undefined,
      );
    }
  });

  it('tells the dead as graves, those who left as such, and says nothing of captives', () => {
    const [a, b, c] = state.order;
    const members = {
      ...state.members,
      [a]: { ...state.members[a], status: 'dead' as const },
      [b]: { ...state.members[b], status: 'gone' as const },
      [c]: { ...state.members[c], status: 'captured' as const },
    };
    const place = { kind: 'marsh', name: 2 } as const;
    const traces = tracesOf(campaign, {
      ...state,
      members,
      fallen: { [a]: { arc: 0, place } } as typeof state.fallen,
    });
    const who = (id: string) =>
      campaign.company.find((m) => m.id === id)!.character.firstName;
    const of = (id: string) =>
      traces.filter((t) => t.member?.firstName === who(id));
    expect(of(a)).toMatchObject([{ kind: 'grave', place }]);
    expect(of(b)).toMatchObject([{ kind: 'veteran', tone: 'dark' }]);
    expect(of(c)).toEqual([]);
  });

  it('remembers the towns that liked it or not, and an adversary only while at large', () => {
    const marks = {
      ...state.marks,
      standing: { 'town:2': 2, 'town:4': -1, 'town:5': 0 },
    };
    const villainId = campaign.arcs[0].villainId;
    const end = (fate: string) =>
      tracesOf(campaign, {
        ...state,
        marks,
        arcEnds: [{ arc: 0, ending: 'defeat', fate }] as never,
        foes: {},
      });
    const towns = end('escaped').filter((t) => t.kind === 'town');
    expect(towns.map((t) => [t.place.name, t.tone])).toEqual([
      [2, 'bright'],
      [4, 'dark'],
    ]);
    expect(end('escaped').find((t) => t.kind === 'foe')?.villainId).toBe(
      villainId,
    );
    expect(
      end('slain').some((t) => t.kind === 'foe' && t.villainId === villainId),
    ).toBe(false);
  });
});

describe('the traces an arc keeps', () => {
  const [ana, ben, cid] = people('legacy');

  it('keeps none, one or two, drawn: never always', () => {
    const finished = [
      { id: 'old', traces: [trace(), veteran(ana), veteran(ben)] },
    ];
    const counts = new Set(
      seeds.map((s) => tracesFor(s, 0, finished, arc(), [], []).length),
    );
    expect([...counts].sort()).toEqual([0, 1, 2]);
    expect(kept([])).toEqual([]);
  });

  it('never keeps someone who is in the company or may join it', () => {
    const finished = [{ id: 'old', traces: [veteran(ana), veteran(ben)] }];
    const names = (list: Trace[]) =>
      new Set(list.map((t) => t.member!.firstName));
    // The same saved character, or the same person drawn again under another id.
    expect(names(kept(finished, [{ ...ana, id: 'x' }]))).toEqual(
      new Set([ben.firstName]),
    );
    const recruit = { id: 'm9', character: ben, joinedArc: 0 };
    expect(names(kept(finished, [], arc({ recruits: [recruit] })))).toEqual(
      new Set([ana.firstName]),
    );
    expect(
      outsideLegacy([ana, cid], [arc({ legacy: [veteran(ana)] })]),
    ).toEqual([cid]);
  });

  it('does not tell again what an earlier arc kept, nor the tale of its own adversary', () => {
    const finished = [{ id: 'old', traces: [trace()] }];
    const earlier = [arc({ legacy: [trace({ id: 't0-1' })] })];
    for (const s of seeds)
      expect(tracesFor(s, 1, finished, arc(), [], earlier)).toEqual([]);
    expect(kept(finished, [], arc({ villainId: trace().villainId }))).toEqual(
      [],
    );
  });

  it('may bring back an adversary who got away, more often than chance alone, never surely', () => {
    const foe = trace({ kind: 'foe', tone: 'dark' });
    const finished = [{ id: 'old', traces: [foe] }];
    const many = Array.from({ length: 400 }, (_, i) => `foe-${i}`);
    const share = (withFoe: boolean) =>
      many.filter(
        (s) =>
          drawArc(
            s,
            0,
            [],
            {},
            withFoe ? legacyFoe(s, 0, finished, [])?.villainId : undefined,
          ).villainId === foe.villainId,
      ).length / many.length;
    expect(share(true)).toBeGreaterThan(share(false) * 1.3);
    expect(share(true)).toBeLessThan(0.4);
    expect(
      legacyFoe(many[0], 1, finished, [arc({ villainId: foe.villainId })]),
    ).toBeUndefined();
  });
});

describe('meeting a trace', () => {
  const [ana] = people('legacy');

  it('introduces a former member with their own face, name and craft', () => {
    const finished = [
      { id: 'old', traces: [veteran({ ...ana, portraitId: 'painted' })] },
    ];
    const { campaign, state } = meeting('veteran', finished);
    const met = meetingsOf(campaign, state).find((m) => m.kind === 'veteran')!;
    const intro = introOf(campaign, state, met, 'en')!;
    expect(intro.name).toContain(ana.firstName);
    expect(intro.member?.portraitId).toBe('painted');
    expect(intro.title.toLowerCase()).toContain(
      ana.characterClass.toLowerCase(),
    );
    expect(intro.trace?.campaign).toBe('old');
  });

  it('is beside the hunt: neither the turn nor the pace moves', () => {
    const { campaign, state } = meeting('tale', [
      { id: 'old', traces: [trace()] },
    ]);
    const before = { turn: state.turn, pace: structuredClone(state.pace) };
    const wait = state.pending!.options.find(
      (o) => o.available && o.chance === undefined,
    )!;
    const after = choose(campaign, state, wait.index).state;
    expect(after.turn).toBe(before.turn);
    expect(after.pace?.stale).toBe(before.pace?.stale);
    expect(after.history.at(-1)).toBeTruthy();
    expect(replay(choose(campaign, state, wait.index).campaign)).toEqual(after);
  });

  it('is told by the narrator when the adversary comes from an earlier campaign', () => {
    const foe = trace({ kind: 'foe', tone: 'dark' });
    const campaign = startCampaign(people('foe'), 'foe-told');
    const [first] = campaign.arcs;
    const state = startState({
      ...campaign,
      arcs: [
        {
          ...first,
          villainId: foe.villainId,
          legacy: [{ ...foe, id: 't0-1' }],
        },
      ],
    });
    expect(state.history.map((e) => e.announce)).toContain('legacy-foe');
    // The same arc under older rules says nothing.
    const older = startState({
      ...campaign,
      arcs: [
        {
          ...first,
          villainId: foe.villainId,
          rules: 34,
          legacy: [{ ...foe, id: 't0-1' }],
        },
      ],
    });
    expect(older.history.map((e) => e.announce)).not.toContain('legacy-foe');
  });
});

describe('keeping and sharing traces', () => {
  const [ana, ben] = people('legacy');
  const finished = [
    {
      id: 'old',
      traces: [
        veteran({ ...ana, id: 'saved', portraitId: 'painted' }),
        trace(),
      ],
    },
  ];
  const { campaign, state } = meeting('veteran', finished);
  const store = (c: unknown) =>
    parseStoredCampaigns(
      JSON.stringify({ version: 1, campaigns: [c], npcUse: {} }),
    ).campaigns[0];

  it('stores them with the arc, whatever happens to the finished campaign', () => {
    const read = store(campaign);
    expect(read.arcs[0].legacy).toEqual(campaign.arcs[0].legacy);
    expect(replay(read).history).toEqual(state.history);
  });

  it('drops an unreadable trace alone', () => {
    const [first] = campaign.arcs;
    const with_ = (legacy: unknown[]) =>
      store({ ...campaign, choices: [], arcs: [{ ...first, legacy }] }).arcs[0];
    const good = { ...trace(), id: 't0-1' };
    expect(
      with_([good, { ...good, id: 't0-2', villainId: 'villain-nobody' }])
        .legacy,
    ).toEqual([good]);
    expect(with_([{ ...good, kind: 'veteran' }]).legacy).toBeUndefined();
    expect(
      with_([{ ...good, place: { kind: 'town', name: 999 } }]).legacy,
    ).toBe(undefined);
    // The mastermind of a campaign is never one.
    const hand = CAMPAIGN.villains.find((v) => v.hand)!;
    expect(with_([{ ...good, villainId: hand.id }]).legacy).toBeUndefined();
    expect(with_([good, { ...good }]).legacy).toHaveLength(1);
  });

  it('travels in a link without saying which campaign it came from, and replays the same', async () => {
    const data = await encodeCampaignArc(campaign, 0);
    const shared = (await decodeCampaignArc(data))!;
    const [mine] = shared.campaign.arcs[0].legacy!;
    expect(mine.campaign).toBeUndefined();
    expect(mine.member?.portraitId).toBeUndefined();
    expect(mine.member?.firstName).toBe(
      campaign.arcs[0].legacy![0].member?.firstName ?? ben.firstName,
    );
    expect(
      replay(shared.campaign).history.map((e) => [e.situationId, e.trace]),
    ).toEqual(state.history.map((e) => [e.situationId, e.trace]));
  });

  it('leaves links without traces as they were', async () => {
    const plain = startCampaign(people('plain'), 'plain');
    const shared = (await decodeCampaignArc(
      await encodeCampaignArc(plain, 0),
    ))!;
    expect(shared.campaign.arcs[0]).not.toHaveProperty('legacy');
  });
});

describe('a campaign ended, then another', () => {
  it('goes from one to the next', () => {
    const first = retireThrough(
      { ...finishedCampaign(20).campaign, retired: undefined, choices: [[]] },
      startState({
        ...finishedCampaign(20).campaign,
        retired: undefined,
        choices: [[]],
      }),
    );
    const finished = [
      { id: first.campaign.id, traces: tracesOf(first.campaign, first.state) },
    ];
    const next = seeds.map((s) =>
      startCampaign(people(s), s, undefined, undefined, [], [], {}, finished),
    );
    expect(next.some((c) => c.arcs[0].legacy)).toBe(true);
    expect(next.every((c) => c.arcs[0].legacy)).toBe(false);
  });
});
