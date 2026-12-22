/** Spec 024 (rules 28): how the rival company's race ends, and showdowns with rivals and traitors. */
import { describe, expect, it } from 'vitest';
import {
  playedCampaign,
  rivalLairCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState, CastMember } from '../types/campaign';
import { applyEffects, castOf, choose, situationById } from './campaign';
import { startDuel } from './campaignDuel';
import { activeRival } from './campaignMarks';
import {
  castFateOf,
  castGone,
  drawLair,
  hasRivalEndings,
  roleOf,
} from './campaignRivals';
import { endLine, endTitleKey, renderEntry } from './campaignText';

const withRival = (
  state: CampaignState,
  fortune: 'ahead' | 'behind' = 'ahead',
) => {
  const copy = structuredClone(state);
  copy.marks.rivals.push({ id: 'rv-test', fortune, arc: copy.arc });
  return copy;
};

/** Plays at random-free order (first available option) until the arc ends. */
const finishArc = (campaign: Campaign, state: CampaignState) => {
  for (let guard = 0; guard < 50 && state.pending?.kind !== 'arcEnd'; guard++) {
    if (state.ending || !state.pending) break;
    const open = state.pending.options.find((o) => o.available)!;
    ({ campaign, state } = choose(campaign, state, open.index));
  }
  return { campaign, state };
};

describe('the rival company at the lair (rules 28)', () => {
  it('draws only when the rival company is ahead, and only from rules 28', () => {
    const { campaign, state } = playedCampaign();
    expect(hasRivalEndings(state)).toBe(true);
    expect(drawLair(campaign, state, false)).toBeUndefined();
    expect(
      drawLair(campaign, withRival(state, 'behind'), false),
    ).toBeUndefined();
    expect(drawLair(campaign, withRival(state), false)).toBeDefined();
    const older = playedCampaign(3, 27).state;
    expect(hasRivalEndings(older)).toBe(false);
  });

  it('gives every outcome, the rivals’ victory rarely, and "too late" more often to a company that dawdled', () => {
    const { campaign, state } = playedCampaign();
    const count = (prepared: number) => {
      const seen: Record<string, number> = {};
      for (let i = 0; i < 400; i++) {
        const copy = withRival(state);
        copy.prepared = prepared;
        const lair = drawLair({ ...campaign, seed: `lair:${i}` }, copy, false)!;
        seen[lair.outcome] = (seen[lair.outcome] ?? 0) + 1;
        if (lair.outcome === 'won')
          expect(['escaped', 'fallen']).toContain(lair.fate);
        if (lair.outcome === 'late') expect(lair.fate).toBe('fallen');
      }
      return seen;
    };
    const quick = count(0);
    const slow = count(3);
    for (const o of ['beaten', 'standoff', 'won', 'late'])
      expect(quick[o], o).toBeGreaterThan(0);
    expect(quick.won).toBeLessThan(quick.beaten);
    expect(slow.late).toBeGreaterThan(quick.late);
    // Never certain either way.
    expect(slow.beaten).toBeGreaterThan(0);
  });

  it('tells a broken rival company, out of the race, and a worn adversary', () => {
    const { campaign, state } = rivalLairCampaign('beaten');
    const rival = state.marks.rivals.at(-1)!;
    expect(rival.fortune).toBe('fallen');
    expect(activeRival(state)).toBeUndefined();
    const line = state.history.findLast(
      (e) => e.announce === 'rival-lair-beaten',
    )!;
    for (const locale of ['en', 'fr'] as const) {
      const text = String(renderEntry(line, state, campaign, locale));
      expect(text).not.toMatch(/[{}\d]/);
      expect(text.length).toBeGreaterThan(30);
    }
    // The adversary starts the duel with less resolve than it would have.
    const fresh = structuredClone(state);
    delete fresh.rivalLair;
    expect(startDuel(campaign, state).foe).toBeLessThanOrEqual(
      startDuel(campaign, fresh).foe,
    );
    expect(startDuel(campaign, state).foe).toBeGreaterThanOrEqual(1);
  }, 60_000);

  it('ends the arc when the company comes too late, at a cost, and the rivals’ fame grows', () => {
    const { campaign, state } = rivalLairCampaign('late');
    expect(state.pending?.kind).toBe('arcEnd');
    expect(state.endings[state.arc]).toBe('late');
    const rival = state.marks.rivals.at(-1)!;
    expect(rival.fame).toBeGreaterThan(0);
    const line = state.history.findLast(
      (e) => e.announce === 'rival-lair-late',
    )!;
    // A name already as low as it goes has nothing left to lose.
    expect(
      line.effects.some((e) => e.kind === 'reputation') ||
        state.reputation === -5,
    ).toBe(true);
    for (const locale of ['en', 'fr'] as const)
      expect(String(renderEntry(line, state, campaign, locale))).not.toMatch(
        /[{}\d]/,
      );
    expect(endLine(state, state.arc, 'late', 'en')).toBe('end-late');
    expect(endTitleKey(state, state.arc, 'late')).toBe('arcEnd.title.late');
    // The adversary was beaten by other hands: it never comes back.
    expect(state.arcEnds.at(-1)!.fate).toBe('fallen');
  }, 60_000);

  it('fights the rival company, not the adversary, when the rivals won: no duel, a bitter victory or the prize lost', () => {
    for (const outcome of ['won', 'fled'] as const) {
      const played = rivalLairCampaign(outcome);
      expect(played.state.situation?.id).toBe('rv-prize');
      const { campaign, state } = finishArc(played.campaign, played.state);
      expect(state.duel).toBeUndefined();
      // Told with the rival company's name, never a placeholder or a number.
      const fought = state.history.filter((e) => e.situationId === 'rv-prize');
      expect(fought.length).toBeGreaterThan(0);
      for (const e of fought)
        for (const locale of ['en', 'fr'] as const)
          expect(String(renderEntry(e, state, campaign, locale))).not.toMatch(
            /[{}\d]/,
          );
      const ending = state.endings[played.state.arc];
      expect(['bittersweet', 'forestalled']).toContain(ending);
      const end = state.arcEnds.find((e) => e.arc === played.state.arc)!;
      expect(end.rivals).toBe(true);
      expect(end.fate).toBe(outcome === 'fled' ? 'escaped' : 'fallen');
      expect(endLine(state, played.state.arc, ending, 'fr')).toBe(
        ending === 'bittersweet' ? 'end-rivals-bittersweet' : 'end-forestalled',
      );
      const rival = state.marks.rivals.findLast(
        (r) => r.id === played.state.rivalLair!.rival,
      )!;
      if (ending === 'bittersweet') expect(rival.fortune).toBe('beaten');
      else expect(rival.fame).toBeGreaterThan(0);
    }
  }, 60_000);

  it('keeps the prize fight apart from the adversary’s duel and odds', () => {
    const prize = situationById('rv-prize')!;
    expect(prize.rivalFight).toBe(true);
    expect(prize.since).toBe(28);
    expect(prize.when?.lairWon).toBe(true);
  });
});

