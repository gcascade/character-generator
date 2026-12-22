/** Campaign plot (spec 020) stage 3: the sky in the engine. */
import {
  shopCampaign,
  skyCampaign,
  travelledCampaign,
} from '../../test/stubs/Campaign.stubs';
import { CAMPAIGN } from './data';
import { replay, seasonOf, situationById } from './campaign';
import { pendingSetting } from './campaignText';

const W = CAMPAIGN.tuning.sky.weights;

describe('the sky in campaigns (spec 020 stage 3)', () => {
  it('gives every scene of a rules-3 arc a sky that fits its season', () => {
    const { campaign, state } = travelledCampaign(2, 'skies');
    const scenes = state.history.filter(
      (e) => e.kind === 'situation' && !e.inTown,
    );
    expect(scenes.length).toBeGreaterThan(5);
    for (const entry of scenes) {
      if (entry.situationId?.startsWith('errand')) continue;
      // Rules 33: a talk by the fire has no sky (the vigil says it is night).
      if (situationById(entry.situationId ?? '')?.camp) continue;
      expect(entry.sky).toBeDefined();
      const season = seasonOf(campaign, entry.day ?? 0);
      expect(W[season].time[entry.sky!.time]).toBeGreaterThan(0);
      expect(W[season].weather[entry.sky!.weather]).toBeGreaterThan(0);
    }
    expect(state.history.some((e) => e.kind !== 'situation' && e.sky)).toBe(
      false,
    );
  });

  it('has no sky in a rules-2 arc, which replays as before', () => {
    const { campaign } = travelledCampaign(1, 'old-skies');
    const old = {
      ...campaign,
      arcs: campaign.arcs.map((a) => ({ ...a, rules: 2 })),
    };
    const state = replay(old);
    expect(state.history.some((e) => e.sky)).toBe(false);
  });

  it('makes fog weigh on perception only, named by its source', () => {
    const { state } = skyCampaign('fog');
    expect(state.pending?.kind).toBe('situation');
    for (const option of state.pending!.options) {
      const sky = option.modifiers.filter((m) => m.source.startsWith('sky.'));
      if (option.skill === 'perception') {
        expect(sky).toContainEqual({ source: 'sky.fog', value: -10 });
      } else {
        expect(sky.some((m) => m.source === 'sky.fog')).toBe(false);
      }
    }
  });

  it('gives no sky to town buildings', () => {
    const { state } = shopCampaign('merchant');
    expect(state.situation?.sky).toBeUndefined();
    for (const option of state.pending?.options ?? []) {
      expect(option.modifiers.some((m) => m.source.startsWith('sky.'))).toBe(
        false,
      );
    }
  });

  it('tells the fog in the setting of a foggy scene', () => {
    const { campaign, state } = skyCampaign('fog');
    expect(pendingSetting(campaign, state, 'en')).toMatch(/fog|mist|haze/i);
    expect(pendingSetting(campaign, state, 'fr')).toMatch(/brume|brouillard/i);
  });
});
