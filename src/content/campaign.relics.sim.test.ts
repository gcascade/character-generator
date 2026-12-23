/** Spec 027 stage 3: how often relics come up over whole campaigns, and that one story is told at a time. */
import { choose, situationById, startCampaign, startState } from './campaign';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const CAMPAIGNS = 80;

describe('storied relics over many campaigns (spec 027 stage 3)', () => {
  it('meets one in most long campaigns, in few scenes, and one story at a time', () => {
    let long = 0;
    let met = 0;
    let scenes = 0;
    let told = 0;
    for (let i = 0; i < CAMPAIGNS; i++) {
      const random = createRandom(`relics:${i}`);
      const company = withSeededRandom(`relics:company:${i}`, () =>
        Array.from({ length: 4 }, () => generateRandomCharacter()),
      );
      let campaign = startCampaign(company, `relics:seed:${i}`);
      let state = startState(campaign);
      for (let n = 0; n < 1000 && state.pending && !state.ending; n++) {
        if (state.pending.kind === 'arcEnd') {
          if (state.arc >= 3) break;
          ({ campaign, state } = choose(campaign, state, 0));
          continue;
        }
        const open = state.pending.options.filter((o) => o.available);
        const leave = open.find(
          (o) => o.service === 'leave' || o.service === 'back',
        );
        const option = leave && random.next() < 0.4 ? leave : random.pick(open);
        ({ campaign, state } = choose(campaign, state, option.index));
        const unfinished = Object.values(state.relics ?? {}).filter(
          (r) => r.state === 'carried' && !r.kept,
        );
        expect(unfinished.length).toBeLessThanOrEqual(1);
      }
      const opened = state.history.filter(
        (e) =>
          e.kind === 'situation' &&
          e.node === situationById(e.situationId!)!.start,
      );
      scenes += opened.length;
      told += opened.filter((e) => e.relic).length;
      if (state.arcEnds.length < 3) continue;
      long++;
      if (state.relics) met++;
    }
    expect(met / long).toBeGreaterThan(0.5);
    expect(told / scenes).toBeLessThan(0.1);
    expect(told / scenes).toBeGreaterThan(0.02);
  }, 60_000);
});
