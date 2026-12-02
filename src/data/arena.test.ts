import { AILMENT_PERIODS } from '../content/arenaEvents';
import { fillActorText } from '../content/arenaText';
import { ARENA, ARENA_TEXTS } from '../content/data';
import { Genders } from '../types/character';
import { SKILLS } from '../types/arena';

/** The outcomes each event type can produce (src/content/arenaEvents.ts). */
const OUTCOMES: Record<string, string[]> = {
  find: ['success', 'failure'],
  gift: ['only'],
  forage: ['success', 'failure'],
  hazard: ['success', 'failure', 'defeated'],
  arena: ['success', 'failure', 'defeated'],
  rest: ['only'],
  quiet: ['only'],
  potion: ['only'],
  treat: ['success', 'failure'],
  fight: ['win', 'lose', 'draw', 'defeat', 'defeated'],
  finish: ['win', 'lose', 'draw', 'defeat', 'defeated'],
  finale: ['defeat', 'defeated'],
  ambush: ['success', 'defeat', 'failure', 'defeated'],
  social: ['success', 'failure'],
  steal: ['success', 'failure'],
  spare: ['only'],
  'team-heal': ['success', 'failure'],
  share: ['only'],
  banter: ['only'],
  trade: ['only'],
  split: ['only'],
  alliance: ['success', 'failure'],
  betray: ['success', 'defeat'],
  protect: ['success', 'failure', 'defeat', 'defeated'],
  sacrifice: ['only'],
  couple: ['only'],
  jealousy: ['only'],
  revenge: ['win', 'lose', 'draw', 'defeat', 'defeated'],
  reconcile: ['success', 'failure'],
  melee: ['none', 'hurt', 'defeat'],
  gang: ['defeat', 'escape'],
  'group-hazard': ['safe', 'hurt', 'defeat'],
  feast: ['only'],
  scavenge: ['only'],
  eat: ['only'],
  feed: ['only'],
  hunger: ['success', 'failure', 'defeated'],
  tame: ['success', 'failure', 'defeated'],
  beast: ['success', 'failure', 'defeated'],
  companion: ['only'],
  'companion-attack': ['success', 'failure', 'defeat', 'killed'],
  arrival: [],
  'relic-find': ['success', 'failure'],
  'relic-steal': ['success', 'failure', 'caught', 'seized'],
  'relic-return': ['success', 'failure'],
  team: [],
  rampage: ['multi', 'defeat', 'hurt', 'defeated'],
  craft: ['success', 'failure'],
  gear: ['success', 'same', 'failure'],
  monster: ['slain', 'costly', 'fallen', 'wounded', 'repelled'],
  remedy: [],
  'pet-sacrifice': ['only'],
  'stray-adopt': ['success', 'failure'],
  'stray-revenge': ['success', 'failure', 'defeated', 'killed'],
};

/** A perk with this tag can stand in for the tool (spec 013). */
const perkHasTag = (tag: string) =>
  ARENA.perks.some((p) => p.tags?.includes(tag));

const outcomesOf = (kind: (typeof ARENA.events)[number]) => [
  ...OUTCOMES[kind.type],
  ...(kind.loseItem ? ['lost'] : []),
  ...(kind.effect === 'hurt' ? ['defeat'] : []),
  ...(kind.effect === 'take' ? ['took'] : []),
  ...(kind.type === 'companion' && kind.effect === 'find' ? ['found'] : []),
  ...(kind.type === 'arrival'
    ? kind.guest === 'gladiator'
      ? ['win', 'lose', 'draw', 'defeat', 'defeated']
      : ['only']
    : []),
  ...(kind.type === 'team' && kind.effect === 'share' ? ['shared'] : []),
  ...(kind.type === 'team'
    ? kind.skill
      ? ['success', 'failure']
      : ['only']
    : []),
  ...(kind.type === 'remedy'
    ? kind.skill
      ? ['success', 'failure']
      : ['only']
    : []),
  ...(kind.tool ? ['tool'] : []),
  ...(kind.tool && perkHasTag(kind.tool) ? ['knack'] : []),
];

