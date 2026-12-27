/** Spec 028: written stories. A story holds together: its clues have sources, its roads reasons, its people one world. */
import { CAMPAIGN, CAMPAIGN_TEXTS } from '../content/data';
import { HANDS } from '../content/campaignHand';
import { parseNpc } from '../content/storedNpc';
import type { Effect, Situation } from '../types/campaign';

const { fr, en } = CAMPAIGN_TEXTS;
const scenesOf = (id: string) =>
  CAMPAIGN.situations.filter((s) => s.story?.id === id);
const people = new Set(CAMPAIGN.world.people.map((p) => p.id));

const resultsOf = (s: Situation) =>
  Object.values(s.nodes).flatMap((n) =>
    n.options.flatMap((o) => Object.values(o.outcomes)),
  );
const effectsOf = (s: Situation): Effect[] =>
  resultsOf(s).flatMap((r) => r!.effects);
const taughtBy = (s: Situation) =>
  new Set(effectsOf(s).flatMap((e) => ('clue' in e ? [e.clue as string] : [])));

type Read = [path: string, text: string];
const strings = (value: unknown, path = ''): Read[] =>
  typeof value === 'string'
    ? [[path, value]]
    : value && typeof value === 'object'
      ? Object.entries(value).flatMap(([k, v]) => strings(v, `${path}.${k}`))
      : [];
