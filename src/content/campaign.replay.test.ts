/** Replays only work out the view of the option each stored choice takes: what they end on must still be whole. */
import type { Campaign, CampaignState } from '../types/campaign';
import { choose, replay, startCampaign, startState } from './campaign';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

/** A campaign played at random, with the state after each decision. */
const played = (i: number) => {
  const random = createRandom(`replay:${i}`);
  const company = withSeededRandom(`replay:company:${i}`, () =>
    Array.from({ length: 4 }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `replay${i}`);
  let state: CampaignState = startState(campaign);
  const steps = [{ campaign, state }];
  for (let n = 0; n < 40 && state.pending; n++) {
    const open = state.pending.options.filter((o) => o.available);
    const choice =
      state.pending.kind === 'arcEnd' ? 0 : random.pick(open).index;
    ({ campaign, state } = choose(campaign, state, choice));
    steps.push({ campaign, state });
  }
  return steps;
};

describe('campaign replays', () => {
  const runs = Array.from({ length: 6 }, (_, i) => played(i));

  it('gives the same state, every option included, wherever the campaign was left', () => {
    for (const steps of runs)
      for (const { campaign, state } of steps)
        expect(replay(campaign)).toEqual(state);
  });

  it('skips a stored choice that is not possible, wherever it is', () => {
    for (const steps of runs) {
      const { campaign, state } = steps.at(-1)!;
      const [first, ...others] = campaign.choices;
      for (let at = 0; at < first.length; at += 3) {
        const broken = [...first.slice(0, at), 57, ...first.slice(at)];
        expect(replay({ ...campaign, choices: [broken, ...others] })).toEqual(
          state,
        );
      }
    }
  });
});
