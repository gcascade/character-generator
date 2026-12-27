import { describe, expect, it } from 'vitest';
import type { Campaign, CampaignState, Entry } from '../types/campaign';
import { Occupations } from '../types/npc';
import {
  castMember,
  castOf,
  choose,
  isClimax,
  replay,
  situationById,
  startCampaign,
  startState,
} from './campaign';
import { lieutenantsOf } from './campaignAdversary';
import { chronicleOf } from './campaignChronicle';
import { clueModifiers, foundOfKind } from './campaignClues';
import { startDuel } from './campaignDuel';
import { isHiddenRival } from './campaignRivals';
import { PLOT_RULES } from './campaignPlot';
import { openingNode, stepIn, tellLieutenants } from './campaignPrepared';
import { preparedLine, renderEntry } from './campaignText';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';
import { climaxCampaign, knowing } from '../../test/stubs/Campaign.stubs';

const own = CAMPAIGN.situations.filter((s) => s.villain);
const ARCS = 4;

const pinned = (campaign: Campaign, rules: number): Campaign => ({
  ...campaign,
  arcs: campaign.arcs.map((a) => ({ ...a, rules })),
});

type Told = {
  entry: Entry;
  arc: number;
  /** The campaign as it was before the choice that told it. */
  before: CampaignState;
};
type Played = {
  campaign: Campaign;
  state: CampaignState;
  told: Told[];
  /** Each confrontation: its arc and the node it opened on. */
  fights: { arc: number; node: string; way: boolean }[];
};

const play = (i: number, rules = PLOT_RULES): Played => {
  const random = createRandom(`prepared:${i}`);
  const company = withSeededRandom(`prepared:company:${i}`, () =>
    Array.from({ length: 2 + random.int(5) }, () => generateRandomCharacter()),
  );
  let campaign = pinned(startCampaign(company, `prepared:seed:${i}`), rules);
  let state = startState(campaign);
  state.rules = rules;
  const told: { at: number; arc: number; before: CampaignState }[] = [];
  const fights: Played['fights'] = [];
  for (let guard = 0; guard < 1500 && !state.ending; guard++) {
    const { pending } = state;
    if (!pending) break;
    if (pending.kind === 'arcEnd') {
      if (state.arc + 1 >= ARCS) break;
      ({ campaign, state } = choose(campaign, state, 0));
      campaign = pinned(campaign, rules);
      state.rules = rules;
      continue;
    }
    const scene = state.situation && situationById(state.situation.id);
    if (
      pending.kind === 'situation' &&
      scene &&
      isClimax(scene) &&
      !scene.rivalFight &&
      fights.at(-1)?.arc !== state.arc
    )
      fights.push({
        arc: state.arc,
        node: state.situation!.node,
        way: !!scene.nodes.way && !!foundOfKind(campaign, state, 'wayIn'),
      });
    const open = pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.4 ? leave : random.pick(open);
    const before = state;
    ({ campaign, state } = choose(campaign, state, picked.index));
    state.history.forEach((entry, at) => {
      if (at >= before.history.length && entry.prepared)
        told.push({ at, arc: before.arc, before });
    });
  }
  return {
    campaign,
    state,
    // The entries of the last state: texts look them up in its history.
    told: told.map(({ at, ...t }) => ({ ...t, entry: state.history[at] })),
    fights,
  };
};

const played = Array.from({ length: 80 }, (_, i) => play(i));