const written = (texts: typeof fr, id: string): Read[] => [
  ...strings(texts.stories[id], id),
  ...strings(texts.world, 'world'),
  ...scenesOf(id).flatMap((s) => strings(texts.situations[s.id], s.id)),
];
const conditions = (text: string) =>
  [...text.matchAll(/\[\[([^?\]]+)\?/g)].map((m) => m[1]);
const names = (text: string) =>
  [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();
const flagsIn = (condition: string) =>
  condition.split(/[&|]/).map((c) => c.trim().replace(/^!/, ''));

/** Flags a story sets: its draws, its rumours, what its scenes decide. */
const setBy = (story: (typeof CAMPAIGN.stories)[number]) => [
  ...(story.draws ?? []).flat(),
  ...(story.rumours ?? []).flatMap((r) => r.sets),
  ...scenesOf(story.id)
    .flatMap(effectsOf)
    .flatMap((e) => ('story' in e ? [e.story].flat() : [])),
];

describe('the stories together (spec 028)', () => {
  it('share one world, and never a flag: what one decides cannot be taken for the other', () => {
    const owner = new Map<string, string>();
    for (const story of CAMPAIGN.stories)
      for (const flag of new Set(setBy(story))) {
        expect(owner.get(flag), `${story.id}: ${flag}`).toBeUndefined();
        owner.set(flag, story.id);
      }
    const ids = CAMPAIGN.world.people.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const texts of [fr, en]) {
      const names = CAMPAIGN.world.people.map((p) => p.npc.firstName);
      expect(new Set(names).size).toBe(names.length);
      const places = CAMPAIGN.world.places.map(
        (p) => texts.world.places[p.id].name,
      );
      expect(new Set(places).size).toBe(places.length);
    }
  });

  it('has people the pages can draw: a race, a gender and a trade that exist', () => {
    for (const { id, npc } of CAMPAIGN.world.people)
      expect(parseNpc(npc), id).toEqual(npc);
  });
});

describe.each(CAMPAIGN.stories)('the story $id (spec 028)', (story) => {
  const scenes = scenesOf(story.id);
  const places = new Set(CAMPAIGN.world.places.map((p) => p.id));

  it('has its adversary, its quest, its last fight, and enough to be told differently', () => {
    expect(CAMPAIGN.villains.some((v) => v.id === story.villain)).toBe(true);
    expect(CAMPAIGN.goals.find((g) => g.id === story.goal)?.story).toBe(
      story.id,
    );
    expect(scenes.filter((s) => s.kind === 'climax')).toHaveLength(1);
    const count = (on?: string) =>
      scenes.filter((s) => s.kind !== 'climax' && s.story!.on === on).length;
    expect(count('opening')).toBeGreaterThanOrEqual(4);
    expect(count('hunt')).toBeGreaterThanOrEqual(3);
    expect(count('road')).toBeGreaterThanOrEqual(8);
    // A finale closes the campaign: nothing comes after it (spec 029).
    if (!story.finale) expect(count('after')).toBeGreaterThanOrEqual(4);
    expect(count()).toBeGreaterThanOrEqual(16);
  });

  it('teaches every clue in at least three ways, and says who or what taught it', () => {
    for (const kind of [
      'weakness',
      'wayIn',
      'insideAlly',
      'lieutenant',
      'truePlan',
    ]) {
      const ways = scenes.filter((s) => taughtBy(s).has(kind));
      expect(ways.length, kind).toBeGreaterThanOrEqual(3);
    }
    for (const texts of [fr, en]) {
      const { sources } = texts.stories[story.id];
      for (const s of scenes)
        for (const kind of taughtBy(s))
          expect(
            sources[`${s.id}.${kind}`] ?? sources[s.id],
            `${s.id}.${kind}`,
          ).toBeTruthy();
    }
  });

  it('never needs any one person: each clue has another way (SC-002b)', () => {
    for (const person of story.people) {
      const left = scenes.filter(
        (s) => s.story!.with !== person && !s.story!.people?.includes(person),
      );
      const kinds = new Set(left.flatMap((s) => [...taughtBy(s)]));
      expect(kinds.size, person).toBe(5);
      expect(
        left.filter((s) => s.story!.on === 'opening').length,
        person,
      ).toBeGreaterThan(0);
      expect(
        left.some((s) => s.kind === 'climax'),
        person,
      ).toBe(true);
    }
  });

  it('gives a reason to every road, and a place to every scene a road leads to', () => {
    for (const s of scenes.filter((x) => x.story!.at)) {
      const at = s.story!.at!;
      expect(at.startsWith('town:') || places.has(at), s.id).toBe(true);
      if (s.story!.on === 'opening') continue;
      for (const texts of [fr, en])
        expect(texts.stories[story.id].leads[s.id], s.id).toBeTruthy();
    }
    for (const texts of [fr, en])
      for (const lead of ['supplies', 'rest', 'town'])
        expect(texts.stories[story.id].leads[lead]).toBeTruthy();
  });

  it('only calls on its own people, all known to the world in both languages', () => {
    for (const s of scenes)
      for (const id of [s.story!.with, ...(s.story!.people ?? [])])
        if (id) expect(story.people, `${s.id}: ${id}`).toContain(id);
    for (const step of story.stepIns ?? []) {
      if (step.person) expect(story.people).toContain(step.person);
      for (const texts of [fr, en]) {
        const text = texts.stories[story.id].stepIns[step.id];
        expect(text.text, step.id).toBeTruthy();
        if (step.risk) expect(text.dead, step.id).toBeTruthy();
      }
    }
    for (const id of story.people) {
      expect(people.has(id), id).toBe(true);
      for (const texts of [fr, en]) {
        expect(texts.world.people[id].look, id).toBeTruthy();
        expect(texts.world.people[id].known, id).toBeTruthy();
      }
    }
  });

  it('never waits for something nobody can bring about', () => {
    const settled = (told: typeof story) => [
      ...setBy(told),
      ...scenesOf(told.id).flatMap((s) =>
        effectsOf(s).flatMap((e) =>
          'clue' in e
            ? [`clue:${told.id}:${e.clue}`]
            : 'lieutenant' in e
              ? [`${s.story!.lieutenant}:${e.lieutenant}`]
              : [],
        ),
      ),
      ...(told.stepIns ?? []).flatMap((s) =>
        s.risk && s.person ? [`dead:${s.person}`] : [],
      ),
      `act:${told.id}:hunt`,
    ];
    const ordinary = CAMPAIGN.stories.filter((s) => !s.finale);
    // A finale looks back on the stories told before it (spec 029), and is given a few of them, with the sign.
    const looks = story.finale ? [story, ...ordinary] : [story];
    const set = new Set([
      ...looks.flatMap(settled),
      ...(story.finale
        ? [
            ...ordinary.map((s) => `trial:${s.id}`),
            ...HANDS.map((h) => `sign:${h.id.replace('villain-hand-', '')}`),
            'sign-named',
          ]
        : []),
    ]);
    const known = (flag: string) => {
      const [head, ...rest] = flag.split(':');
      const tail = rest.join(':');
      if (head === 'told')
        return looks.some((s) => scenesOf(s.id).some((x) => x.id === tail));
      if (head === 'lost') return people.has(tail);
      if (['over', 'won', 'end', 'fate'].includes(head))
        return CAMPAIGN.stories.some((s) => s.id === rest[0]);
      return set.has(flag);
    };
    const asked: Read[] = [
      ...scenes.flatMap((s): Read[] => [
        ...(s.story!.when ? [[s.id, s.story!.when] as Read] : []),
        ...Object.values(s.nodes).flatMap((n) =>
          n.options.flatMap((o) => (o.if ? [[s.id, o.if] as Read] : [])),
        ),
      ]),
      ...(story.rumours ?? []).flatMap((r) =>
        r.when ? [[r.id, r.when] as Read] : [],
      ),
      ...(story.stepIns ?? []).map((s): Read => [s.id, s.when]),
      ...written(en, story.id).flatMap(([path, text]) =>
        conditions(text).map((c): Read => [path, c]),
      ),
    ];
    for (const [path, condition] of asked)
      for (const flag of flagsIn(condition))
        expect(known(flag), `${path}: ${flag}`).toBe(true);
  });

  it('says the same in both languages: names, conditions, paragraphs', () => {
    const english = new Map(written(en, story.id));
    const french = written(fr, story.id);
    expect(french.map(([p]) => p).sort()).toEqual([...english.keys()].sort());
    for (const [path, text] of french) {
      const other = english.get(path)!;
      expect(names(text), path).toEqual(names(other));
      expect(conditions(text), path).toEqual(conditions(other));
      expect(text.split('\n\n').length, path).toBe(other.split('\n\n').length);
    }
  });

  it('writes every outcome of every option, without a digit', () => {
    for (const texts of [fr, en]) {
      for (const s of scenes)
        for (const [id, node] of Object.entries(s.nodes)) {
          const told = texts.situations[s.id].nodes[id];
          expect(told.text.length, `${s.id}.${id}`).toBeGreaterThan(60);
          expect(told.text.length, `${s.id}.${id}`).toBeLessThan(1100);
          for (const o of node.options) {
            expect(told.options[o.id], `${s.id}.${o.id}`).toBeTruthy();
            for (const outcome of Object.keys(o.outcomes))
              expect(
                told.outcomes[o.id][outcome as keyof typeof o.outcomes],
                `${s.id}.${o.id}.${outcome}`,
              ).toBeTruthy();
          }
        }
      for (const [path, text] of written(texts, story.id))
        expect(
          text.replace(/\[\[[^?\]]+\?/g, '').replace(/\{\w+\}/g, ''),
          path,
        ).not.toMatch(/\d/);
    }
  });
});
