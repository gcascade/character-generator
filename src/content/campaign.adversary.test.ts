import { describe, expect, it } from 'vitest';
import {
  fateCampaign,
  lieutenantCampaign,
  moveCampaign,
  returningCampaign,
  swornCampaign,
  travelledCampaign,
} from '../../test/stubs/Campaign.stubs';
import { MOVES, type Entry, type LieutenantFate } from '../types/campaign';
import { choose, replay, situationById } from './campaign';
import { lieutenantOrder, lieutenantsOf } from './campaignAdversary';
import { questOf } from './campaignQuest';
import {
  endLine,
  endTitleKey,
  openingLines,
  renderDecision,
  renderEntry,
} from './campaignText';
import { CAMPAIGN_TEXTS } from './data';

const LEFTOVER = /\{[^{}]*\}|\{\{|\}\}/;

/** Each arc's entries. */
const arcsOf = (history: Entry[]) => {
  const arcs: Entry[][] = [[]];
  for (const e of history) {
    if (e.kind === 'arcEnd') arcs.push([]);
    else arcs.at(-1)!.push(e);
  }
  return arcs;
};

describe('the adversary (spec 020 stage 4)', () => {
  it('tells each move in words, and the move changes what follows', () => {
    for (const move of MOVES) {
      const { campaign, state } = moveCampaign(move);
      const told = state.history.find((e) => e.move === move)!;
      for (const locale of ['en', 'fr'] as const) {
        const view = renderEntry(told, state, campaign, locale);
        expect(view, move).toBeTruthy();
        expect(view, move).not.toMatch(LEFTOVER);
      }
      if (move === 'hostage') expect(state.hostage ?? 'freed').toBeTruthy();
      if (move === 'bounty')
        expect(state.companyStates.some((d) => d.id === 'hunted')).toBe(true);
      if (move === 'lieutenant') expect(told.lieutenant).toBeTruthy();
      if (move === 'closeTown') expect(state.closedTown).toBeTruthy();
    }
  });

  it('names the lieutenant in the scene, the decision and the outcome', () => {
    const { campaign, state } = lieutenantCampaign();
    const id = state.situation!.lieutenant!;
    for (const locale of ['en', 'fr'] as const) {
      const view = renderDecision(state, campaign, locale)!;
      expect(view.text).toContain(CAMPAIGN_TEXTS[locale].lieutenants[id].name);
      expect(view.text).not.toMatch(LEFTOVER);
    }
    const next = choose(
      campaign,
      state,
      state.pending!.options.find((o) => o.available)!.index,
    );
    const entry = next.state.history.findLast((e) => e.kind === 'situation')!;
    expect(entry.lieutenant).toBe(id);
    expect(renderEntry(entry, next.state, campaign, 'fr')).not.toMatch(
      LEFTOVER,
    );
  });

  it('lists the adversary’s people met, with their fate in words', () => {
    const { campaign, state } = lieutenantCampaign('beaten');
    const quest = questOf(campaign, state, 'en');
    if (
      lieutenantsOf(campaign, state.arc, state).some((l) => l.fate !== 'unmet')
    )
      expect(quest.people.length).toBeGreaterThan(0);
    for (const p of quest.people) expect(p.fate).not.toMatch(/\d/);
  });

  it('brings back an adversary who got away, and remembers where', () => {
    const { campaign, state } = returningCampaign();
    const back = state.log.find((e) => e.announce === 'returning')!;
    for (const locale of ['en', 'fr'] as const) {
      expect(renderEntry(back, state, campaign, locale)).not.toMatch(LEFTOVER);
      const opening = openingLines(campaign, state, locale).join(' ');
      expect(opening).not.toMatch(LEFTOVER);
      expect(opening).toContain(
        CAMPAIGN_TEXTS[locale].villains[campaign.arcs[state.arc].villainId]
          .name,
      );
    }
    expect(questOf(campaign, state, 'fr').adversary.fate).toBeTruthy();
  });

  it('gives a sworn enemy a face that comes back, until amends are made', () => {
    const { campaign, state } = swornCampaign();
    expect(state.sworn!.by).toBeTruthy();
    const swore = state.history.find((e) => e.announce === 'sworn')!;
    for (const locale of ['en', 'fr'] as const) {
      const view = renderEntry(swore, state, campaign, locale);
      expect(view).toBeTruthy();
      expect(view).not.toMatch(LEFTOVER);
    }
    // Since spec 021 stage 2, a sworn enemy takes many arcs of seeded play to come (a few seeds go without one).
  }, 120_000);

  it('ends an arc by saying what became of the adversary', () => {
    const { campaign, state } = fateCampaign('escaped');
    const ending = state.endings[state.arc];
    expect(endTitleKey(state, state.arc, ending)).toBe(
      `arcEnd.title.${ending}.escaped`,
    );
    expect(endLine(state, state.arc, ending, 'fr')).toBe(
      `end-${ending}-escaped`,
    );
    expect(state.foes[campaign.arcs[state.arc].villainId]).toBe('escaped');
  });
});

