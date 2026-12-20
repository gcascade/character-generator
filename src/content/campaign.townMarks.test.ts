import { describe, expect, it } from 'vitest';
import { townCampaign } from '@Test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import { choose, storiesWaiting } from './campaign';

/** For each open building of the decision: whether entering it starts a scene (not an arrest). */
const entering = (campaign: Campaign, state: CampaignState) => {
  const started = new Set<string>();
  state.pending!.options.forEach((view, i) => {
    if (!view.building || view.service || !view.available) return;
    const after = choose(campaign, structuredClone(state), i).state;
    const caught = after.log.some(
      (e) =>
        e.index >= state.index && e.effects.some((f) => f.kind === 'caught'),
    );
    if (!caught && after.pending?.kind === 'situation')
      started.add(view.building);
  });
  return started;
};

describe('a "!" on buildings where something waits (maintainer feedback)', () => {
  it('marks exactly the buildings whose entry starts a scene', () => {
    let marked = 0;
    for (const walk of [false, true]) {
      for (let name = 0; name < 12; name++) {
        for (let shift = 0; shift < 6; shift++) {
          let { campaign, state } = townCampaign(name, walk);
          state.index += shift;
          // In a town of several districts, step into the first one.
          const district = state.pending!.options.findIndex(
            (o) => o.service === 'district',
          );
          if (district >= 0 && !state.pending!.options.some((o) => o.building))
            ({ campaign, state } = choose(campaign, state, district));
          if (state.pending?.kind !== 'town') continue;
          const waiting = storiesWaiting(state, campaign);
          expect([...waiting].sort(), `${walk}:${name}:${shift}`).toEqual(
            [...entering(campaign, state)].sort(),
          );
          marked += waiting.size;
        }
      }
    }
    expect(marked).toBeGreaterThan(0);
  }, 60_000);
});