const params = (text: string) =>
  [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

const GENDERS = Object.values(Genders);

describe('arena content (spec 012)', () => {
  it('has unique event ids, known types and enough events', () => {
    const ids = ARENA.events.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const kind of ARENA.events)
      expect(OUTCOMES[kind.type], kind.id).toBeDefined();
    expect(ids.length).toBeGreaterThanOrEqual(70);
  });

  it('has a text for every outcome of every event in both languages, with the same placeholders', () => {
    for (const kind of ARENA.events) {
      for (const outcome of outcomesOf(kind)) {
        const en = ARENA_TEXTS.en.events[kind.id]?.[outcome];
        const fr = ARENA_TEXTS.fr.events[kind.id]?.[outcome];
        expect(en, `${kind.id}.${outcome} (en)`).toBeTruthy();
        expect(fr, `${kind.id}.${outcome} (fr)`).toBeTruthy();
        expect(params(fr), `${kind.id}.${outcome}`).toEqual(params(en));
      }
    }
  });

  it('renders every text for every combination of genders', () => {
    for (const locale of ['en', 'fr'] as const) {
      for (const [id, outcomes] of Object.entries(ARENA_TEXTS[locale].events)) {
        for (const text of Object.values(outcomes)) {
          for (const a of GENDERS)
            for (const b of GENDERS) {
              const filled = fillActorText(
                text,
                [
                  { firstName: 'Ana', gender: a },
                  { firstName: 'Bo', gender: b },
                  { firstName: 'Cy', gender: a },
                ],
                {
                  item: 'x',
                  theItem: 'x',
                  team: 'x',
                  animal: 'x',
                  theAnimal: 'x',
                  monster: 'x',
                  theMonster: 'x',
                  count: '3',
                  npc: 'Mara',
                  npcRole: 'innkeeper',
                  lists: {
                    all: [0, 1, 2],
                    others: [1, 2],
                    fallen: [1],
                    hurt: [2],
                    looter: [0],
                  },
                  and: 'and',
                },
              );
              expect(filled, id).not.toMatch(/[{}]/);
            }
        }
      }
    }
  });

  it('follows the French rules', () => {
    const elision =
      /\b(que|de|le|la|ce|jusque|lorsque|puisque)\s+\{(a|b|c|item|theItem|all|others|fallen|hurt|animal|theAnimal|monster|theMonster|npc|npcRole)\}/i;
    for (const outcomes of Object.values(ARENA_TEXTS.fr.events)) {
      for (const text of Object.values(outcomes)) {
        expect(text).not.toMatch(elision);
        expect(text).not.toMatch(/ [:;!?»]|« /);
        expect(text).not.toMatch(/\biels?\b|·/);
      }
    }
  });

  it('has every narrator line in both languages, with the same placeholders', () => {
    const ids = Object.keys(ARENA_TEXTS.en.announcements);
    expect(Object.keys(ARENA_TEXTS.fr.announcements).sort()).toEqual(
      [...ids].sort(),
    );
    for (const id of ids) {
      expect(params(ARENA_TEXTS.fr.announcements[id]), id).toEqual(
        params(ARENA_TEXTS.en.announcements[id]),
      );
    }
  });

  it("gives the narrator's other voices the same lines and placeholders (maintainer feedback)", () => {
    for (const locale of ['en', 'fr'] as const) {
      const texts = ARENA_TEXTS[locale];
      for (const [voice, lines] of Object.entries(texts.voices)) {
        expect(Object.keys(lines).sort(), voice).toEqual(
          Object.keys(ARENA_TEXTS.en.voices[voice]).sort(),
        );
        for (const [id, line] of Object.entries(lines)) {
          expect(texts.announcements[id], id).toBeTruthy();
          expect(params(line), `${voice} ${id}`).toEqual(
            params(texts.announcements[id]),
          );
          if (locale === 'fr') expect(line).not.toMatch(/ [:;!?»]|« /);
        }
      }
    }
  });

  it('names every skill, perk and item in both languages', () => {
    for (const locale of ['en', 'fr'] as const) {
      const texts = ARENA_TEXTS[locale];
      for (const skill of SKILLS) expect(texts.skills[skill]).toBeTruthy();
      for (const perk of ARENA.perks)
        expect(texts.perks[perk.id]?.name).toBeTruthy();
      for (const item of ARENA.items)
        expect(texts.items[item.id]?.a).toBeTruthy();
    }
    expect(ARENA.perks.length).toBeGreaterThanOrEqual(12);
    expect(ARENA.items.length).toBeGreaterThanOrEqual(15);
  });
});

describe('every event can happen (maintainer feedback)', () => {
  it('only waits for ailments, items, perks, arenas and seasons that exist', () => {
    const inflicted = new Set(ARENA.events.map((k) => k.inflict));
    const itemTags = new Set(ARENA.items.flatMap((i) => i.tags ?? []));
    const perkTags = new Set(ARENA.perks.flatMap((p) => p.tags ?? []));
    const perks = new Set(ARENA.perks.map((p) => p.id));
    const themes = new Set(ARENA.themes.map((t) => t.id));
    const seasons = new Set(ARENA.seasons.map((s) => s.id));
    for (const kind of ARENA.events) {
      const when = kind.when ?? {};
      if (when.ailment) {
        expect(inflicted.has(when.ailment), kind.id).toBe(true);
        // It must outlast the period in which it is inflicted.
        expect(AILMENT_PERIODS[when.ailment] ?? 99, kind.id).toBeGreaterThan(1);
      }
      if (when.itemTag) expect(itemTags.has(when.itemTag), kind.id).toBe(true);
      if (when.perk) expect(perks.has(when.perk), kind.id).toBe(true);
      if (kind.tool)
        expect(
          itemTags.has(kind.tool) || perkTags.has(kind.tool),
          kind.id,
        ).toBe(true);
      for (const t of kind.themes ?? [])
        expect(themes.has(t), kind.id).toBe(true);
      for (const s of kind.seasons ?? [])
        expect(seasons.has(s), kind.id).toBe(true);
      if (kind.craft)
        for (const id of [...kind.craft.from, kind.craft.to])
          expect(
            ARENA.items.some((i) => i.id === id),
            kind.id,
          ).toBe(true);
    }
  });
});
