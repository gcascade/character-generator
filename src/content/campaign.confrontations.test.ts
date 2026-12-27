import { describe, expect, it } from 'vitest';
import type { Campaign, CampaignState } from '../types/campaign';
import { MANNERS } from '../types/campaign';
import {
  choose,
  isClimax,
  replay,
  situationById,
  startCampaign,
  startState,
} from './campaign';
import { adversaryAction, startDuel } from './campaignDuel';
import { chronicleOf } from './campaignChronicle';
import { facedBefore } from './campaignLair';
import { PLOT_RULES } from './campaignPlot';
import { fateLine, renderEntry } from './campaignText';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';
import { climaxCampaign } from '../../test/stubs/Campaign.stubs';

const own = CAMPAIGN.situations.filter((s) => s.villain && !s.story);
const villain = (campaign: Campaign, arc: number) =>
  CAMPAIGN.villains.find((v) => v.id === campaign.arcs[arc].villainId)!;

const ARCS = 4;

type Seen = {
  campaign: Campaign;
  state: CampaignState;
  /** The confrontation of each arc that had one. */
  fights: { arc: number; id: string; place: string; before: boolean }[];
};

const pinned = (campaign: Campaign, rules: number): Campaign => ({
  ...campaign,
  arcs: campaign.arcs.map((a) => ({ ...a, rules })),
});

/** Plays a campaign with random (seeded) choices, and keeps each arc's confrontation. */
const play = (i: number, rules = PLOT_RULES): Seen => {
  const random = createRandom(`own:${i}`);
  const company = withSeededRandom(`own:company:${i}`, () =>
    Array.from({ length: 2 + random.int(5) }, () => generateRandomCharacter()),
  );
  let campaign = pinned(startCampaign(company, `own:seed:${i}`), rules);
  let state = startState(campaign);
  state.rules = rules;
  const fights: Seen['fights'] = [];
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
        id: scene.id,
        place: state.place.kind,
        before: facedBefore(campaign, state),
      });
    const open = pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.4 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return { campaign, state, fights };
};

const played = Array.from({ length: 80 }, (_, i) => play(i));