describe('showdowns with rivals and traitors (rules 28)', () => {
  const setup = () => {
    const { campaign, state } = playedCampaign();
    const member: CastMember = castOf(campaign, state.arc)[0];
    return { campaign, state: structuredClone(state), member };
  };

  it('leaves a side character struck down for good, spared or gone, and the story done with the dead and the gone', () => {
    for (const fate of ['dead', 'gone'] as const) {
      const { campaign, state, member } = setup();
      const applied = applyEffects(state, campaign, [{ castFate: fate }], {
        cast: member.id,
      });
      expect(applied).toContainEqual({
        kind: 'castFate',
        cast: member.id,
        fate,
      });
      expect(castFateOf(state, member.id)).toBe(fate);
      expect(castGone(state, member.id)).toBe(true);
    }
    const { campaign, state, member } = setup();
    applyEffects(state, campaign, [{ castFate: 'spared' }], {
      cast: member.id,
    });
    expect(castFateOf(state, member.id)).toBe('spared');
    expect(castGone(state, member.id)).toBe(false);
  });

  it('turns some traitors into the company’s agents, and sends the others away', () => {
    const fates = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const { campaign, state, member } = setup();
      const traitor: CastMember = { ...member, role: 'traitor' };
      state.index += i;
      const [applied] = applyEffects(
        state,
        { ...campaign, arcs: campaign.arcs },
        [{ castFate: 'turned' }],
        { cast: traitor.id },
      );
      expect(applied.kind).toBe('castFate');
      const fate = castFateOf(state, traitor.id)!;
      fates.add(fate);
      expect(roleOf(state, traitor)).toBe(
        fate === 'turned' ? 'ally' : 'traitor',
      );
    }
    expect([...fates].sort()).toEqual(['gone', 'turned']);
  });

  it('asks for an unmasked traitor before a traitor’s showdown, and for a rival before a rival’s', () => {
    expect(situationById('cast-traitor-showdown')!.when).toEqual({
      cast: ['traitor'],
      unmasked: true,
    });
    for (const id of ['cast-rival-showdown-ford', 'cast-rival-showdown-camp']) {
      const s = situationById(id)!;
      expect(s.when?.cast).toEqual(['rival']);
      expect(s.since).toBe(28);
      const strike = s.nodes.start.options.find((o) => o.id === 'strike')!;
      expect(strike.clashes).toEqual(['good']);
    }
  });
});
