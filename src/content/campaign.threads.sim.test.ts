/**
 * Personal quest simulations (spec 023 stage 1, SC-001): campaigns of four arcs on the current rules played with
 * random choices. Most members' quests surface, some end (seen through, betrayed or left), none on a fixed count.
 */
import { describe, expect, it } from 'vitest';
import type { Campaign, CampaignState, Entry } from '../types/campaign';
import { choose, startCampaign, startState } from './campaign';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const ARCS = 4;
const CAMPAIGNS = 150;

const play = (i: number) => {
  const random = createRandom(`threads:${i}`);
  const company = withSeededRandom(`threads:company:${i}`, () =>
    Array.from({ length: 1 + random.int(6) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `threads:seed:${i}`);
  let state: CampaignState = startState(campaign);
  for (let guard = 0; guard < 1500 && !state.ending && state.pending; guard++) {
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

const runs = Array.from({ length: CAMPAIGNS }, (_, i) => play(i));

describe('personal quest simulations (spec 023 stage 1)', () => {
  it('surfaces most quests and ends some over four arcs (SC-001)', () => {
    // Measured over these 150 campaigns: 97% of quests surface, 32% end (some seen through, some betrayed, some
    // left), about one scene in five is a member's own, and the hunt's scenes and clues are as before.
    let members = 0;
    let surfaced = 0;
    let ended = 0;
    const scenes = new Map<number, number>();
    for (const { state } of runs) {
      if (state.arc < ARCS - 1) continue;
      for (const [id, thread] of Object.entries(state.threads ?? {})) {
        // Members who joined late had less time; count those there from the first arc.
        if (thread.arc > 0 || !state.members[id]) continue;
        members++;
        if (thread.state !== 'dormant') surfaced++;
        if (thread.ended !== undefined) ended++;
        const n = state.history.filter(
          (e) => e.quest?.member === id && e.kind === 'situation',
        ).length;
        if (thread.ended !== undefined) scenes.set(n, (scenes.get(n) ?? 0) + 1);
      }
    }
    const told = (filter: (e: Entry) => boolean) =>
      runs.reduce(
        (n, { state }) =>
          n +
          state.history.filter((e) => e.kind === 'situation' && filter(e))
            .length,
        0,
      );
    const share = told((e) => !!e.quest) / told(() => true);
    expect(members).toBeGreaterThanOrEqual(150);
    expect(surfaced / members).toBeGreaterThanOrEqual(0.8);
    expect(ended / members).toBeGreaterThanOrEqual(0.3);
    // A member's own scenes are an aside: they never crowd out the hunt.
    expect(share).toBeGreaterThan(0.1);
    expect(share).toBeLessThan(0.3);
    // No fixed count: quests that ended took different numbers of scenes.
    expect(scenes.size).toBeGreaterThanOrEqual(3);
  });
});