describe('final confrontations of their own (spec 027, rules 37)', () => {
  it('gives every adversary a confrontation and a way of fighting', () => {
    for (const v of CAMPAIGN.villains) {
      // Spec 029: a finale's adversary only has the confrontation of its story.
      const scenes = (
        v.finale ? CAMPAIGN.situations.filter((s) => s.story) : own
      ).filter((s) => s.villain === v.id);
      expect(scenes.length, v.id).toBe(1);
      // Rules 38: those who had a boss fight have a confrontation like the others.
      expect(scenes[0].since, v.id).toBe(
        v.finale ? v.since : v.bossId ? 38 : 37,
      );
      expect(MANNERS, v.id).toContain(v.manner);
    }
    expect(new Set(CAMPAIGN.villains.map((v) => v.manner)).size).toBe(
      MANNERS.length,
    );
  });

  it('fights each one on its own ground, with a way in, a weakness and a chase', () => {
    for (const s of own) {
      expect(s.places, s.id).toHaveLength(1);
      const nodes = Object.values(s.nodes);
      expect(
        nodes.filter((n) => n.chase),
        s.id,
      ).toHaveLength(1);
      const openers = s.nodes.start.options.filter((o) => o.needs?.clue);
      expect(openers.map((o) => o.needs!.clue).sort(), s.id).toEqual([
        'wayIn',
        'weakness',
      ]);
      for (const o of openers) expect(o.replaces, s.id).toBeDefined();
      const lair = CAMPAIGN.villains.find((v) => v.id === s.villain)?.lair;
      if (lair) expect(s.places, s.id).toEqual([lair]);
    }
  });

  it('never tells two adversaries, or two grounds, with the same words', () => {
    for (const texts of Object.values(CAMPAIGN_TEXTS)) {
      const seen = new Map<string, string>();
      for (const s of own)
        for (const [node, t] of Object.entries(texts.situations[s.id].nodes))
          for (const text of [
            t.text,
            // The hidden way in is the option of the start, which only one of the two ever offers.
            ...Object.entries(t.outcomes)
              .filter(([option]) => node !== 'way' || option !== 'a')
              .flatMap(([, o]) => [o.success, o.failure]),
          ]) {
            expect(seen.get(text!), text).toBeUndefined();
            seen.set(text!, `${s.id}.${node}`);
          }
    }
  });

  it('names nobody in the options, which are told again as they stand', () => {
    for (const texts of Object.values(CAMPAIGN_TEXTS))
      for (const s of own)
        for (const node of Object.values(texts.situations[s.id].nodes))
          for (const label of Object.values(node.options))
            expect(label).not.toMatch(/[{}]/);
  });

  it('has words of its own for each act and fate', () => {
    for (const s of own) {
      const v = CAMPAIGN.villains.find((x) => x.id === s.villain)!;
      for (const texts of Object.values(CAMPAIGN_TEXTS)) {
        const { duel, fates } = texts.villains[v.id];
        for (const act of ['press', 'reinforce', 'lair'] as const)
          expect(duel?.[act].length, `${v.id}.${act}`).toBeGreaterThan(0);
        expect(duel?.bargain, v.id).toBeTruthy();
        expect(duel?.surrender, v.id).toBeTruthy();
        for (const fate of [
          ...v.fates!,
          'slain',
          'bargained',
          'escaped',
          'holds',
        ] as const)
          expect(fates?.[fate], `${v.id}.${fate}`).toBeTruthy();
      }
    }
  });

  it('faces an adversary in its own confrontation first, in the right kind of place', () => {
    const firsts = played.flatMap((p) =>
      p.fights.filter((f) => !f.before).map((f) => ({ ...f, p })),
    );
    expect(firsts.length).toBeGreaterThan(60);
    for (const { p, arc, id, place } of firsts) {
      const v = villain(p.campaign, arc);
      const scene = situationById(id)!;
      expect(scene.villain).toBe(v.id);
      if (scene.places) expect(scene.places, id).toContain(place);
    }
    expect(new Set(firsts.map((f) => f.id)).size).toBeGreaterThanOrEqual(12);
  });

  it('never tells the same confrontation twice in a campaign', () => {
    for (const { fights } of played) {
      const ids = fights.map((f) => f.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('faces a returning adversary elsewhere, and says that they know each other', () => {
    const again = played.flatMap((p) =>
      p.fights.filter((f) => f.before).map((f) => ({ ...f, p })),
    );
    for (const { p, id } of again) {
      expect(situationById(id)?.villain).toBeUndefined();
      expect(p.state.history.some((e) => e.announce === 'face-again')).toBe(
        true,
      );
    }
    for (const p of played)
      if (!p.fights.some((f) => f.before))
        expect(p.state.history.some((e) => e.announce === 'face-again')).toBe(
          false,
        );
  });

  it('replays exactly', () => {
    for (const { campaign, state } of played.slice(0, 15)) {
      const again = replay(campaign);
      expect(again.history.length).toBe(state.history.length);
      expect(again.arcEnds).toEqual(state.arcEnds);
      expect(again.trail).toEqual(state.trail);
    }
  });

  it('runs the chase on its own ground, and only then', () => {
    let chases = 0;
    for (const { state } of played)
      for (const e of state.history) {
        const scene = e.situationId && situationById(e.situationId);
        if (!scene || !scene.villain || e.kind !== 'situation') continue;
        const chase = !!scene.nodes[e.node ?? '']?.chase;
        expect(chase).toBe(!!e.duel?.chase);
        if (chase) chases += 1;
      }
    expect(chases).toBeGreaterThan(3);
  });

  it('ends the fight with the chase, caught or not', () => {
    for (const { state } of played)
      state.history.forEach((e, i) => {
        if (!e.duel?.chase || !e.situationId?.startsWith('own-')) return;
        const end = state.history.slice(i).find((x) => x.kind === 'arcEnd');
        const later = state.history
          .slice(i + 1, end ? state.history.indexOf(end) : undefined)
          .filter((x) => x.kind === 'situation');
        expect(later).toEqual([]);
      });
  });

  it('says nothing twice in one fight against an adversary at home', () => {
    let fights = 0;
    for (const { campaign, state } of played)
      for (let arc = 0; arc <= state.arc; arc++) {
        const entries = state.history.filter(
          (e) =>
            e.kind === 'situation' &&
            e.situationId ===
              `own-${campaign.arcs[arc].villainId.replace('villain-', '')}`,
        );
        if (entries.length < 3) continue;
        fights += 1;
        const told = entries.map((e) =>
          renderEntry(e, state, campaign, 'en', arc),
        );
        expect(new Set(told).size, told.join('\n')).toBe(told.length);
      }
    expect(fights).toBeGreaterThan(20);
  });

  it('leans each adversary its own way', () => {
    const { campaign, state } = climaxCampaign('own-tithe-taker');
    const fight = {
      ...state,
      // Rules 40: nobody gives up at the first blow, so the fight has gone on for a while.
      duel: { ...startDuel(campaign, state), exchanges: 5 },
    };
    const share = (action: string, manner: string) => {
      const target = CAMPAIGN.villains.find((v) => v.manner === manner)!;
      const arcs = campaign.arcs.map((a) => ({ ...a, villainId: target.id }));
      const at = {
        ...fight,
        situation: { ...fight.situation!, id: `own-${target.id.slice(8)}` },
      };
      let n = 0;
      for (let i = 0; i < 400; i++)
        if (
          adversaryAction(
            { ...campaign, arcs, seed: `lean-${i}` },
            at,
            at.duel,
            'success',
          ) === action
        )
          n += 1;
      return n;
    };
    expect(share('press', 'fury')).toBeGreaterThan(share('press', 'people'));
    expect(share('reinforce', 'people')).toBeGreaterThan(
      share('reinforce', 'fury'),
    );
    expect(share('bargain', 'bargain')).toBeGreaterThan(
      share('bargain', 'fury'),
    );
    expect(share('lair', 'place')).toBeGreaterThan(share('lair', 'fury'));
  });

  it('tells what became of its work, in the chronicle too', () => {
    let told = 0;
    for (const { campaign, state } of played.slice(0, 20))
      for (const end of state.arcEnds) {
        const line = fateLine(state, campaign, end.arc, 'fr');
        if (!end.fate || end.rivals) {
          expect(line).toBe('');
          continue;
        }
        if (!line) continue;
        told += 1;
        expect(line).not.toMatch(/[{}]/);
        const pages = JSON.stringify(chronicleOf(campaign, state, 'fr'));
        expect(pages).toContain(JSON.stringify(line).slice(1, -1));
      }
    expect(told).toBeGreaterThan(20);
  });
});
