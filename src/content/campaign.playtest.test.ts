/**
 * Playtest fixes (rules 31): personal quests seldom follow one another, a failure's cost follows what the company
 * tried, and a quest's figure is named with "the" once met.
 */
import type { Campaign, CampaignState, Situation } from '../types/campaign';
import { choose, situationById, startCampaign, startState } from './campaign';
import { costKindsOf } from './campaignCosts';
import { PLOT_RULES } from './campaignPlot';
import { questPeople, renderDecision } from './campaignText';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const situation = (kind: Situation['kind']) =>
  CAMPAIGN.situations.find((s) => s.kind === kind && !s.costs)!;

const option = (approach: string) =>
  ({ id: 'o', approach, outcomes: {} }) as unknown as Parameters<
    typeof costKindsOf
  >[1];

describe('failure costs by approach (rules 31)', () => {
  it('keeps the scene kind before rules 31', () => {
    const encounter = situation('encounter');
    expect(costKindsOf(encounter, option('force'))).toEqual(
      CAMPAIGN.tuning.costs.byKind.encounter,
    );
  });

  it('follows what the company tried, crossed with the scene where they agree', () => {
    const encounter = situation('encounter');
    // Pushing a cart never loses an item "in the flight".
    expect(costKindsOf(encounter, option('force'), true)).toEqual(['fall']);
    expect(costKindsOf(encounter, option('flee'), true)).toEqual(['flight']);
    const social = situation('social');
    expect(costKindsOf(social, option('words'), true).sort()).toEqual(
      ['ally', 'debt', 'name'].sort(),
    );
  });

  it('keeps an option’s or a scene’s own costs', () => {
    const own: Situation = { ...situation('encounter'), costs: ['theft'] };
    expect(costKindsOf(own, option('force'), true)).toEqual(['theft']);
  });
});

/** Campaigns of three arcs, random choices. */
const play = (i: number) => {
  const random = createRandom(`playtest:${i}`);
  const company = withSeededRandom(`playtest:company:${i}`, () =>
    Array.from({ length: 2 + random.int(4) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `playtest:seed:${i}`);
  let state: CampaignState = startState(campaign);
  for (let guard = 0; guard < 500 && !state.ending; guard++) {
    const decision = renderDecision(state, campaign, 'en')!;
    if (decision.kind === 'arcEnd') {
      if (state.arc >= 2) break;
      ({ campaign, state } = choose(campaign, state, 0, []));
      continue;
    }
    const options = decision.options.filter((o) => o.available);
    const onward = options.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked =
      onward && random.next() < 0.4 ? onward : random.pick(options);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return state;
};

describe('personal quests spaced out (rules 31)', () => {
  it('plays new arcs on rules 31 or later', () => {
    expect(PLOT_RULES).toBeGreaterThanOrEqual(31);
  });

  it('seldom tells two quest scenes in a row, and still tells as many', () => {
    let quests = 0;
    let chained = 0;
    let scenes = 0;
    for (let i = 0; i < 60; i++) {
      let previous = false;
      for (const e of play(i).history) {
        if (e.kind !== 'situation' || (e.node && e.node !== 'start')) continue;
        const quest = !!situationById(e.situationId!)?.when?.thread;
        scenes++;
        if (quest) {
          quests++;
          if (previous) chained++;
        }
        previous = quest;
      }
    }
    // Measured before the fix: a third of quest scenes came right after another one.
    expect(chained / quests).toBeLessThan(0.15);
    expect(quests / scenes).toBeGreaterThan(0.1);
  }, 60_000);
});

describe('quest figures (playtest fix)', () => {
  it('names a figure with "the" once met, in both languages', () => {
    const quest = { member: 'm1', kind: 'past', motif: 'crime', figure: 1 };
    const en = questPeople(quest as never, 'en');
    const fr = questPeople(quest as never, 'fr');
    expect(en.figure.name).toMatch(/^an? /);
    expect(en.theFigure.name).toMatch(/^the /);
    expect(fr.figure.name).toMatch(/^une? /);
    expect(fr.theFigure.name).toMatch(/^(le |la |l’)/);
  });
});
