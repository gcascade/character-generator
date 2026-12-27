/** Spec 029: how often a long campaign comes to see that there is somebody, and is offered the last road. */
import { playArc, storyCampaign } from '@Test/stubs/Campaign.stubs';
import { choose } from './campaign';
import { lastRoadOpen } from './campaignFinale';
import { CAMPAIGN } from './data';
import { createRandom } from './random';

const CAMPAIGNS = 30;
const STORIES = 6;

describe('the last road over many campaigns (spec 029)', () => {
  it('opens to many by the sixth story, to few early, never without letters', () => {
    let long = 0;
    let open = 0;
    let early = 0;
    for (let i = 0; i < CAMPAIGNS; i++) {
      const random = createRandom(`finale:sim:${i}`);
      const left = CAMPAIGN.stories.filter((s) => !s.finale);
      const next = () => left.splice(random.int(left.length), 1)[0];
      let { campaign, state } = storyCampaign(undefined, `sim:${i}`, next());
      let road = 0;
      for (let n = 1; state.pending?.kind === 'arcEnd'; n++) {
        if (lastRoadOpen(campaign, state)) {
          expect(state.hand!.hints.length).toBeGreaterThan(1);
          road ||= n;
        } else expect(road).toBe(0);
        if (n === STORIES) {
          long++;
          if (road) open++;
          break;
        }
        const story = next();
        ({ campaign, state } = choose(
          {
            ...campaign,
            arcs: [
              ...campaign.arcs,
              {
                ...campaign.arcs[0],
                villainId: story.villain,
                goalId: story.goal,
              },
            ],
          },
          state,
          0,
        ));
        ({ campaign, state } = playArc({ campaign, state }, `sim:${i}:${n}`));
      }
      if (road && road < 3) early++;
    }
    expect(long).toBeGreaterThan(CAMPAIGNS / 2);
    expect(open / long).toBeGreaterThan(0.4);
    expect(open / long).toBeLessThan(0.98);
    expect(early / CAMPAIGNS).toBeLessThan(0.25);
  }, 90_000);
});