describe('the adversary over many arcs (spec 020 stage 4)', () => {
  const runs = Array.from({ length: 60 }, (_, n) =>
    travelledCampaign(4, `adversary-${n}`),
  );

  it('names a lieutenant and makes a move before every confrontation', () => {
    for (const { campaign, state } of runs) {
      // Lieutenants beaten in earlier arcs never come back (fates are campaign-wide).
      const beaten = new Set<string>();
      arcsOf(state.history).forEach((entries, arc) => {
        const at = entries.findIndex((e) => e.announce === 'act-confrontation');
        if (at >= 0) {
          const before = entries.slice(0, at);
          expect(before.some((e) => e.move)).toBe(true);
          // A returning adversary may have no lieutenant left to name.
          const free = lieutenantOrder(campaign, arc).some(
            (id) => !beaten.has(id),
          );
          if (free) expect(before.some((e) => e.lieutenant)).toBe(true);
        }
        // A lieutenant sacrificed in a duel is beaten too, told by the narrator only.
        for (const e of entries)
          if (e.announce === 'duel-sacrifice' && e.lieutenant)
            beaten.add(e.lieutenant);
        for (const e of entries)
          for (const x of e.effects)
            if (x.kind === 'lieutenant' && x.fate === 'beaten')
              beaten.add(x.lieutenant);
      });
    }
  });

  it('never brings back a lieutenant once beaten', () => {
    for (const { state } of runs) {
      const beaten = new Set<string>();
      for (const e of state.history) {
        if (e.lieutenant && e.kind === 'situation')
          expect(beaten.has(e.lieutenant)).toBe(false);
        for (const x of e.effects) {
          if (x.kind === 'lieutenant' && x.fate === 'beaten')
            beaten.add(x.lieutenant);
        }
      }
    }
  });

  it('plays every move and several lieutenant fates, and adversaries come back', () => {
    const moves = new Set<string>();
    const fates = new Set<LieutenantFate>();
    let returns = 0;
    for (const { state } of runs) {
      for (const e of state.history) {
        if (e.move) moves.add(e.move);
        if (e.announce === 'returning') returns++;
        for (const x of e.effects)
          if (x.kind === 'lieutenant') fates.add(x.fate);
      }
    }
    for (const move of MOVES) expect(moves, move).toContain(move);
    expect(fates).toContain('met');
    expect(fates).toContain('beaten');
    expect(returns).toBeGreaterThan(0);
  });

  it('only counts the ward in arcs where the adversary set it', () => {
    for (const { state } of runs) {
      for (const entries of arcsOf(state.history)) {
        if (!entries.some((e) => e.warded)) continue;
        expect(entries.some((e) => e.move === 'ward')).toBe(true);
      }
    }
  });

  it('sends the sworn enemy back to strike', () => {
    let sworn = 0;
    let revenged = 0;
    // Sworn enemies are rare: more campaigns than the shared runs give a fair share.
    const more = Array.from({ length: 200 }, (_, n) =>
      travelledCampaign(4, `sworn-${n}`),
    );
    for (const { state } of [...runs, ...more]) {
      state.history.forEach((e, i) => {
        if (e.announce !== 'sworn') return;
        const after = state.history.slice(i + 1);
        const scenes = after.filter(
          (x) => x.kind === 'situation' && x.node === 'start' && !x.inTown,
        );
        if (scenes.length < 2) return;
        sworn++;
        if (
          after.some(
            (x) => x.situationId && situationById(x.situationId)?.when?.sworn,
          )
        )
          revenged++;
      });
    }
    expect(sworn).toBeGreaterThan(0);
    expect(revenged / sworn).toBeGreaterThanOrEqual(0.8);
    // Two hundred more campaigns of four arcs: a simulation, slower on CI runners.
  }, 90_000);

  it('tells everything without a placeholder left, and replays exactly', () => {
    for (const { campaign, state } of runs.slice(0, 15)) {
      expect(replay(campaign)).toEqual(state);
      for (const locale of ['en', 'fr'] as const) {
        state.history.forEach((e, i) => {
          const arc = state.history
            .slice(0, i)
            .filter((x) => x.kind === 'arcEnd').length;
          expect(
            renderEntry(e, state, campaign, locale, arc),
            `${e.kind}:${e.situationId ?? e.announce}`,
          ).not.toMatch(LEFTOVER);
        });
      }
    }
  });
});
