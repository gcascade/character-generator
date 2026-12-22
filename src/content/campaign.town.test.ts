/**
 * Campaign engine, stage 3 (spec 018 US1e): towns, their buildings and services, prices, rumours.
 */
import { onward } from '../../test/stubs/Campaign.stubs';
import type {
  BuildingKind,
  Campaign,
  CampaignState,
  Decision,
  OptionView,
} from '../types/campaign';
import type { Character } from '../types/character';
import {
  applyEffects,
  beginSituation,
  campaignDice,
  choose,
  crossroadsFor,
  freeMembers,
  priceOf,
  replay,
  serviceDecision,
  skillBreakdown,
  startCampaign,
  startState,
  step,
  stockOf,
  townDecision,
  townOf,
} from './campaign';
import { placeName, renderDecision, renderEntry } from './campaignText';
import { ARENA, CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const T = CAMPAIGN.tuning;

const company = (size: number, seed = 'town'): Character[] =>
  withSeededRandom(seed, () =>
    Array.from({ length: size }, () => generateRandomCharacter()),
  );

const setup = (size = 3, seed = 'town') => {
  const campaign = startCampaign(company(size, seed), seed);
  return { campaign, state: startState(campaign) };
};

/** The company stands in the town of that name index, in its streets. */
const inTown = (
  state: CampaignState,
  name: number,
  changes: Partial<CampaignState> = {},
): CampaignState => {
  const copy: CampaignState = { ...structuredClone(state), ...changes };
  copy.place = { kind: 'town', name };
  copy.town = { place: copy.place, entered: [] };
  copy.situation = undefined;
  copy.pending = townDecision(copy);
  return copy;
};

const optionOf = (decision: Decision | undefined, id: string) => {
  const option = decision?.options.find((o) => o.id === id);
  if (!option) throw new Error(`no option ${id}`);
  return option;
};

/** Enters a building; retries on other decision indexes until no situation starts there. */
const enter = (
  state: CampaignState,
  campaign: Campaign,
  building: BuildingKind,
) => {
  for (let n = 0; n < 50; n++) {
    const next = step(
      { ...state, index: state.index + n },
      campaign,
      optionOf(state.pending, building).index,
    );
    if (next.pending?.kind === 'service') return next;
  }
  throw new Error(`always a situation in ${building}`);
};

const buy = (state: CampaignState, campaign: Campaign, option: OptionView) =>
  step(state, campaign, option.index);

describe('campaign towns (spec 018 US1e)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('opens a town from a crossroads, and leaving it draws a situation', () => {
    // Find a crossroads offering a town.
    for (let i = 0; i < 100; i++) {
      let { campaign, state } = setup(3, `road${i}`);
      for (let n = 0; n < 40 && state.pending?.kind !== 'crossroads'; n++) {
        ({ campaign, state } = choose(
          campaign,
          state,
          onward(state.pending!.options).index,
        ));
      }
      const town = state.pending?.options.find(
        (o) => o.destination?.place.kind === 'town',
      );
      if (!town) continue;
      const turn = state.turn;
      ({ campaign, state } = choose(campaign, state, town.index));
      if (state.pending?.kind !== 'town') continue; // guards at the gate
      expect(state.town?.place).toEqual(town.destination!.place);
      const leave = optionOf(state.pending, 'leave');
      ({ campaign, state } = choose(campaign, state, leave.index));
      expect(state.town).toBeUndefined();
      expect(state.pending?.kind).toBe('situation');
      expect(state.turn).toBe(turn);
      expect(state.log.at(-1)).toMatchObject({ kind: 'town', option: 'leave' });
      const place = placeName(town.destination!.place, 'fr');
      expect(
        CAMPAIGN_TEXTS.fr.towns.leave.map((l) => l.replace('{place}', place)),
      ).toContain(renderEntry(state.log.at(-1)!, state, campaign, 'fr'));
      expect(replay(campaign)).toEqual(state);
      return;
    }
    throw new Error('no town found');
  });

  it("lists each town's own buildings: a town without a temple offers none", () => {
    const { state } = setup();
    for (let name = 0; name < CAMPAIGN.towns.length; name++) {
      const decision = inTown(state, name).pending!;
      // Errands (stage 4) are not buildings.
      const ids = decision.options
        .filter((o) => o.service !== 'errand')
        .map((o) => o.id);
      expect(ids.at(-1)).toBe('leave');
      expect(new Set(ids.slice(0, -1))).toEqual(
        new Set(townOf({ kind: 'town', name }).buildings),
      );
    }
    // Oakhaven: a tavern and a shrine, nothing else.
    expect(
      inTown(state, 3)
        .pending!.options.filter((o) => o.service !== 'errand')
        .map((o) => o.id)
        .sort(),
    ).toEqual(['leave', 'shrine', 'tavern']);
  });

  it('keeps the stock during an arc, and texts in both languages', () => {
    const { campaign, state } = setup();
    const here = inTown(state, 9);
    const first = stockOf(here, campaign, 'merchant');
    expect(first).toHaveLength(T.stock.city + 1);
    expect(stockOf(inTown(state, 9), campaign, 'merchant')).toEqual(first);
    const shop = enter(here, campaign, 'merchant');
    for (const locale of ['en', 'fr'] as const) {
      expect(renderDecision(here, campaign, locale)!.text).not.toBe('');
      expect(renderDecision(shop, campaign, locale)!.text).not.toBe('');
    }
  });

  it('sets prices by reputation and by a price on the company’s head', () => {
    const { state } = setup();
    expect(priceOf({ ...state, reputation: 0 }, 20)).toBe(20);
    expect(priceOf({ ...state, reputation: 2 }, 20)).toBe(18);
    expect(priceOf({ ...state, reputation: -2 }, 20)).toBe(22);
    expect(
      priceOf(
        { ...state, companyStates: [{ id: 'outlawed', family: 'standing' }] },
        20,
      ),
    ).toBe(30);
  });

  it('gives a bought item to whoever gains most, and greys out what is too dear or too heavy', () => {
    const { campaign, state } = setup(3);
    const shop = enter(inTown(state, 9, { gold: 500 }), campaign, 'merchant');
    const sword = shop.pending!.options.find((o) => o.item === 'item-sword');
    const option =
      sword ?? shop.pending!.options.find((o) => o.service === 'buy')!;
    const skill = CAMPAIGN.forge[option.item!];
    if (skill) {
      const best = Math.max(
        ...freeMembers(shop).map((id) => shop.members[id].skills.values[skill]),
      );
      expect(shop.members[option.member!].skills.values[skill]).toBe(best);
    }
    const after = buy(shop, campaign, option);
    expect(after.gold).toBe(500 - option.price!);
    expect(after.members[option.member!].items).toContain(option.item);
    expect(after.pending?.kind).toBe('service');
    // Too poor.
    const poor = enter(inTown(state, 9, { gold: 0 }), campaign, 'merchant');
    const dear = poor.pending!.options.find((o) => o.service === 'buy')!;
    expect(dear).toMatchObject({ available: false, reason: 'gold' });
    // Nobody can carry more.
    const full = structuredClone(state);
    for (const id of freeMembers(full)) {
      full.members[id].items = Array(T.maxItems).fill('item-rope');
    }
    const loaded = enter(inTown(full, 9, { gold: 500 }), campaign, 'merchant');
    expect(
      loaded.pending!.options.find((o) => o.service === 'buy'),
    ).toMatchObject({ available: false, reason: 'full' });
  });

  it('buys back at half price, and at full price at the guild hall', () => {
    const { campaign, state } = setup(3);
    const own = state.members[state.order[0]].items[0];
    const base = CAMPAIGN.prices[own];
    const shop = enter(inTown(state, 9), campaign, 'merchant');
    const sell = optionOf(shop.pending, `sell:${own}`);
    expect(sell.price).toBe(Math.floor(base * T.sellRate));
    const sold = buy(shop, campaign, sell);
    expect(sold.gold).toBe(state.gold + sell.price!);
    const guild = enter(inTown(state, 1), campaign, 'guildHall');
    expect(optionOf(guild.pending, `sell:${own}`).price).toBe(base);
  });

  it('improves a weapon by levels, up to the most, and forgets them with the item', () => {
    const { campaign, state } = setup(3);
    const rich = structuredClone(state);
    const id = rich.order[0];
    rich.members[id].items = ['item-sword'];
    rich.gold = 500;
    const before = skillBreakdown(rich, id, 'melee').modifiers.find(
      (m) => m.source === 'item.item-sword',
    )!.value;
    let smithy = enter(inTown(rich, 9), campaign, 'blacksmith');
    const upgrade = (s: CampaignState) =>
      s.pending!.options.find((o) => o.id === `upgrade:${id}:item-sword`);
    smithy = buy(smithy, campaign, upgrade(smithy)!);
    expect(upgrade(smithy)?.level).toBe(2);
    smithy = buy(smithy, campaign, upgrade(smithy)!);
    expect(upgrade(smithy)).toBeUndefined();
    expect(smithy.members[id].upgrades['item-sword']).toBe(T.forgeMax);
    expect(
      skillBreakdown(smithy, id, 'melee').modifiers.find(
        (m) => m.source === 'item.item-sword',
      )!.value,
    ).toBe(before + T.forgeMax * T.forgeStep);
    const lost = structuredClone(smithy);
    applyEffects(lost, campaign, [{ loseItem: 'item-sword' }], { actor: id });
    expect(lost.members[id].upgrades['item-sword']).toBeUndefined();
  });

  it('forges a rare item out of a recipe’s two items', () => {
    const { campaign, state } = setup(3);
    const recipe = ARENA.events.find((e) => e.craft)!.craft!;
    const rich = structuredClone(state);
    const id = rich.order[0];
    rich.members[id].items = [...recipe.from];
    rich.gold = 500;
    const smithy = enter(inTown(rich, 9), campaign, 'blacksmith');
    const after = buy(
      smithy,
      campaign,
      optionOf(smithy.pending, `forge:${recipe.to}`),
    );
    expect(after.members[id].items).toEqual([recipe.to]);
  });

  it('cures at the healer and the temple; the temple turns outlaws away; the tower lifts curses', () => {
    const { campaign, state } = setup(3);
    const hurt = structuredClone(state);
    const id = hurt.order[0];
    hurt.gold = 500;
    hurt.members[id].wounds = ['leg'];
    hurt.members[id].dire = [
      { id: 'deathsDoor', family: 'body' },
      { id: 'cursed', family: 'magic' },
    ];
    const healer = enter(inTown(hurt, 9), campaign, 'healer');
    const ids = healer.pending!.options.map((o) => o.id);
    expect(ids).toContain(`cure:${id}:leg`);
    expect(ids).toContain(`cure:${id}:deathsDoor`);
    expect(ids).not.toContain(`cure:${id}:cursed`);
    const healed = buy(
      healer,
      campaign,
      optionOf(healer.pending, `cure:${id}:deathsDoor`),
    );
    expect(healed.members[id].dire.map((d) => d.id)).toEqual(['cursed']);
    expect(healed.gold).toBe(
      // Spec 021 stage 5: the town's own factor is set on entering a building.
      500 - priceOf(healer, CAMPAIGN.prices['service.cure.body']),
    );
    const temple = enter(inTown(hurt, 9), campaign, 'temple');
    const lift = optionOf(temple.pending, `cure:${id}:cursed`);
    expect(lift.available).toBe(true);
    expect(
      buy(temple, campaign, lift).members[id].dire.map((d) => d.id),
    ).toEqual(['deathsDoor']);
    const outlaws = enter(
      inTown(hurt, 9, {
        companyStates: [{ id: 'outlawed', family: 'standing' }],
      }),
      campaign,
      'temple',
    );
    expect(optionOf(outlaws.pending, `cure:${id}:cursed`)).toMatchObject({
      available: false,
      reason: 'outlawed',
    });
    const tower = enter(inTown(hurt, 6), campaign, 'mageTower');
    expect(optionOf(tower.pending, `cure:${id}:cursed`).price).toBe(
      CAMPAIGN.prices['service.cure.cursed.tower'],
    );
  });

  it('rests at the inn for a day, fed without touching supplies', () => {
    const { campaign, state } = setup(3);
    const tired = structuredClone(state);
    tired.gold = 100;
    for (const id of tired.order) {
      tired.members[id].fatigue = 3;
      tired.members[id].hunger = 3;
    }
    const tavern = enter(inTown(tired, 0), campaign, 'tavern');
    const after = buy(tavern, campaign, optionOf(tavern.pending, 'inn'));
    expect(after.day).toBe(tired.day + 1);
    expect(after.supplies).toBe(tired.supplies);
    for (const id of after.order) {
      expect(after.members[id].fatigue).toBe(0);
      expect(after.members[id].hunger).toBe(0);
    }
  });

  it('hears a rumour that leads somewhere, once', () => {
    // Rules 25: the tavern always tells a side rumour (rules 26 may tell of the adversary: campaign.rumours.test.ts).
    const { campaign: started } = setup(3);
    const campaign = {
      ...started,
      arcs: started.arcs.map((a) => ({ ...a, rules: 25 })),
    };
    const state = startState(campaign);
    const tavern = enter(inTown(state, 0, { gold: 100 }), campaign, 'tavern');
    const heard = buy(tavern, campaign, optionOf(tavern.pending, 'rumour'));
    const [rumour] = heard.rumours;
    expect(CAMPAIGN.rumours).toContain(rumour);
    expect(heard.log.at(-1)).toMatchObject({ kind: 'service', rumour });
    expect(renderEntry(heard.log.at(-1)!, heard, campaign, 'en')).toContain(
      'They say',
    );
    const led = CAMPAIGN.situations.find((s) => s.when?.rumour === rumour)!;
    const told = structuredClone(heard);
    told.town = undefined;
    beginSituation(told, campaign, led.id);
    expect(told.rumours).not.toContain(rumour);
    expect(told.heard).toContain(rumour);
    // Every rumour heard, the option is greyed out.
    const deaf = enter(
      inTown(state, 0, { gold: 100, heard: [...CAMPAIGN.rumours] }),
      campaign,
      'tavern',
    );
    expect(optionOf(deaf.pending, 'rumour')).toMatchObject({
      available: false,
      reason: 'rumours',
    });
  });

  it('uses a blessing and a cart once', () => {
    const { campaign, state } = setup(3);
    const shrine = enter(inTown(state, 3, { gold: 100 }), campaign, 'shrine');
    const blessed = buy(shrine, campaign, optionOf(shrine.pending, 'bless'));
    expect(blessed.flags).toContain('blessed');
    const id = blessed.order[0];
    expect(
      skillBreakdown(blessed, id, 'melee').modifiers.find(
        (m) => m.source === 'blessing',
      )?.value,
    ).toBe(T.flagBonus);
    expect(optionOf(blessed.pending, 'bless')).toMatchObject({
      available: false,
      reason: 'flag',
    });
    const carted = { ...structuredClone(state), flags: ['cart' as const] };
    const plain = crossroadsFor(state, campaign);
    const faster = crossroadsFor(carted, campaign);
    plain.options.forEach((o, i) => {
      if (!o.destination) return;
      expect(faster.options[i].cost!.days).toBe(
        Math.max(1, o.cost!.days! - T.cartDays),
      );
    });
  });

  it('comes back to the building after its own situation, and town visits are not turns', () => {
    const { campaign, state } = setup(3);
    vi.spyOn(campaignDice, 'stream').mockImplementation((seed) => ({
      ...createRandom(seed),
      roll: () => 50,
    }));
    const town = inTown(state, 9, { gold: 100 });
    let story: CampaignState | undefined;
    for (let n = 0; n < 200 && !story; n++) {
      const next = step(
        { ...town, index: town.index + n },
        campaign,
        optionOf(town.pending, 'tavern').index,
      );
      if (next.pending?.kind === 'situation') story = next;
    }
    expect(story).toBeDefined();
    expect(story!.situation?.inTown).toBe(true);
    let s = story!;
    for (
      let n = 0;
      n < 10 &&
      (s.pending?.kind === 'situation' || s.pending?.kind === 'recruit');
      n++
    ) {
      // A newcomer met in the tavern is turned down (stage 4).
      s =
        s.pending.kind === 'recruit'
          ? step(s, campaign, optionOf(s.pending, 'decline').index)
          : step(s, campaign, onward(s.pending.options).index);
    }
    expect(s.pending).toMatchObject({ kind: 'service', building: 'tavern' });
    expect(s.turn).toBe(state.turn);
    expect(s.log.some((e) => e.kind === 'situation' && e.inTown)).toBe(true);
  });

  it('replays a visit exactly', () => {
    const { campaign, state } = setup(3, 'replay');
    let current = { campaign, state };
    for (let i = 0; i < 120; i++) {
      const pending = current.state.pending;
      if (!pending || current.state.ending) break;
      // Shop a little in towns, then go on.
      const options = pending.options.filter((o) => o.available);
      const pick =
        pending.kind === 'service' && i % 3
          ? options[i % options.length]
          : onward(pending.options);
      current = choose(current.campaign, current.state, pick.index);
    }
    expect(replay(current.campaign)).toEqual(current.state);
  });

  it('only shows services this building gives', () => {
    const { campaign, state } = setup(3);
    const services = (building: BuildingKind) =>
      new Set(
        serviceDecision(inTown(state, 9), campaign, building).options.map(
          (o) => o.service,
        ),
      );
    expect(services('stables')).toEqual(new Set(['cart', 'back']));
    expect(services('arena')).toEqual(new Set(['fight', 'back']));
    expect(services('library')).toEqual(new Set(['rumour', 'study', 'back']));
  });
});
