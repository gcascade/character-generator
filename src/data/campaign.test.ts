/**
 * Campaign content (spec 018, stages 1 to 4): every situation is a well-formed graph,
 * both languages say the same things with the same placeholders, and French
 * follows the project's rules.
 */
import { CAMPAIGN, CAMPAIGN_TEXTS, ARENA } from '../content/data';
import { AILMENTS, WOUNDS } from '../types/arena';
import {
  DIRE_FAMILY,
  PASSIVES,
  PLACE_KINDS,
  ROLLED_OUTCOMES,
  SEASONS,
  type DireFamily,
  type Effect,
  type Situation,
} from '../types/campaign';

const { situations } = CAMPAIGN;
const en = CAMPAIGN_TEXTS.en;
const fr = CAMPAIGN_TEXTS.fr;

const params = (text: string) =>
  [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

/** Every string under a value, with its path. */
const strings = (value: unknown, path = ''): [string, string][] => {
  if (typeof value === 'string') return [[path, value]];
  if (Array.isArray(value)) {
    return value.flatMap((v, i) => strings(v, `${path}[${i}]`));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) =>
      strings(v, path ? `${path}.${k}` : k),
    );
  }
  return [];
};

const sentences = (text: string) =>
  text
    .replace(/["«»\u202f]/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean).length;

const effectsOf = (s: Situation): Effect[] =>
  Object.values(s.nodes).flatMap((n) =>
    n.options.flatMap((o) =>
      Object.values(o.outcomes).flatMap((r) => r?.effects ?? []),
    ),
  );

describe('campaign content (spec 018)', () => {
  it('has the stage-1 minimum counts', () => {
    const climaxes = situations.filter((s) => s.kind === 'climax');
    expect(situations.length - climaxes.length).toBeGreaterThanOrEqual(24);
    expect(climaxes.length).toBeGreaterThanOrEqual(6);
    expect(CAMPAIGN.villains.length).toBeGreaterThanOrEqual(6);
    expect(CAMPAIGN.goals.length).toBeGreaterThanOrEqual(6);
    expect(new Set(situations.map((s) => s.id)).size).toBe(situations.length);
  });

  it('gives every option its four outcomes (or one automatic), and every next a node', () => {
    for (const s of situations) {
      for (const [id, node] of Object.entries(s.nodes)) {
        // A boss's `beaten` node is a single automatic close.
        const min = s.kind === 'boss' && id === 'beaten' ? 1 : 2;
        expect(node.options.length, `${s.id}.${id}`).toBeGreaterThanOrEqual(
          min,
        );
        expect(node.options.length, `${s.id}.${id}`).toBeLessThanOrEqual(3);
        for (const o of node.options) {
          const keys = Object.keys(o.outcomes).sort();
          if (o.outcomes.auto) expect(keys, o.id).toEqual(['auto']);
          else {
            expect(keys, `${s.id}.${o.id}`).toEqual(
              [...ROLLED_OUTCOMES].sort(),
            );
            expect(o.skill, `${s.id}.${o.id}`).toBeTruthy();
          }
          for (const r of Object.values(o.outcomes)) {
            if (r?.next)
              expect(s.nodes, `${s.id}.${o.id}`).toHaveProperty(r.next);
          }
        }
      }
    }
  });

  it('reaches every node from the start, in 1 to 4 steps (bosses: 3 to 5, then beaten)', () => {
    for (const s of situations) {
      const boss = s.kind === 'boss';
      // The pressure, not an outcome, leads to a boss's `beaten` node.
      const seen = new Set(boss ? [s.start, 'beaten'] : [s.start]);
      let frontier = [s.start];
      let depth = 1;
      while (frontier.length) {
        const next = frontier
          .flatMap((id) => s.nodes[id].options)
          .flatMap((o) => Object.values(o.outcomes).map((r) => r?.next))
          .filter((id): id is string => !!id && !seen.has(id));
        next.forEach((id) => seen.add(id));
        if (next.length) depth++;
        frontier = [...new Set(next)];
      }
      expect([...seen].sort(), s.id).toEqual(Object.keys(s.nodes).sort());
      if (boss) {
        expect(depth, s.id).toBeGreaterThanOrEqual(3);
        expect(depth, s.id).toBeLessThanOrEqual(5);
      } else expect(depth, s.id).toBeLessThanOrEqual(4);
    }
  });

  it('ends every climax path with an arc ending', () => {
    for (const s of situations.filter(
      (x) => x.kind === 'climax' || x.stages.includes('climax'),
    )) {
      for (const node of Object.values(s.nodes)) {
        for (const o of node.options) {
          for (const r of Object.values(o.outcomes)) {
            if (!r?.next) expect(r?.ending, `${s.id}.${o.id}`).toBeTruthy();
          }
        }
      }
    }
  });

  it('only names dire states, wounds, ailments and items that exist', () => {
    const items = new Set(ARENA.items.map((i) => i.id));
    for (const s of situations) {
      for (const e of effectsOf(s)) {
        if ('dire' in e) expect(DIRE_FAMILY, s.id).toHaveProperty(e.dire);
        if ('wound' in e) expect(WOUNDS, s.id).toContain(e.wound);
        if ('ailment' in e) expect(AILMENTS, s.id).toContain(e.ailment);
        if ('item' in e)
          expect(items.has(e.item), `${s.id} ${e.item}`).toBe(true);
        if ('cure' in e && e.cure in DIRE_FAMILY) {
          expect(DIRE_FAMILY, s.id).toHaveProperty(e.cure);
        }
      }
      for (const node of Object.values(s.nodes)) {
        for (const o of node.options) {
          if (o.needs?.item) expect(items.has(o.needs.item)).toBe(true);
        }
      }
    }
    for (const id of Object.keys(en.items)) {
      expect(items.has(id), id).toBe(true);
    }
    for (const kit of Object.values(CAMPAIGN.kits)) {
      for (const id of kit) expect(items.has(id), id).toBe(true);
    }
  });

  it('offers remedies for every dire family, and critical failures that set dire states', () => {
    const cured = new Set<DireFamily>();
    for (const s of situations) {
      for (const e of effectsOf(s)) {
        if (!('cure' in e)) continue;
        if (e.cure === 'all' || e.cure === 'body') cured.add('body');
        if (e.cure === 'all') cured.add('magic');
        if (e.cure in DIRE_FAMILY)
          cured.add(DIRE_FAMILY[e.cure as keyof typeof DIRE_FAMILY]);
      }
    }
    expect([...cured].sort()).toEqual(['body', 'magic', 'standing']);
    const remedies = situations.filter((s) => s.when?.dire);
    expect(remedies.length).toBeGreaterThanOrEqual(6);
    const set = new Set(
      situations
        .flatMap(effectsOf)
        .flatMap((e) => ('dire' in e ? [e.dire] : [])),
    );
    for (const id of [
      'deathsDoor',
      'gravelyIll',
      'cursed',
      'outlawed',
      'swornEnemy',
    ]) {
      expect(set, id).toContain(id);
    }
  });

  it('has the same texts and placeholders in both languages', () => {
    const enStrings = new Map(strings(en));
    const frStrings = new Map(strings(fr));
    expect([...frStrings.keys()].sort()).toEqual([...enStrings.keys()].sort());
    for (const [path, text] of enStrings) {
      expect(params(frStrings.get(path)!), path).toEqual(params(text));
    }
    for (const s of situations) {
      const texts = en.situations[s.id];
      expect(texts, s.id).toBeTruthy();
      for (const [id, node] of Object.entries(s.nodes)) {
        const t = texts.nodes[id];
        expect(t.text, `${s.id}.${id}`).toBeTruthy();
        for (const o of node.options) {
          expect(t.options[o.id], `${s.id}.${o.id}`).toBeTruthy();
          expect(Object.keys(t.outcomes[o.id]).sort()).toEqual(
            Object.keys(o.outcomes).sort(),
          );
        }
      }
    }
    for (const v of CAMPAIGN.villains)
      expect(en.villains[v.id]?.name).toBeTruthy();
    for (const g of CAMPAIGN.goals) expect(en.goals[g.id]?.title).toBeTruthy();
  });

  it('only uses the placeholders each kind of text can fill', () => {
    const allowed = new Set(['actor', 'other', 'villain']);
    for (const s of situations) {
      const named = s.when?.members?.min && s.when.members.min >= 2;
      for (const [path, text] of strings(en.situations[s.id])) {
        for (const p of params(text))
          expect(allowed, `${s.id} ${path}`).toContain(p);
        if (text.includes('{other}')) {
          expect(
            named || s.scope === 'personal',
            `${s.id} ${path}`,
          ).toBeTruthy();
          expect(s.kind, s.id).not.toBe('climax');
        }
      }
      // A party scene is told before anyone acts.
      if (s.scope === 'party') {
        for (const node of Object.values(en.situations[s.id].nodes)) {
          expect(node.text, s.id).not.toMatch(/\{(actor|other)\}/);
        }
      }
    }
  });

  it.each(['en', 'fr'] as const)(
    'keeps texts medium length in %s: scenes in 4–6 sentences, outcomes in 2–3',
    (locale) => {
      const texts = CAMPAIGN_TEXTS[locale];
      for (const s of situations) {
        for (const [id, node] of Object.entries(texts.situations[s.id].nodes)) {
          const count = sentences(node.text);
          const [low, high] = id === s.start ? [4, 6] : [2, 6];
          expect(count, `${s.id}.${id}`).toBeGreaterThanOrEqual(low);
          expect(count, `${s.id}.${id}`).toBeLessThanOrEqual(high);
          for (const [option, outcomes] of Object.entries(node.outcomes)) {
            for (const [outcome, text] of Object.entries(outcomes)) {
              const n = sentences(text!);
              const max = outcome === 'auto' ? 4 : 3;
              expect(n, `${s.id}.${option}.${outcome}`).toBeGreaterThanOrEqual(
                2,
              );
              expect(n, `${s.id}.${option}.${outcome}`).toBeLessThanOrEqual(
                max,
              );
            }
          }
        }
      }
    },
  );

  it('follows French rules: typography, no elision before a name, neutral forms', () => {
    for (const [path, text] of strings(fr)) {
      expect(text, path).not.toMatch(/ [:;!?»]|« /);
      expect(text, path).not.toMatch(
        /(?<!\p{L})(de|que|le|la|ne|se|du|jusque|lorsque|puisque) \{(actor|other|villain)\}/iu,
      );
      expect(text, path).not.toMatch(
        /(?<!\p{L})(qu|d|l|jusqu|lorsqu|puisqu)'\{/iu,
      );
      expect(text, path).not.toMatch(/\biels?\b|·|\w\.e\b|\(e\)/i);
      // Place names carry their own article ("la forêt de Brumeval"): never after à, de, le…
      expect(text, path).not.toMatch(
        /(?<!\p{L})(à|de|du|des|le|la|les|au|aux)\s\{place\}/iu,
      );
    }
  });

  it('writes three forms in every per-actor selection', () => {
    for (const locale of [en, fr]) {
      for (const [path, text] of strings(locale)) {
        for (const m of text.matchAll(/\{\{(\w+):([^{}]*)\}\}/g)) {
          expect(['actor', 'other'], path).toContain(m[1]);
          expect(m[2].split('|'), path).toHaveLength(3);
        }
      }
    }
  });

  it('names every kind of place in both languages, and maps every party hook place (stage 2)', () => {
    for (const kind of PLACE_KINDS) {
      const data = CAMPAIGN.places[kind];
      expect(data, kind).toBeTruthy();
      expect(data.names, kind).toBeGreaterThanOrEqual(12);
      expect(en.places[kind]).toHaveLength(data.names);
      expect(fr.places[kind]).toHaveLength(data.names);
      expect(new Set(en.places[kind]).size).toBe(data.names);
      expect(en.roads.prompt[kind], kind).toBeTruthy();
      const [min, max] = data.travel;
      expect(min).toBeGreaterThanOrEqual(1);
      expect(max).toBeGreaterThanOrEqual(min);
    }
    for (const kind of Object.values(CAMPAIGN.hookPlaces)) {
      expect(PLACE_KINDS).toContain(kind);
    }
    for (const line of [en.roads.took, en.roads.back, fr.roads.took]) {
      expect(params(line)).toEqual(['place']);
    }
  });

  it('only names seasons and places that exist (stage 2)', () => {
    const seasonal = (tag: string) =>
      !tag.startsWith('season.') ||
      SEASONS.includes(tag.slice(7) as (typeof SEASONS)[number]);
    for (const s of situations) {
      for (const k of s.places ?? []) expect(PLACE_KINDS, s.id).toContain(k);
      for (const k of s.seasons ?? []) expect(SEASONS, s.id).toContain(k);
      for (const node of Object.values(s.nodes)) {
        for (const o of node.options) {
          for (const tag of Object.keys(o.bonusFor ?? {}))
            expect(seasonal(tag), `${s.id}.${o.id} ${tag}`).toBe(true);
          if (o.needs?.season) expect(SEASONS).toContain(o.needs.season);
        }
      }
    }
  });

  it('gives every place at least two situations at the start and in the middle of an arc (stage 2)', () => {
    for (const kind of PLACE_KINDS) {
      for (const stage of ['opening', 'middle'] as const) {
        const here = situations.filter(
          (s) =>
            s.kind !== 'climax' &&
            s.stages.includes(stage) &&
            !s.seasons &&
            !s.when &&
            (!s.places || s.places.includes(kind)),
        );
        expect(here.length, `${kind} ${stage}`).toBeGreaterThanOrEqual(2);
      }
    }
    // Every season has its own situations, and hunger its remedies.
    for (const season of SEASONS) {
      expect(
        situations.filter((s) => s.seasons?.includes(season)).length,
        season,
      ).toBeGreaterThanOrEqual(2);
    }
    expect(
      situations.filter((s) => s.when?.noSupplies).length,
    ).toBeGreaterThanOrEqual(4);
  });

  it('tells time in every voice (stage 2)', () => {
    const lines = [
      ...[1, 2, 3].map((n) => `announce-villain-${n}`),
      'announce-swift',
      'announce-hungry',
      ...SEASONS.map((s) => `announce-season-${s}`),
    ];
    for (const texts of [en, fr]) {
      for (const voice of Object.values(texts.narrator)) {
        for (const line of lines) {
          expect(
            (voice as Record<string, string[]>)[line]?.length,
            line,
          ).toBeGreaterThan(0);
        }
      }
    }
  });

  describe('stage 4: bosses, recruits, tensions, splitting', () => {
    const options = situations.flatMap((s) =>
      Object.values(s.nodes).flatMap((n) => n.options),
    );
    const bosses = situations.filter((s) => s.kind === 'boss');

    it('has eight bosses of 3 to 5 steps that their pressure can beat', () => {
      expect(bosses).toHaveLength(8);
      expect(bosses.filter((s) => s.stages.includes('climax'))).toHaveLength(5);
      for (const s of bosses) {
        const steps = Object.keys(s.nodes).filter((id) => id !== 'beaten');
        expect(steps.length, s.id).toBeGreaterThanOrEqual(3);
        expect(steps.length, s.id).toBeLessThanOrEqual(5);
        expect(s.threshold, s.id).toBeGreaterThan(0);
        // Critical successes (+2 each) beat it before its last step.
        expect(2 * (steps.length - 1), s.id).toBeGreaterThanOrEqual(
          s.threshold!,
        );
        const close = s.nodes.beaten.options;
        expect(close, s.id).toHaveLength(1);
        expect(close[0].outcomes.auto, s.id).toBeTruthy();
        if (s.stages.includes('climax')) {
          expect(close[0].outcomes.auto?.ending, s.id).toBe('victory');
        }
        for (const id of steps) {
          const n = s.nodes[id].options.length;
          expect(n, `${s.id}.${id}`).toBeGreaterThanOrEqual(2);
        }
      }
      const ids = new Set(bosses.map((s) => s.id));
      const villainBosses = CAMPAIGN.villains.filter((v) => v.bossId);
      expect(villainBosses).toHaveLength(CAMPAIGN.villains.length - 1);
      for (const v of villainBosses)
        expect(ids.has(v.bossId!), v.id).toBe(true);
    });

    it('lends passives through items that exist, and asks only for passives an item gives', () => {
      const items = new Set(ARENA.items.map((i) => i.id));
      const given = new Set<string>();
      for (const [item, passives] of Object.entries(CAMPAIGN.passives)) {
        expect(items.has(item), item).toBe(true);
        for (const p of passives) {
          expect(PASSIVES, item).toContain(p);
          given.add(p);
        }
      }
      for (const o of options) {
        if (o.needs?.passive)
          expect(given.has(o.needs.passive), o.id).toBe(true);
      }
    });

    it('spreads notable options, clashes, refusals and passives', () => {
      const passive = (o: (typeof options)[number]) =>
        Object.keys(o.bonusFor ?? {}).some((k) =>
          (PASSIVES as readonly string[]).includes(k),
        );
      expect(options.filter((o) => o.notable).length).toBeGreaterThanOrEqual(
        40,
      );
      expect(
        options.filter((o) => o.clashes?.length).length,
      ).toBeGreaterThanOrEqual(20);
      expect(
        options.filter((o) => o.forbids?.length).length,
      ).toBeGreaterThanOrEqual(15);
      expect(options.filter(passive).length).toBeGreaterThanOrEqual(15);
      expect(
        options.filter((o) => o.needs?.passive).length,
      ).toBeGreaterThanOrEqual(6);
      for (const o of options) {
        if (o.notable) expect(o.outcomes.auto, o.id).toBeUndefined();
      }
    });

    it('has recruits, betrayals, errands and members sent away', () => {
      const recruits = situations.filter((s) => s.when?.recruit);
      expect(recruits.length).toBeGreaterThanOrEqual(8);
      expect(
        recruits.filter((s) => s.when?.recruit === 'collection').length,
      ).toBeGreaterThanOrEqual(1);
      expect(
        recruits.filter((s) => s.when?.desperate).length,
      ).toBeGreaterThanOrEqual(1);
      const taverns = CAMPAIGN.buildings.tavern.situations ?? [];
      expect(
        recruits.filter((s) => taverns.includes(s.id)).length,
      ).toBeGreaterThanOrEqual(2);
      for (const s of recruits) {
        expect(s.scope, s.id).toBe('personal');
        const results = Object.values(s.nodes).flatMap((n) =>
          n.options.flatMap((o) => Object.values(o.outcomes)),
        );
        // The offer comes after the scene: only results that end it make one.
        for (const r of results) {
          if (r?.effects.some((e) => 'recruit' in e))
            expect(r.next, s.id).toBeUndefined();
        }
        expect(
          results.some((r) => r?.effects.some((e) => 'recruit' in e)),
          s.id,
        ).toBe(true);
      }
      for (const s of situations.filter((x) => !x.when?.recruit)) {
        expect(
          effectsOf(s).some((e) => 'recruit' in e),
          s.id,
        ).toBe(false);
      }
      const betrayals = situations.filter((s) => s.when?.betrayer);
      expect(betrayals.length).toBeGreaterThanOrEqual(2);
      for (const s of betrayals) {
        expect(s.scope, s.id).toBe('personal');
        expect(
          effectsOf(s).some((e) => 'leave' in e),
          s.id,
        ).toBe(true);
      }
      const errands = situations.filter((s) => s.kind === 'errand');
      expect(errands.length).toBeGreaterThanOrEqual(6);
      for (const s of errands) expect(s.scope, s.id).toBe('personal');
      const away = situations.filter((s) =>
        effectsOf(s).some((e) => 'away' in e),
      );
      expect(away.length).toBeGreaterThanOrEqual(4);
      for (const s of away) {
        expect(s.scope, s.id).toBe('personal');
        expect(s.when?.members?.min, s.id).toBeGreaterThanOrEqual(2);
      }
    });

    it('announces bosses, recruits, departures, betrayals and returns in every voice', () => {
      const lines = ['boss', 'recruit', 'departure', 'betrayal', 'rejoin'].map(
        (a) => `announce-${a}`,
      );
      for (const texts of [en, fr]) {
        for (const voice of Object.values(texts.narrator)) {
          for (const line of lines) {
            expect(
              (voice as Record<string, string[]>)[line]?.length,
              line,
            ).toBeGreaterThan(0);
          }
        }
      }
    });

    it('opens campaigns and arcs in both languages', () => {
      for (const texts of [en, fr]) {
        const o = texts.openings;
        expect(o.prologue.length).toBeGreaterThan(0);
        for (const line of o.prologue)
          expect(params(line)).toEqual(['place', 'season']);
        for (const line of o.arc)
          expect(params(line)).toEqual(['place', 'season']);
        for (const line of o.members.many)
          expect(params(line)).toEqual(['count']);
        expect(params(o.member)).toEqual(['class', 'name', 'race']);
        for (const line of [o.still, o.alone, o.missing])
          expect(params(line)).toEqual(['names']);
        for (const season of SEASONS) expect(o.seasons[season]).toBeTruthy();
      }
    });
  });
});