describe('what was prepared is seen there (spec 027 stage 2, rules 38)', () => {
  it('opens on the hidden way when the company knows it, and only then', () => {
    let hidden = 0;
    for (const { fights } of played)
      for (const f of fights) {
        expect(f.node === 'way').toBe(f.way);
        if (f.way) hidden += 1;
      }
    expect(hidden).toBeGreaterThan(10);
    const { campaign, state } = climaxCampaign('own-tithe-taker');
    const older = pinned(campaign, 37);
    expect(openingNode(older, state, 'own-tithe-taker')).toBeUndefined();
  });

  it('gives every adversary a hidden arrival, as large as the ordinary one', () => {
    for (const s of own) {
      const { way, start } = s.nodes;
      expect(way?.way, s.id).toBe(true);
      expect(way.options.length, s.id).toBeGreaterThanOrEqual(2);
      expect(
        way.options.every((o) => !o.needs && o.relies?.includes('wayIn')),
        s.id,
      ).toBe(true);
      expect(start.options.some((o) => o.needs?.clue === 'wayIn')).toBe(true);
    }
  });

  it('has a line for the insider of every adversary who has one', () => {
    for (const texts of Object.values(CAMPAIGN_TEXTS))
      for (const v of CAMPAIGN.villains) {
        // Spec 029: a finale's own people step in, never the shared insider.
        if (v.finale) {
          const story = CAMPAIGN.stories.find((s) => s.villain === v.id)!;
          expect(Object.keys(texts.stories[story.id].stepIns)).not.toEqual([]);
          continue;
        }
        const clue = `clue-${v.id.replace('villain-', '')}-insideAlly`;
        expect(!!texts.villains[v.id].inside, v.id).toBe(clue in texts.clues!);
      }
  });

  it('has lines for every trade, grudge and risk, in both languages', () => {
    for (const { prepared } of Object.values(CAMPAIGN_TEXTS)) {
      for (const trade of Object.values(Occupations))
        expect(prepared.trades[trade]?.length, trade).toBeGreaterThan(1);
      for (const list of [
        ...Object.values(prepared.grudge),
        ...Object.values(prepared.risk),
        prepared.beaten,
        prepared.escaped,
        prepared.present,
        prepared.spared,
        prepared.favour,
        prepared.debt,
        prepared.sworn,
        prepared.townHelp,
        prepared.townHarm,
      ])
        expect(new Set(list).size).toBe(list.length);
    }
  });

  it('shows something of what came before in two confrontations out of three', () => {
    let fights = 0;
    let shown = 0;
    for (const p of played)
      for (const f of p.fights) {
        fights += 1;
        if (f.way || p.told.some((t) => t.arc === f.arc)) shown += 1;
      }
    expect(fights).toBeGreaterThan(150);
    expect(shown / fights).toBeGreaterThan(2 / 3);
  });

  it('only says what happened in this campaign', () => {
    const kinds = new Set<string>();
    for (const { campaign, state, told } of played)
      for (const { entry, before } of told) {
        const { id, grudge } = entry.prepared!;
        kinds.add(id);
        if (entry.lieutenant) {
          const lt = lieutenantsOf(campaign, before.arc, before).find(
            (l) => l.id === entry.lieutenant,
          );
          const fate = { beaten: 'beaten', escaped: 'escaped', present: 'met' };
          expect(lt?.fate).toBe(id === 'spared' ? id : fate[id as 'beaten']);
        }
        if (id === 'inside')
          expect(foundOfKind(campaign, before, 'insideAlly')).toBeTruthy();
        if (id === 'favour')
          expect(
            before.marks.favours.some(
              (f) => f.who === entry.creditor && f.way === 'owed' && !f.used,
            ),
          ).toBe(true);
        if (id === 'debt')
          expect(
            before.marks.debts.some(
              (d) => d.creditor === entry.creditor && d.state === 'broken',
            ),
          ).toBe(true);
        if (id === 'sworn') expect(before.sworn?.by).toBe(entry.swornBy);
        if (id === 'townHelp' || id === 'townHarm')
          expect(before.lairTown?.place).toEqual(entry.place);
        if (entry.cast) {
          expect(before.lastSeen[entry.cast]).toBeDefined();
          expect(before.hostage).not.toBe(entry.cast);
        }
        if (id === 'grudge') expect(grudge).toBeTruthy();
        for (const locale of ['en', 'fr'] as const) {
          const line = preparedLine(entry, state, campaign, before.arc, locale);
          expect(line).not.toMatch(/[{}\d]|undefined/);
          expect(line.length).toBeGreaterThan(40);
        }
      }
    expect(kinds.size).toBeGreaterThanOrEqual(10);
  });

  it('never gives away a traitor or a rival the company has not seen through', () => {
    for (const { campaign, told } of played)
      for (const { entry, before } of told) {
        const cast = entry.cast && castMember(campaign, entry.cast);
        if (!cast) continue;
        if (cast.role === 'traitor')
          expect(before.revealed).toContain(`cast:${cast.id}`);
        expect(isHiddenRival(before, cast)).toBe(false);
      }
  });

  it('tells each kind once in a fight, and each person once', () => {
    for (const { told } of played) {
      const byArc = new Map<number, Entry[]>();
      for (const t of told)
        byArc.set(t.arc, [...(byArc.get(t.arc) ?? []), t.entry]);
      for (const entries of byArc.values()) {
        const ids = entries.map((e) => e.prepared!.id);
        expect(new Set(ids).size).toBe(ids.length);
        const people = entries.flatMap((e) => e.cast ?? e.lieutenant ?? []);
        expect(new Set(people).size).toBe(people.length);
      }
    }
  });

  it('stays silent when nothing was prepared, and in older arcs', () => {
    const { campaign, state } = climaxCampaign('own-tithe-taker');
    const bare: CampaignState = {
      ...state,
      clues: [],
      lieutenants: {},
      lastSeen: {},
      sworn: undefined,
      lairTown: undefined,
      marks: { ...state.marks, debts: [], favours: [] },
      history: [],
      log: [],
    };
    for (let i = 0; i < 40; i++) {
      const c = { ...campaign, seed: `bare-${i}` };
      const at = { ...bare, duel: startDuel(c, bare), history: [], log: [] };
      tellLieutenants(at, c);
      expect(stepIn(at, c)).toBe(false);
      expect(at.history).toEqual([]);
    }
    for (let i = 0; i < 8; i++) {
      const old = play(i, 37);
      expect(old.told).toEqual([]);
      expect(old.fights.every((f) => f.node !== 'way')).toBe(true);
    }
  });

  it('helps or harms, without ever ending the fight', () => {
    const { campaign, state } = climaxCampaign('own-tithe-taker');
    const friend = castOf(campaign, state.arc).find((c) => c.role === 'ally')!;
    let helped = 0;
    let harmed = 0;
    for (const attitude of [3, -3])
      for (let i = 0; i < 40; i++) {
        const c = { ...campaign, seed: `step-${i}` };
        const at: CampaignState = {
          ...structuredClone(state),
          lastSeen: { [friend.id]: 1 },
          attitudes: { [friend.id]: attitude },
          hostage: undefined,
          sworn: undefined,
          lairTown: undefined,
          lieutenants: {},
        };
        at.clues = [];
        at.marks.debts = [];
        at.marks.favours = [];
        at.duel = { ...startDuel(c, at), foe: 1, company: 1 };
        if (!stepIn(at, c)) continue;
        expect(at.duel.foe).toBe(1);
        expect(at.duel.company).toBe(1);
        const id = at.history.at(-1)?.prepared?.id;
        if (attitude > 0) {
          expect(id).toBe('friend');
          helped += 1;
        } else {
          expect(id).toBe('grudge');
          harmed += 1;
        }
      }
    expect(helped).toBeGreaterThan(5);
    expect(harmed).toBeGreaterThan(5);
  });

  it('replaces the hidden help of the same clue instead of adding to it', () => {
    const climax = climaxCampaign('own-tithe-taker');
    const { campaign } = climax;
    const state = knowing(campaign, climax.state);
    const option = own
      .find((s) => s.id === 'own-tithe-taker')!
      .nodes.hall.options.find((o) => o.relies?.includes('insideAlly'))!;
    const counts = (s: CampaignState) =>
      clueModifiers(campaign, s, option, true).some(
        (m) => m.source === 'clue:insideAlly',
      );
    const duel = startDuel(campaign, state);
    expect(counts({ ...state, duel })).toBe(true);
    expect(counts({ ...state, duel: { ...duel, prepared: ['inside'] } })).toBe(
      false,
    );
  });

  it('is told in the chronicle, and replays exactly', () => {
    let lines = 0;
    for (const { campaign, state, told } of played.slice(0, 15)) {
      const again = replay(campaign);
      expect(again.history).toEqual(state.history);
      const pages = JSON.stringify(chronicleOf(campaign, state, 'fr'));
      for (const { entry, arc } of told) {
        lines += 1;
        const view = renderEntry(entry, state, campaign, 'fr', arc);
        expect(pages).toContain(JSON.stringify(view).slice(1, -1));
      }
    }
    expect(lines).toBeGreaterThan(10);
  });

  it('never says the same line twice in a campaign while others are left', () => {
    for (const { campaign, state, told } of played) {
      const lines = told
        .filter((t) =>
          ['beaten', 'escaped', 'present'].includes(t.entry.prepared!.id),
        )
        .map((t) => preparedLine(t.entry, state, campaign, t.arc, 'en'));
      expect(new Set(lines).size).toBe(lines.length);
    }
  });
});
