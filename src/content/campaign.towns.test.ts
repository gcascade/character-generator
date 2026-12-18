import { describe, expect, it } from 'vitest';
import {
  livingTownCampaign,
  streetCampaign,
  streetPlayed,
} from '../../test/stubs/Campaign.stubs';
import { choose, townDecision } from './campaign';
import { renderDecision, renderEntry } from './campaignText';
import { factionKey, rulerHere } from './campaignTowns';
import { CAMPAIGN } from './data';
import { createRandom } from './random';
import { startState } from './campaign';
import type { Campaign, CampaignState } from '../types/campaign';

/* Spec 021 stage 5: living towns in play (districts, refusals, street scenes, greetings). */

describe('living towns in play', () => {
  it('lists the buildings by district in arcs from rules 11 only', () => {
    const { campaign, state } = livingTownCampaign();
    const options = state.pending!.options.filter((o) => o.building);
    expect(options.every((o) => o.district)).toBe(true);
    // Grouped: a district never comes back once left.
    const seen: string[] = [];
    for (const o of options) {
      if (seen.at(-1) !== o.district) {
        expect(seen).not.toContain(o.district);
        seen.push(o.district!);
      }
    }
    const older: Campaign = {
      ...campaign,
      arcs: campaign.arcs.map((a) => ({ ...a, rules: 10 })),
    };
    const plain = townDecision(state, older).options.filter((o) => o.building);
    expect(plain.some((o) => o.district)).toBe(false);
  });

  it('shuts a building its faction holds when that faction hates the company (rules < 12)', () => {
    const { campaign, state } = livingTownCampaign(1, {
      [factionKey('lantern-guild')]: -2,
    });
    delete state.graded;
    state.pending = townDecision(state, campaign);
    const hall = state.pending!.options.find((o) => o.building === 'guildHall');
    expect(hall).toMatchObject({ available: false, reason: 'faction' });
  });

  it('tells every street scene with its people named, in both languages', () => {
    for (const id of CAMPAIGN.streets) {
      // A seed where someone rules, for the scenes that name the ruler.
      let found: { campaign: Campaign; state: CampaignState } | undefined;
      for (let n = 0; n < 40 && !found; n++) {
        const played = streetCampaign(id);
        const seeded = { ...played.campaign, seed: `street${n}` };
        if (rulerHere(seeded, played.state)) {
          found = streetCampaign(id);
          found.campaign = seeded;
          found.state.situation!.ruler = `ruler:town:1:0`;
        }
      }
      for (const locale of ['en', 'fr'] as const) {
        const rendered = renderDecision(found!.state, found!.campaign, locale)!;
        expect(rendered.text, `${id} ${locale}`).not.toMatch(/[{}]/);
        for (const o of rendered.options) {
          expect(o.label, `${id} ${locale}`).not.toMatch(/[{}]/);
        }
      }
    }
  });

  it('plays a street scene on entering a town, then goes back to the town', () => {
    let { campaign, state } = streetPlayed();
    expect(state.situation?.inTown).toBe(true);
    const scenes = state.pace?.scenes ?? 0;
    const street = state.situation!.id;
    const option = state.pending!.options.find((o) => o.available)!;
    ({ campaign, state } = choose(campaign, state, option.index));
    // A street conversation goes on until someone leaves it.
    for (
      let n = 0;
      n < 6 &&
      state.pending?.kind === 'situation' &&
      state.situation?.id === street;
      n++
    ) {
      const leave =
        state.pending.options.find(
          (o) => o.available && o.id.endsWith('-leave'),
        ) ?? state.pending.options.find((o) => o.available)!;
      ({ campaign, state } = choose(campaign, state, leave.index));
    }
    // A toll or a night may come between; otherwise the town is back.
    if (state.pending?.kind === 'toll') {
      ({ campaign, state } = choose(campaign, state, 1));
    }
    expect(['town', 'recruit']).toContain(state.pending?.kind);
    expect(state.pace!.scenes).toBe(scenes + 1);
    const entry = state.log.findLast((e) => e.kind === 'situation')!;
    for (const locale of ['en', 'fr'] as const) {
      expect(renderEntry(entry, state, campaign, locale)).not.toMatch(/[{}]/);
    }
  }, 60_000);

  it('greets kin on reaching a town of their people', () => {
    let greeted: CampaignState | undefined;
    let greetedIn: Campaign | undefined;
    for (let n = 0; n < 30 && !greeted; n++) {
      const { campaign } = livingTownCampaign();
      let state = startState({ ...campaign, seed: `greet${n}` });
      let c: Campaign = { ...campaign, seed: `greet${n}` };
      const random = createRandom(`greet${n}:choices`);
      for (let i = 0; i < 300 && state.pending && !state.ending; i++) {
        if (state.history.some((e) => e.announce === 'town-kin')) {
          greeted = state;
          greetedIn = c;
          break;
        }
        const open = state.pending.options.filter((o) => o.available);
        const leave = open.find((o) => o.service === 'leave');
        const pick =
          state.pending.kind === 'arcEnd'
            ? 0
            : (leave ?? random.pick(open)).index;
        ({ campaign: c, state } = choose(c, state, pick));
      }
    }
    expect(greeted).toBeDefined();
    const entry = greeted!.history.find((e) => e.announce === 'town-kin')!;
    expect(entry.member).toBeTruthy();
    for (const locale of ['en', 'fr'] as const) {
      const view = renderEntry(entry, greeted!, greetedIn!, locale);
      expect(view).toBeTruthy();
      expect(view).not.toMatch(/[{}]/);
    }
  }, 120_000);
});
