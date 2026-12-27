/**
 * Campaign content (spec 018, stages 1 to 4): every situation is a well-formed graph,
 * both languages say the same things with the same placeholders, and French
 * follows the project's rules.
 */
import { CAMPAIGN, CAMPAIGN_TEXTS, ARENA } from '../content/data';
import { AILMENTS, WOUNDS } from '../types/arena';
import { PLOT_RULES } from '../content/campaignPlot';
import {
  ACTS,
  CAMP_ACTIONS,
  CLUE_KINDS,
  DIRE_FAMILY,
  PASSIVES,
  PLACE_KINDS,
  ROLLED_OUTCOMES,
  SEASONS,
  type DireFamily,
  type Effect,
  type Situation,
  type AlignmentPart,
  type CastRole,
  type Fate,
  MOVES,
  INJURIES,
  AFFLICTION_TAGS,
  THREAD_KINDS,
  CAMP_KINDS,
  HAND_HINTS,
  HAND_MOVES,
  type ThreadKind,
} from '../types/campaign';
import enUi from './locales/en/ui.json';
import frUi from './locales/fr/ui.json';
import fragments from './content/fragments.json';
import { CharacterClasses } from '../types/character';

const { situations } = CAMPAIGN;
const en = CAMPAIGN_TEXTS.en;
const fr = CAMPAIGN_TEXTS.fr;

const params = (text: string) =>
  [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort();

/** Every string under a value, with its path. */
/** Spec 028: every reading of a text at once, its conditions' marks (`[[flag?yes::no]]`) taken off. */
const bare = (text: string) =>
  text.replace(/\[\[[^?\]]+\?|\]\]/g, '').replaceAll('::', '\n');

const strings = (value: unknown, path = ''): [string, string][] => {
  if (typeof value === 'string') return [[path, bare(value)]];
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

/** Whether a scene deals with a stage 5 mark (by its effects or its condition). */
/** Spec 022 stage 2: where an outcome leads, whatever the mood (`next`, `nextBy`). */
const nextsOf = (
  r: { next?: string; nextBy?: Partial<Record<string, string>> } | undefined,
) =>
  r
    ? [...new Set([r.next, ...Object.values(r.nextBy ?? {})])].filter(
        (x): x is string => !!x,
      )
    : [];

const usesMark = (s: Situation, key: 'debt' | 'favour' | 'rival') =>
  Boolean(s.when?.[key]) || effectsOf(s).some((e) => key in e);

const isClimaxOrBoss = (s: Situation) =>
  s.kind === 'climax' || s.kind === 'boss';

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
        // Spec 020 stage 2: an option opened by a clue stands in its partner's place, never beside it.
        const shown = node.options.filter((o) => !o.needs?.clue);
        // Spec 022 stage 2: a conversation's exchanges offer up to four replies.
        expect(shown.length, `${s.id}.${id}`).toBeLessThanOrEqual(
          (s.talk && node.dialogue && id !== s.start) ||
            // Spec 027 stage 3: what becomes of a relic is one of four things.
            s.when?.relic?.step === 'choice'
            ? 4
            : 3,
        );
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
            for (const next of nextsOf(r))
              expect(s.nodes, `${s.id}.${o.id}`).toHaveProperty(next);
          }
        }
      }
    }
  });

  it('reaches every node from the start, in 1 to 4 steps (bosses: 3 to 5, then beaten)', () => {
    for (const s of situations) {
      const boss = s.kind === 'boss';
      // The pressure, not an outcome, leads to a boss's `beaten` node.
      // Rules 33: a duel moves to its own grounds by a draw, not by an outcome.
      const grounds = Object.keys(s.nodes).filter((n) => s.nodes[n].ground);
      // Rules 38: a known way in opens the fight on a node of its own.
      const ways = Object.keys(s.nodes).filter((n) => s.nodes[n].way);
      const seen = new Set(
        boss ? [s.start, 'beaten'] : [s.start, ...grounds, ...ways],
      );
      let frontier = [s.start];
      let depth = 1;
      while (frontier.length) {
        const next = frontier
          .flatMap((id) => s.nodes[id].options)
          .flatMap((o) => Object.values(o.outcomes).flatMap(nextsOf))
          .filter((id) => !seen.has(id));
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
          // A shared duel's grounds are told with the duel's words; an adversary's own have texts (spec 027).
          if (node.ground && !s.villain)
            expect(t.outcomes[o.id], o.id).toBeUndefined();
          else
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
    // Stage 5: cast scenes also name their side character.
    const withCast = new Set([...allowed, 'npc', 'npcRole']);
    for (const s of situations) {
      const named = s.when?.members?.min && s.when.members.min >= 2;
      // Spec 020 stage 4: lieutenant scenes name the lieutenant, revenge scenes the sworn enemy, hostage scenes the
      // side character held.
      const fill = new Set([
        ...(s.when?.cast || s.when?.move === 'hostage' ? withCast : allowed),
        ...(s.when?.lieutenant ? ['lieutenant'] : []),
        ...(s.when?.sworn ? ['foe', 'Foe'] : []),
        // Spec 021 stage 3: recovery scenes name the lost item.
        ...(s.when?.lost ? ['theLost', 'TheLost'] : []),
        // Stage 5: scenes about a debt or a favour name the creditor, rival scenes the rival company.
        ...(usesMark(s, 'debt') || usesMark(s, 'favour')
          ? ['creditor', 'Creditor']
          : []),
        ...(usesMark(s, 'rival') ? ['rival', 'Rival'] : []),
        // Spec 024 (rules 28): the fight against the rival company names it.
        ...(s.rivalFight ? ['rival', 'Rival'] : []),
        // Spec 021 stage 5: street scenes name the town's ruler and the faction they are about.
        ...(CAMPAIGN.streets.includes(s.id) ? ['ruler', 'Ruler'] : []),
        ...(s.when?.townFaction ? ['faction', 'Faction'] : []),
        // Spec 023 stage 1: personal quest scenes name the quest's figure and the member's own aim, past or flaw.
        ...(s.when?.thread
          ? [
              'figure',
              'Figure',
              'theFigure',
              'TheFigure',
              'aim',
              'past',
              'flaw',
            ]
          : []),
        // Spec 026 stage 2: a trace names the earlier company, its adversary, its tale and the person met or lost.
        ...(s.when?.trace
          ? [
              'oldCompany',
              'oldVillain',
              'oldQuest',
              'oldPlace',
              ...(s.when.trace.kind === 'veteran' ? ['veteran'] : []),
              ...(s.when.trace.kind === 'grave' ? ['fallen'] : []),
            ]
          : []),
        // Spec 027 stage 3: a relic's scene names it, and who wants it.
        ...(s.when?.relic || s.when?.trace?.kind === 'relic'
          ? ['theRelic', 'TheRelic', 'aRelic', 'ARelic', 'seeker', 'Seeker']
          : []),
        // Spec 029: a finale's scenes show the sign at the foot of the letters.
        ...(CAMPAIGN.stories.find((t) => t.id === s.story?.id)?.finale
          ? ['sign', 'Sign']
          : []),
      ]);
      for (const [path, text] of strings(en.situations[s.id])) {
        for (const p of params(text))
          expect(fill, `${s.id} ${path}`).toContain(p);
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
      // Spec 028: a written story's scenes have their own measure (`stories.test.ts`).
      for (const s of situations.filter((x) => !x.story)) {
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
        /(?<!\p{L})(de|que|le|la|ne|se|du|jusque|lorsque|puisque) \{(actor|other|villain|npc|name|friend|creditor|Creditor|rival|Rival|lieutenant|foe|veteran|fallen|oldVillain)\}/iu,
      );
      expect(text, path).not.toMatch(
        /(?<!\p{L})(qu|d|l|jusqu|lorsqu|puisqu)'\{/iu,
      );
      expect(text, path).not.toMatch(/\biels?\b|·|\w\.e\b|\(e\)/i);
      // Place names carry their own article ("la forêt de Brumeval"): never after à, de, le…
      expect(text, path).not.toMatch(
        /(?<!\p{L})(à|de|du|des|le|la|les|au|aux)\s\{(place|rival|Rival|person|Person|figure|Figure|theFigure|TheFigure|aim|past|flaw|oldCompany|oldQuest|oldPlace|theRelic|aRelic|seeker)\}/iu,
      );
    }
  });

  it('leaves no English in the French texts (maintainer feedback: an untranslated clue)', () => {
    for (const [path, text] of strings(fr)) {
      expect(text, path).not.toMatch(
        /\b(the|and|with|what|their|your|you|was)\b/,
      );
    }
    for (const [path, text] of strings(en)) {
      expect(text, path).not.toMatch(/\b(les|une|est|vous|dans|avec)\b/);
    }
  });

  it('never makes a participle or adjective agree with a name whose gender it cannot know', () => {
    // "{actor} est allé", "{villain} n'est pas resté", "{actor} revient fatigué": the name's gender varies, so such
    // texts say it otherwise (or use a {{actor:m|f|n}} selection). Spec 022: more verbs and placeholders.
    const agreeing =
      /\{(actor|other|villain|npc|name|lieutenant|creditor|foe|ruler|member|first|Actor|Other|Villain|Npc|Name|Lieutenant|Creditor|Foe|Ruler|figure|Figure|theFigure|TheFigure|veteran|fallen|oldVillain|oldCompany|theRelic|TheRelic|aRelic|seeker|Seeker)\} (?:n[’']|ne )?(?:est|était|sera|a été|reste|restera|resta|semble|semblait|paraît|devient|revient|reviendra|repart|rentre|ressort|sort|arrive|demeure|part|tombe|finit|s[’']endort|se retrouve|se sent)(?: pas| plus| déjà| bien| trop| tout| enfin| encore| presque| à peine)* (?!jamais|parmi|aussi|ainsi|depuis|puis|lui|sous|aucun|chacun)(?:\p{L}+(?:é|ée|és|ées)|\p{L}{3,}(?:i|ie|is|ies|u|ue)|assis|pris|mis|seul|seule|prêt|prête|fort|forte|sûr|sûre|las|lasse|épuisé|heureux|heureuse|soulagé|ravi|furieux|furieuse|content|contente|blessé|vivant|vivante|mort|morte)(?!\p{L})/u;
    for (const [path, text] of strings(fr)) {
      expect(text, path).not.toMatch(agreeing);
      // Second playtest: "{villain} attend, entouré de lames", "{actor} fuit seul".
      expect(text, path).not.toMatch(
        /\{(actor|other|villain|npc|lieutenant|foe)\}[^.!?;:«»,]{0,30}(, (assis|entouré|accusé|envoyé)(?=[ ,.])|(?<! un| le) seul(?=[,.]))/u,
      );
      // Third playtest: "{other}, marqué par la route", "{other}, vendu à la mine".
      expect(text, path).not.toMatch(
        /\{(actor|other|villain|npc|name|foe)\}, (?:à moitié |tout |déjà )?(?!\p{L}*(?:café|côté|liberté)(?!\p{L}))(?:\p{L}{3,}ée?|couverte?|vendue?|perdue?|assise?)(?!\p{L})/u,
      );
    }
  });

  it('writes three forms in every per-actor selection', () => {
    for (const locale of [en, fr]) {
      for (const [path, text] of strings(locale)) {
        for (const m of text.matchAll(/\{\{(\w+):([^{}]*)\}\}/g)) {
          expect(
            ['actor', 'other', 'lieutenant', 'npc', 'foe'],
            path,
          ).toContain(m[1]);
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
      // Stage 5 villains have no boss of their own.
      expect(villainBosses).toHaveLength(5);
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
        // Maintainer feedback: scenes by season and place kind, then talk of the villain.
        for (const line of [...o.prologue, ...o.arc])
          expect(params(line)).toEqual([]);
        for (const season of SEASONS) {
          expect(o.seasonScenes[season].length).toBeGreaterThanOrEqual(3);
          for (const line of o.seasonScenes[season])
            expect(params(line)).toEqual([]);
        }
        for (const kind of PLACE_KINDS) {
          expect(o.placeScenes[kind].length).toBeGreaterThanOrEqual(2);
          for (const line of o.placeScenes[kind]) {
            expect(line.startsWith('{Place}')).toBe(true);
            expect(params(line)).toEqual(['Place']);
          }
        }
        expect(o.rumours.length).toBeGreaterThanOrEqual(4);
        for (const line of o.rumours) expect(params(line)).toEqual(['villain']);
        for (const line of o.members.many)
          expect(params(line)).toEqual(['count']);
        expect(params(o.member)).toEqual(['class', 'name', 'race']);
        for (const line of [o.still, o.alone, o.missing])
          expect(params(line)).toEqual(['names']);
        for (const season of SEASONS) expect(o.seasons[season]).toBeTruthy();
      }
    });

    it('never makes a place that may be plural the subject of a verb', () => {
      // Maintainer feedback: "les Rapides jumeaux disparaît". Wild places may be plural ("the Twin Rapids"); only
      // town lines (always one town) may use a place as a subject.
      const townOnly =
        /^(narrator\.\w+\.announce-(lair-town|hand-turnTown)|standing\.|prepared\.town(Help|Harm)\.|marks\.standing\.|openings\.placeScenes\.town|closing\.(facts|told|options)\.(town|lair|give\.place|amend\.place))/;
      const after = new Set(
        'behind far with and to as in on for around derrière loin avec à tandis en au sur pour tout'.split(
          ' ',
        ),
      );
      const strings = (o: unknown, path: string): [string, string][] =>
        typeof o === 'string'
          ? [[path, o]]
          : o && typeof o === 'object'
            ? Object.entries(o).flatMap(([k, v]) =>
                strings(v, path ? `${path}.${k}` : k),
              )
            : [];
      for (const texts of [en, fr])
        for (const [path, line] of strings(texts, '')) {
          if (townOnly.test(path)) continue;
          for (const m of line.matchAll(/\{(place|Place)\} (\p{L}+)/gu))
            expect(after.has(m[2]), `${path}: ${line}`).toBe(true);
        }
    });
  });
  describe('stage 5: cast, villains, epilogues', () => {
    const castScenes = situations.filter((s) => s.when?.cast);
    const byRole = (role: CastRole) =>
      castScenes.filter((s) => s.when!.cast!.includes(role));

    it('has eighteen villains and eighteen goals, named in both languages', () => {
      // Spec 023 stage 3: plus three masterminds (hidden hands) and their last goals.
      expect(CAMPAIGN.villains.filter((v) => !v.hand)).toHaveLength(18);
      expect(CAMPAIGN.goals.filter((g) => !g.hand && !g.story)).toHaveLength(
        18,
      );
      expect(CAMPAIGN.villains.filter((v) => v.hand && !v.finale)).toHaveLength(
        3,
      );
      // Spec 029: plus those only a written finale brings.
      expect(
        CAMPAIGN.villains.filter((v) => v.finale).map((v) => v.id),
      ).toEqual(CAMPAIGN.stories.filter((t) => t.finale).map((t) => t.villain));
      for (const v of CAMPAIGN.villains.filter((h) => h.hand && !h.finale))
        expect(
          CAMPAIGN.goals.filter((g) => g.hand === v.id),
          v.id,
        ).toHaveLength(1);
      for (const locale of [en, fr]) {
        for (const v of CAMPAIGN.villains) {
          expect(locale.villains[v.id]?.epithet, v.id).toBeTruthy();
        }
        for (const g of CAMPAIGN.goals) {
          expect(locale.goals[g.id]?.text, g.id).toContain('{villain}');
        }
      }
    });

    it('has at least twenty cast scenes, for every role and both attitudes', () => {
      expect(castScenes.length).toBeGreaterThanOrEqual(20);
      for (const role of ['ally', 'merchant', 'informant', 'rival'] as const) {
        expect(byRole(role).length, role).toBeGreaterThanOrEqual(3);
      }
      const reveals = castScenes.filter(
        (s) =>
          s.when!.cast!.length === 1 &&
          s.when!.cast![0] === 'traitor' &&
          // Spec 024 (rules 28): a showdown comes once the traitor is unmasked.
          !s.when!.unmasked,
      );
      expect(reveals.length).toBeGreaterThanOrEqual(2);
      for (const s of reveals) expect(s.stages).toEqual(['twist']);
      for (const attitude of ['hostile', 'friendly'] as const) {
        expect(
          castScenes.filter((s) => s.when!.attitude === attitude).length,
          attitude,
        ).toBeGreaterThanOrEqual(4);
      }
      for (const s of castScenes) expect(s.scope, s.id).toBe('personal');
    });

    it('names a side character only in cast scenes, and moves attitudes there', () => {
      // Spec 028: a written story's people are its own (`stories.test.ts`).
      for (const s of situations.filter((x) => !x.story)) {
        const texts = strings(en.situations[s.id]).map(([, t]) => t);
        const named = texts.some((t) => /\{npc(Role)?\}/.test(t));
        // Spec 020 stage 4: the side character held as a hostage is named too.
        const cast = !!s.when?.cast || s.when?.move === 'hostage';
        expect(named, s.id).toBe(cast);
        const moves = effectsOf(s).some((e) => 'attitude' in e);
        if (!cast) expect(moves, s.id).toBe(false);
      }
      for (const s of castScenes.filter(
        (x) => x.when!.cast![0] !== 'traitor',
      )) {
        expect(
          effectsOf(s).some((e) => 'attitude' in e),
          s.id,
        ).toBe(true);
      }
    });

    it('writes epilogues for every fate and alignment part, and titles', () => {
      const fates: Fate[] = [
        'free',
        'away',
        'captured',
        'gone',
        'betrayed',
        'dead',
      ];
      const parts: AlignmentPart[] = ['lawful', 'chaotic', 'good', 'evil'];
      for (const locale of [en, fr]) {
        for (const fate of fates) {
          for (const part of parts) {
            const lines = locale.epilogues.fates[fate][part];
            expect(lines.length, `${fate}.${part}`).toBeGreaterThanOrEqual(3);
            for (const line of lines) expect(line).toContain('{name}');
          }
        }
        // Spec 026: several wordings, so two members never sound alike.
        const { title, bond, mourned, classes } = locale.epilogues;
        expect(title.length).toBeGreaterThanOrEqual(8);
        expect(bond.length).toBeGreaterThanOrEqual(8);
        for (const line of title) expect(line).toContain('{title}');
        for (const line of [...bond, ...mourned])
          expect(line).toContain('{friend}');
        for (const c of Object.values(CharacterClasses)) {
          expect(classes[c].length, c).toBeGreaterThanOrEqual(2);
          for (const line of classes[c]) expect(line).toContain('{name}');
        }
        expect(locale.titles.bane).toContain('{villain}');
        // Every quest gives a title of its own, never the villain's name.
        const honours = CAMPAIGN.goals.map((g) => locale.goals[g.id].honour);
        for (const honour of honours) expect(honour).toMatch(/^[^{}\d.]+$/);
        expect(new Set(honours).size).toBe(honours.length);
        expect(locale.titles.veteran).toBeTruthy();
        expect(locale.titles.lastStanding).toBeTruthy();
      }
    });

    it('unmasks traitors in every voice', () => {
      for (const texts of [en, fr]) {
        for (const voice of Object.values(texts.narrator)) {
          const lines = voice['announce-traitor'];
          expect(lines?.length).toBeGreaterThanOrEqual(2);
          for (const line of lines) expect(line).toContain('{npc}');
        }
      }
    });
  });

  describe('plot (spec 020, stage 1)', () => {
    it('announces the hunt and the confrontation in every voice', () => {
      for (const texts of [en, fr]) {
        for (const voice of Object.values(texts.narrator)) {
          for (const act of ['hunt', 'confrontation'] as const) {
            const lines = voice[`announce-act-${act}` as const];
            expect(lines?.length, act).toBeGreaterThanOrEqual(3);
            for (const line of lines) {
              for (const p of params(line))
                expect(['villain', 'goal'], line).toContain(p);
            }
          }
        }
      }
    });

    it('names every act and gives the trail its sentences in both languages', () => {
      for (const texts of [en, fr]) {
        for (const act of ACTS) {
          expect(texts.acts[act].name, act).toBeTruthy();
          expect(texts.acts[act].sentence.length, act).toBeGreaterThanOrEqual(
            2,
          );
          for (const line of texts.acts[act].sentence) {
            expect(params(line), line).toEqual(['villain']);
            expect(line, line).not.toMatch(/\d/);
          }
        }
        expect(texts.acts.lead.opening?.length).toBeGreaterThanOrEqual(2);
      }
    });

    it('tells the vigil: talks by the fire, the watch, the camp actions', () => {
      for (const texts of [en, fr]) {
        const v = texts.vigil;
        for (const lines of [v.closer, v.apart, v.secret]) {
          expect(lines.length).toBeGreaterThanOrEqual(2);
          for (const line of lines) {
            expect(line).toContain('{actor}');
            expect(line).toContain('{other}');
          }
        }
        for (const line of v.alone) expect(params(line)).toEqual(['actor']);
        for (const outcome of ROLLED_OUTCOMES) {
          expect(v.watch[outcome].length, outcome).toBeGreaterThan(0);
          for (const line of v.watch[outcome])
            expect(line).toContain('{actor}');
        }
        for (const line of v.watch['critical-failure']) {
          expect(line).toContain('{other}');
        }
        for (const line of v.camp.tend.cured) expect(line).toContain('{actor}');
        expect(v.camp.tend.rested.length).toBeGreaterThan(0);
        expect(v.camp.mend.length).toBeGreaterThan(0);
        expect(v.options.watch).toContain('{name}');
        for (const action of CAMP_ACTIONS)
          expect(v.options[action]).toBeTruthy();
        expect(v.watchPrompt.length).toBeGreaterThan(0);
        expect(v.campPrompt.length).toBeGreaterThan(0);
      }
    });

    it('only asks for plot rules and acts that exist', () => {
      for (const s of situations) {
        if (s.since !== undefined) {
          expect(Number.isInteger(s.since), s.id).toBe(true);
          expect(s.since, s.id).toBeGreaterThanOrEqual(1);
          expect(s.since, s.id).toBeLessThanOrEqual(PLOT_RULES);
        }
        for (const act of s.acts ?? []) expect(ACTS, s.id).toContain(act);
      }
    });
  });

  describe('plot (spec 020, stage 2)', () => {
    it('gives every villain a weakness, and every clue its four texts in both languages', () => {
      for (const v of CAMPAIGN.villains) {
        const clues = v.clues ?? [];
        expect(
          clues.some((c) => c.kind === 'weakness'),
          v.id,
        ).toBe(true);
        for (const c of clues) {
          expect(CLUE_KINDS, c.id).toContain(c.kind);
          for (const texts of [en, fr]) {
            const t = texts.clues[c.id];
            for (const part of [
              'found',
              'unknown',
              'option',
              'study',
            ] as const) {
              expect(t?.[part], `${c.id}.${part}`).toBeTruthy();
              expect(t[part], `${c.id}.${part}`).not.toMatch(/\d/);
              expect(params(t[part]), `${c.id}.${part}`).toEqual(
                params(en.clues[c.id][part]),
              );
              for (const p of params(t[part])) expect(['villain']).toContain(p);
            }
          }
        }
      }
    });

    it('opens options only in place of a plain partner of the same node', () => {
      let openers = 0;
      for (const s of situations) {
        for (const [id, node] of Object.entries(s.nodes)) {
          for (const o of node.options) {
            if (!o.needs?.clue) continue;
            openers++;
            expect(isClimaxOrBoss(s), `${s.id}.${o.id}`).toBe(true);
            const partner = node.options.find((p) => p.id === o.replaces);
            expect(partner, `${s.id}.${id}.${o.id}`).toBeTruthy();
            expect(partner!.needs?.clue, `${s.id}.${o.id}`).toBeUndefined();
            expect(
              node.options.filter((p) => p.replaces === o.replaces),
              `${s.id}.${o.id}`,
            ).toHaveLength(1);
          }
          for (const o of node.options) {
            for (const kind of [...(o.clues ?? []), ...(o.relies ?? [])])
              expect(CLUE_KINDS).toContain(kind);
            // Rules 21: an option the company chooses for what it does relies on the clues that match it.
            if (o.clues && !o.needs?.clue && s.id !== 'boss-lieutenant')
              expect(o.relies?.length, `${s.id}.${o.id}`).toBeGreaterThan(0);
            if (o.relies)
              expect(new Set(o.relies).size, `${s.id}.${o.id}`).toBe(
                o.relies.length,
              );
          }
        }
      }
      expect(openers).toBeGreaterThanOrEqual(12);
      // Spec 024 (rules 28): the fight against the rival company is not the adversary's: no clue opens it.
      for (const s of situations.filter(
        (x) => x.kind === 'climax' && !x.rivalFight,
      )) {
        const start = s.nodes[s.start].options;
        expect(start.filter((o) => o.needs?.clue).length, s.id).toBe(2);
      }
    });

    it('marks clue scenes as new, two at least per kind', () => {
      for (const kind of CLUE_KINDS) {
        const scenes = situations.filter((s) => s.when?.clue === kind);
        expect(scenes.length, kind).toBeGreaterThanOrEqual(2);
        for (const s of scenes) {
          // Spec 022: conversations retell older clue scenes for newer arcs (stage 2, then the content pass).
          expect(s.talk ? [16, 19] : [2], s.id).toContain(s.since);
          expect(
            effectsOf(s).some((e) => 'clue' in e && e.clue === kind),
            s.id,
          ).toBe(true);
        }
      }
    });

    it('tells the point of no return, the preparation and a clue found, in every voice', () => {
      for (const texts of [en, fr]) {
        for (const voice of Object.values(texts.narrator)) {
          for (const id of [
            'announce-noReturn',
            'announce-prepare',
            'announce-clue',
          ] as const) {
            expect(voice[id]?.length, id).toBeGreaterThanOrEqual(3);
          }
        }
        const n = texts.noReturn;
        expect(n.prompt.length).toBeGreaterThanOrEqual(3);
        for (const text of [
          n.options.strike,
          n.options.prepare,
          ...Object.values(n.hints),
          ...n.told.strike,
          ...n.told.prepare,
          ...n.prompt,
        ]) {
          expect(text).toBeTruthy();
          expect(text).not.toMatch(/\d/);
          for (const p of params(text)) expect(['villain']).toContain(p);
        }
        for (const line of texts.vigil.camp.study) {
          expect(line).toContain('{actor}');
          expect(line).toContain('{clue}');
        }
        expect(texts.vigil.seen.length).toBeGreaterThanOrEqual(4);
        for (const line of texts.vigil.seen) expect(line).not.toMatch(/\d|\{/);
        for (const lines of Object.values(texts.advice))
          for (const line of lines!) expect(line).toContain('{npc}');
      }
    });
  });
});

describe('campaign content, stage 3 (spec 020): exits, leavings, settings', () => {
  const locales = { en, fr } as const;
  /** For each option of a situation, the outcomes that end the scene. */
  const endings = (s: Situation) =>
    Object.values(s.nodes).flatMap((n) =>
      n.options.flatMap((o) =>
        Object.entries(o.outcomes)
          .filter(([, r]) => r && !nextsOf(r).length)
          .map(([outcome]) => [o.id, outcome] as const),
      ),
    );

  it.each(['en', 'fr'] as const)(
    'gives every scene an exit for each outcome that ends it, in %s (SC-003)',
    (locale) => {
      const texts = locales[locale];
      // The last evening's farewell ends on its own words (spec 026).
      for (const s of situations.filter(
        // A written story's scenes end on their own words (spec 028).
        (s) => s.kind !== 'climax' && s.camp !== 'farewell' && !s.story,
      )) {
        const exits = texts.situations[s.id].exits ?? {};
        for (const [option, outcome] of endings(s)) {
          const override = exits[option];
          const line =
            (typeof override === 'object' &&
              override[outcome as keyof typeof override]) ||
            exits[outcome as keyof typeof exits];
          expect(line, `${s.id}.${option}.${outcome}`).toBeTruthy();
          expect(typeof line).toBe('string');
        }
      }
    },
  );

  it('gives every scene a leaving line or a fallback for its kind', () => {
    for (const texts of [en, fr]) {
      for (const s of situations) {
        const own = texts.situations[s.id].leave ?? [];
        expect(
          own.length + (texts.leavings[s.kind]?.length ?? 0),
          s.id,
        ).toBeGreaterThan(0);
      }
      expect(texts.leavings.person.length).toBeGreaterThan(0);
      for (const [kind, lines] of Object.entries(texts.leavings)) {
        for (const line of lines) {
          // Errands are run by one member: their leavings name who comes back.
          const allowed =
            kind === 'person'
              ? ['npc']
              : kind === 'errand'
                ? ['place', 'actor']
                : ['place'];
          for (const p of params(line)) expect(allowed, line).toContain(p);
        }
      }
    }
  });

  it('has a setting for every sky a season can draw, and says what makes it hard', () => {
    const { weights, modifiers } = CAMPAIGN.tuning.sky;
    const words: Record<string, [RegExp, RegExp]> = {
      fog: [/fog/i, /brume/i],
      storm: [/storm|wind/i, /orage|vent/i],
      snow: [/snow/i, /neige/i],
      night: [/night|dark/i, /nuit|noir/i],
    };
    for (const season of SEASONS) {
      const w = weights[season];
      for (const [time, tw] of Object.entries(w.time)) {
        for (const [weather, ww] of Object.entries(w.weather)) {
          if (!tw || !ww) continue;
          for (const [i, texts] of [en, fr].entries()) {
            const lines =
              texts.settings[time as keyof typeof texts.settings]?.[
                weather as keyof typeof w.weather
              ] ?? [];
            expect(lines.length, `${time}.${weather}`).toBeGreaterThan(0);
            for (const line of lines) {
              for (const p of params(line)) expect(['place']).toContain(p);
              for (const part of [time, weather]) {
                if (modifiers[part as keyof typeof modifiers]) {
                  expect(line, `${time}.${weather}`).toMatch(words[part][i]);
                }
              }
            }
          }
        }
      }
    }
    expect(weights.summer.weather.snow).toBe(0);
    expect(weights.winter.weather.snow).toBeGreaterThan(0);
  });

  it('never puts a number in exits, leavings or settings', () => {
    for (const texts of [en, fr]) {
      const lines = [
        ...Object.values(texts.situations).flatMap((s) => [
          ...strings(s.exits ?? {}),
          ...strings(s.leave ?? []),
        ]),
        ...strings(texts.leavings),
        ...strings(texts.settings),
      ];
      for (const [path, line] of lines) expect(line, path).not.toMatch(/\d/);
    }
  });

  it('keeps vague endings out (the miller is the reference)', () => {
    const banned = [
      'drift away with the steam of the soup',
      'He tells {actor} he remembers nothing.',
      'The plans are mouldy. {actor} cannot make sense of what is left.',
      'The letters are in cipher. {actor} cannot break it.',
      'The lock has melted shut. {actor} cannot open it.',
      'The company has to spend the night in the mill anyway.',
    ];
    for (const [path, text] of strings(en.situations)) {
      for (const b of banned) expect(text, path).not.toContain(b);
    }
  });
});

describe('campaign content, stage 4 (spec 020): the adversary', () => {
  const ELIDED =
    /\b(de|que|le|la|ne|se|du|jusque|lorsque|puisque) \{(lieutenant|foe|Foe|npc)\}/i;
  const since4 = situations.filter((s) => s.since === 4);
  const voices = Object.keys(fr.narrator);

  it('gives every adversary people, a scheme, haunts and moves, in both languages', () => {
    expect(CAMPAIGN.villains.filter((v) => !v.finale)).toHaveLength(21);
    const names = new Set<string>();
    for (const v of CAMPAIGN.villains) {
      expect(v.lieutenants?.length, v.id).toBeGreaterThanOrEqual(1);
      expect(v.lieutenants!.length, v.id).toBeLessThanOrEqual(2);
      expect(v.places?.length, v.id).toBeGreaterThanOrEqual(1);
      expect(v.places!.length, v.id).toBeLessThanOrEqual(2);
      expect(v.moves?.length, v.id).toBeGreaterThanOrEqual(4);
      for (const m of v.moves!) expect(MOVES, v.id).toContain(m);
      for (const texts of [en, fr]) {
        expect(texts.villains[v.id].scheme, v.id).toHaveLength(3);
        for (const id of v.lieutenants!) {
          expect(texts.lieutenants[id]?.name, id).toBeTruthy();
          expect(texts.lieutenants[id]?.epithet, id).toBeTruthy();
        }
      }
      for (const name of [
        en.villains[v.id].name,
        ...v.lieutenants!.map((id) => en.lieutenants[id].name),
      ]) {
        expect(names.has(name), name).toBe(false);
        names.add(name);
      }
    }
  });

  it('adds six adversaries and six goals for new arcs only, each with a weakness to find', () => {
    const added = CAMPAIGN.villains.filter((v) => v.since === 4);
    expect(added).toHaveLength(6);
    expect(CAMPAIGN.goals.filter((g) => g.since === 4)).toHaveLength(6);
    for (const v of added) {
      expect(v.clues?.[0]?.kind, v.id).toBe('weakness');
      expect(v.clues!.length, v.id).toBeGreaterThanOrEqual(3);
      for (const texts of [en, fr]) {
        for (const c of v.clues!) {
          for (const part of ['found', 'unknown', 'option', 'study'] as const)
            expect(texts.clues[c.id]?.[part], `${c.id}.${part}`).toBeTruthy();
        }
      }
    }
  });

  it('tells every move in every voice', () => {
    for (const texts of [en, fr]) {
      for (const move of MOVES) {
        for (const voice of voices) {
          const lines =
            texts.narrator[voice]?.[`announce-move-${move}`] ??
            texts.narrator.classic[`announce-move-${move}`];
          expect(lines?.length, `${voice}.${move}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('has lieutenant, move and revenge scenes, each with exits and leavings', () => {
    expect(since4.length).toBeGreaterThanOrEqual(16);
    expect(since4.filter((s) => s.when?.lieutenant).length).toBeGreaterThan(0);
    expect(since4.filter((s) => s.when?.move).length).toBeGreaterThan(0);
    expect(since4.filter((s) => s.when?.sworn).length).toBeGreaterThanOrEqual(
      6,
    );
    for (const s of since4) {
      for (const texts of [en, fr]) {
        expect(texts.situations[s.id]?.exits, s.id).toBeTruthy();
      }
    }
  });

  it('names who swore the company’s ruin wherever a sworn enemy can be made', () => {
    for (const s of situations) {
      const gives = effectsOf(s).some(
        (e) => 'dire' in e && e.dire === 'swornEnemy',
      );
      if (!gives || s.when?.cast) continue;
      expect(s.swornBy, s.id).toBeTruthy();
      for (const texts of [en, fr])
        expect(texts.foes[s.swornBy!]?.name).toBeTruthy();
    }
  });

  it('says what became of the adversary at every ending that is not a victory', () => {
    // Spec 024 (rules 28): after the fight against the rival company, the adversary's fate was drawn before it.
    for (const s of situations.filter(
      (x) => isClimaxOrBoss(x) && !x.rivalFight,
    )) {
      for (const node of Object.values(s.nodes)) {
        for (const option of node.options) {
          for (const [outcome, result] of Object.entries(option.outcomes)) {
            if (!result?.ending || result.ending === 'victory') continue;
            expect(result.fate, `${s.id}.${option.id}.${outcome}`).toBeTruthy();
          }
        }
      }
    }
  });

  it('tells dialogues in both languages, same speakers in the same order', () => {
    const spoken = situations.filter((s) =>
      Object.values(s.nodes).some((n) => n.dialogue),
    );
    expect(spoken.length).toBeGreaterThanOrEqual(16);
    for (const s of spoken) {
      for (const [id, node] of Object.entries(s.nodes)) {
        if (!node.dialogue) continue;
        const a = en.situations[s.id].nodes[id].dialogue!;
        const b = fr.situations[s.id].nodes[id].dialogue!;
        expect(a.length, s.id).toBeGreaterThanOrEqual(2);
        expect(a.length, s.id).toBeLessThanOrEqual(4);
        expect(
          b.map(([who]) => who),
          s.id,
        ).toEqual(a.map(([who]) => who));
        for (const [who] of a) {
          if (who === 'npc') expect(s.when?.cast, s.id).toBeTruthy();
          if (who === 'lieutenant')
            expect(s.when?.lieutenant, s.id).toBeTruthy();
          if (who === 'actor') expect(s.scope, s.id).toBe('personal');
        }
        for (const [, line] of [...a, ...b])
          expect(line, s.id).not.toMatch(/\d/);
        for (const [, line] of b) {
          expect(line, s.id).toMatch(/^«\u202f.*\u202f»$/u);
          expect(line, s.id).not.toMatch(/« | »/);
        }
      }
    }
  });

  it('keeps the French rules for the adversary’s people and sworn enemies', () => {
    for (const [path, text] of [
      ...strings(fr.situations),
      ...strings(fr.narrator),
      ...strings(fr.moves),
      ...strings(fr.openings),
    ]) {
      expect(text, path).not.toMatch(ELIDED);
    }
    for (const [path, text] of [
      ...strings(fr.lieutenants),
      ...strings(fr.foes),
      ...strings(Object.values(fr.villains).map((v) => v.scheme)),
    ]) {
      expect(text, path).not.toMatch(/ [:;!?]/);
      expect(text, path).not.toMatch(/\d/);
    }
  });
});

describe('campaign content, stage 5 (spec 020): lasting consequences', () => {
  const since5 = situations.filter((s) => s.since === 5);
  const fill = (text: string) => params(text);

  it('raises the rules and adds the new scenes', () => {
    expect(PLOT_RULES).toBeGreaterThanOrEqual(5);
    expect(since5.length).toBeGreaterThanOrEqual(30);
    expect(
      situations.filter((s) => (s.since ?? 0) >= 2).length,
    ).toBeGreaterThanOrEqual(60);
    for (const key of ['debt', 'favour', 'rival'] as const)
      expect(
        since5.some((s) => usesMark(s, key)),
        key,
      ).toBe(true);
    for (const key of ['injury', 'standing'] as const)
      expect(
        since5.some((s) => effectsOf(s).some((e) => key in e)),
        key,
      ).toBe(true);
  });

  it('maps every omen to its foretold scene, and every foretold scene to an omen', () => {
    const foretold = situations.filter((s) => s.when?.omen);
    expect(Object.keys(CAMPAIGN.omens).length).toBeGreaterThanOrEqual(6);
    for (const [omen, id] of Object.entries(CAMPAIGN.omens)) {
      expect(
        foretold.map((s) => s.id),
        omen,
      ).toContain(id);
      for (const texts of [en, fr]) {
        expect(texts.omens[omen]?.told, omen).toBeTruthy();
        expect(texts.omens[omen]?.recall, omen).toBeTruthy();
      }
    }
    for (const s of foretold)
      expect(Object.values(CAMPAIGN.omens), s.id).toContain(s.id);
    expect(since5.some((s) => effectsOf(s).some((e) => 'omen' in e))).toBe(
      true,
    );
  });

  it('names creditors, rivals, injuries and standings in both languages', () => {
    for (const texts of [en, fr]) {
      for (const id of CAMPAIGN.creditors) {
        expect(texts.creditors[id]?.name, id).toBeTruthy();
        expect(texts.creditors[id]?.epithet, id).toBeTruthy();
      }
      for (const id of CAMPAIGN.rivals) {
        expect(texts.rivals[id]?.name, id).toBeTruthy();
        expect(texts.rivals[id]?.motto, id).toBeTruthy();
      }
      for (const id of INJURIES) {
        expect(texts.injuries[id]?.name, id).toBeTruthy();
        expect(texts.injuries[id]?.hint, id).toBeTruthy();
        expect(texts.injuries[id]?.epilogue.length, id).toBeGreaterThanOrEqual(
          2,
        );
      }
      for (const word of ['welcome', 'neutral', 'cold', 'barred'] as const)
        expect(texts.standing[word], word).toBeTruthy();
      expect(texts.standing.refused.length).toBeGreaterThanOrEqual(2);
    }
    // Rival companies are plural and carry their article: "les …", "the …".
    for (const id of CAMPAIGN.rivals) {
      expect(fr.rivals[id].name, id).toMatch(/^les /);
      expect(en.rivals[id].name, id).toMatch(/^the /);
    }
  });

  it('gives each favour option a partner of the same node, shown in its place', () => {
    let count = 0;
    for (const s of situations) {
      for (const node of Object.values(s.nodes)) {
        for (const option of node.options) {
          if (!option.favour) continue;
          count++;
          expect(s.since, s.id).toBe(5);
          const partner = node.options.find((o) => o.id === option.replaces);
          expect(partner, `${s.id}.${option.id}`).toBeTruthy();
          expect(partner!.favour, s.id).toBeFalsy();
          expect(option.needs?.clue, s.id).toBeUndefined();
        }
      }
    }
    expect(count).toBeGreaterThanOrEqual(5);
  });

  it('lets only debt, favour and rival scenes give the creditor or the rival a voice', () => {
    for (const s of since5) {
      for (const [id, node] of Object.entries(en.situations[s.id].nodes)) {
        for (const [who] of node.dialogue ?? []) {
          if (who === 'creditor')
            expect(usesMark(s, 'debt') || usesMark(s, 'favour'), s.id).toBe(
              true,
            );
          if (who === 'rival')
            expect(usesMark(s, 'rival'), `${s.id}.${id}`).toBe(true);
        }
      }
    }
  });

  it('keeps marks texts free of digits, in both languages with the same placeholders', () => {
    const sections = ['marks', 'injuries', 'standing', 'omens'] as const;
    for (const section of sections) {
      const a = strings(en[section]);
      const b = new Map(strings(fr[section]));
      for (const [path, text] of a) {
        expect(b.has(path), `${section}.${path}`).toBe(true);
        expect(fill(b.get(path)!), `${section}.${path}`).toEqual(fill(text));
        expect(text, path).not.toMatch(/\d/);
        expect(b.get(path)!, path).not.toMatch(/\d/);
        expect(b.get(path)!, path).not.toMatch(/ [:;!?]/);
      }
    }
  });
});

describe('campaign content, spec 021 stage 1: pace', () => {
  it('tells a complete scheme, a cold trail and its ending in every voice', () => {
    for (const texts of [en, fr]) {
      for (const voice of Object.values(texts.narrator)) {
        for (const id of [
          'announce-scheme-complete',
          'announce-trail-cold',
          'end-cold',
          'end-cold-escaped',
        ] as const) {
          const lines = voice[id];
          expect(lines?.length, id).toBeGreaterThanOrEqual(3);
          for (const text of lines!) {
            expect(text, id).not.toMatch(/\d/);
            for (const p of params(text)) expect(['villain']).toContain(p);
          }
        }
      }
    }
  });
});

describe('campaign content, spec 021 stage 2: the duel', () => {
  const ACTIONS = [
    'press',
    'reinforce',
    'flee',
    'bargain',
    'surrender',
    'sacrifice',
    'turn',
    'lair',
  ];
  const ENDS = [
    'end-escape',
    'end-escape-escaped',
    'end-bittersweet-bargained',
    ...['taken', 'slain', 'broken', 'banished', 'surrendered'].map(
      (f) => `end-victory-${f}`,
    ),
    ...['taken', 'slain', 'broken', 'surrendered'].map(
      (f) => `end-bittersweet-${f}`,
    ),
  ];
  const ALLOWED: Record<string, string[]> = {
    sacrifice: ['lieutenant', 'villain'],
    turn: ['npc', 'villain'],
  };

  it('gives every villain fates and a bargain', () => {
    for (const v of CAMPAIGN.villains) {
      // Spec 029: a finale's adversary may give up of their own accord.
      const fates = [
        'taken',
        'slain',
        'broken',
        'banished',
        ...(v.finale ? ['surrendered'] : []),
      ];
      expect(v.fates?.length, v.id).toBeGreaterThanOrEqual(2);
      expect(v.fates!.length, v.id).toBeLessThanOrEqual(4);
      for (const f of v.fates!) expect(fates, v.id).toContain(f);
      expect(['debt', 'vow', 'curse'], v.id).toContain(v.bargain?.mark);
    }
  });

  it('tells every action and end in every voice, with only the allowed names', () => {
    for (const texts of [en, fr]) {
      for (const [name, voice] of Object.entries(texts.narrator)) {
        const lines = voice as Record<string, string[]>;
        for (const action of ACTIONS) {
          const told = lines[`announce-duel-${action}`];
          expect(told?.length, `${name}.${action}`).toBeGreaterThanOrEqual(3);
          for (const line of told)
            for (const p of params(line))
              expect(ALLOWED[action] ?? ['villain'], line).toContain(p);
        }
        for (const end of ENDS) {
          expect(lines[end]?.length, `${name}.${end}`).toBeGreaterThanOrEqual(
            3,
          );
          for (const line of lines[end])
            for (const p of params(line))
              expect(['villain'], line).toContain(p);
        }
      }
    }
  });

  it('writes the duel’s own texts in both languages, alike', () => {
    for (const texts of [en, fr]) {
      const duel = texts.duel;
      expect(duel.chase.length).toBeGreaterThan(0);
      for (const word of ['falters', 'wavers', 'holds', 'presses'] as const)
        expect(duel.prompt[word].length, word).toBeGreaterThan(0);
      for (const outcome of ROLLED_OUTCOMES)
        expect(duel.exchange[outcome].length, outcome).toBeGreaterThan(0);
      for (const outcome of ['critical-success', 'success'] as const)
        expect(duel.approach[outcome]?.length, outcome).toBeGreaterThan(0);
      for (const mark of ['debt', 'vow', 'curse'] as const)
        expect(duel.bargain.offer[mark].length, mark).toBeGreaterThan(0);
      expect(duel.surrender.offer.length).toBeGreaterThan(0);
    }
    const shape = (value: unknown): unknown =>
      Array.isArray(value)
        ? value.length
        : typeof value === 'object' && value
          ? Object.fromEntries(
              Object.entries(value).map(([k, v]) => [k, shape(v)]),
            )
          : typeof value;
    expect(shape(fr.duel)).toEqual(shape(en.duel));
    for (const [path, text] of strings(en.duel)) {
      const twin = strings(fr.duel).find(([p]) => p === path)?.[1] ?? '';
      expect(params(twin), path).toEqual(params(text));
      for (const p of params(text))
        expect(['actor', 'villain'], path).toContain(p);
      expect(text, path).not.toMatch(/\d/);
    }
    for (const [path, text] of strings(fr.duel))
      expect(text, path).not.toMatch(/\d/);
  });
});

describe('campaign content, spec 021 stage 3: harsher failures', () => {
  const COSTS = ['theft', 'fall', 'flight', 'seizure', 'ally', 'debt', 'name'];
  const ITEMS = ['theft', 'fall', 'flight', 'seizure'];
  const TOLLS = ['seizure', 'ally', 'debt', 'name'];
  const NIGHTS = [
    'noise',
    'visitor',
    'thief',
    'beast',
    'weather',
    'sleepless',
    'sign',
  ];
  const CHOICES: Record<string, string[]> = {
    visitor: ['share', 'send'],
    sleepless: ['sit', 'rest'],
    sign: ['follow-clue', 'follow-hurt', 'ignore'],
  };

  /** Same paths, same placeholders, no digits, French typography. */
  const alike = (a: unknown, b: unknown, where: string) => {
    const twins = new Map(strings(b));
    const ours = strings(a);
    expect(ours.length, where).toBe(twins.size);
    for (const [path, text] of ours) {
      expect(twins.has(path), `${where}${path}`).toBe(true);
      const twin = twins.get(path)!;
      expect(params(twin), `${where}${path}`).toEqual(params(text));
      expect(text, `${where}${path}`).not.toMatch(/\d/);
      expect(twin, `${where}${path}`).not.toMatch(/\d/);
      expect(twin, `${where}${path}`).not.toMatch(/ [:;!?»]|« /);
    }
  };

  it('never makes a lost or taken item the subject of a verb (items may be plural)', () => {
    const after: Record<'en' | 'fr', RegExp> = {
      en: /^(to|from|and|back|in|on|with|behind|where|at|before|without|away|again|now|“until)$/,
      fr: /^(à|aux|et|avant|sous|dans|en|sans|sur|derrière|au|«)$/,
    };
    for (const [locale, texts] of [
      ['en', en],
      ['fr', fr],
    ] as const)
      for (const [path, text] of strings({
        costs: texts.costs,
        situations: texts.situations,
      }))
        for (const m of text.matchAll(
          /\{(?:theItem|TheItem|theLost|TheLost)\} ([^\s,.;:!?»”\u202f]+)/g,
        ))
          expect(m[1], `${locale} ${path}`).toMatch(after[locale]);
  });

  it('tells every cost, light and heavy, and an empty purse for item costs', () => {
    for (const texts of [en, fr]) {
      for (const kind of COSTS) {
        const cost = texts.costs[kind as keyof typeof texts.costs];
        expect(cost.light.length, kind).toBeGreaterThanOrEqual(2);
        expect(cost.heavy.length, kind).toBeGreaterThanOrEqual(2);
        if (ITEMS.includes(kind)) {
          expect(cost.purse?.length, kind).toBeGreaterThanOrEqual(1);
          for (const line of [...cost.light, ...cost.heavy])
            expect(params(line), kind).toContain('theItem');
        }
      }
    }
    alike(en.costs, fr.costs, 'costs.');
  });

  it('offers a toll for the costs that can be bought off', () => {
    for (const texts of [en, fr]) {
      for (const kind of TOLLS) {
        const toll = texts.toll[kind as keyof typeof texts.toll]!;
        expect(toll.prompt.length, kind).toBeGreaterThanOrEqual(2);
        expect(toll.paid.length, kind).toBeGreaterThanOrEqual(1);
        expect(toll.options.pay, kind).toBeTruthy();
        expect(toll.options.yield, kind).toBeTruthy();
      }
    }
    alike(en.toll, fr.toll, 'toll.');
  });

  it('tells every night in two ways per outcome, and its choices', () => {
    for (const texts of [en, fr]) {
      for (const kind of NIGHTS) {
        const night =
          texts.vigil.nights[kind as keyof typeof texts.vigil.nights];
        for (const outcome of ROLLED_OUTCOMES) {
          expect(night[outcome]?.length, `${kind}.${outcome}`).toBe(2);
        }
        const told = ROLLED_OUTCOMES.flatMap((o) => night[o] ?? []);
        expect(
          told.some((line) => line.includes('{actor}')),
          kind,
        ).toBe(true);
        if (CHOICES[kind]) {
          expect(night.choice?.prompt, kind).toBeTruthy();
          for (const after of CHOICES[kind])
            expect(night.choice?.after[after], `${kind}.${after}`).toBeTruthy();
        }
      }
    }
    alike(en.vigil.nights, fr.vigil.nights, 'vigil.nights.');
    // The sleepless companion is the only night that names a second member.
    for (const [path, text] of strings(en.vigil.nights)) {
      if (params(text).includes('other'))
        expect(path, path).toMatch(/^sleepless/);
    }
  });

  it('adds recovery scenes for new arcs only, each about the lost item', () => {
    const recovery = situations.filter((s) => s.when?.lost);
    expect(recovery.length).toBeGreaterThanOrEqual(4);
    for (const s of recovery) {
      // Spec 022 content pass: a conversation retells the market recovery for newer arcs.
      expect(s.talk ? 19 : 8, s.id).toBe(s.since);
      const effects = Object.values(s.nodes).flatMap((n) =>
        n.options.flatMap((o) =>
          Object.values(o.outcomes ?? {}).flatMap((x) => x?.effects ?? []),
        ),
      ) as Effect[];
      expect(
        effects.some((e) => 'recover' in e),
        s.id,
      ).toBe(true);
      expect(params(en.situations[s.id].nodes.start.text), s.id).toContain(
        'theLost',
      );
    }
    expect(PLOT_RULES).toBeGreaterThanOrEqual(8);
  });
});

describe('campaign content, spec 021 stage 4: afflictions', () => {
  const kinds = CAMPAIGN.afflictions;

  it('tells every affliction in both languages, the same way', () => {
    for (const kind of kinds) {
      for (const texts of [en, fr]) {
        const t = texts.afflictions[kind.id];
        expect(t, kind.id).toBeDefined();
        expect(t.label && t.hint && t.blocked, kind.id).toBeTruthy();
        expect(t.burden.length, kind.id).toBeGreaterThanOrEqual(1);
        expect(t.gained.length, kind.id).toBeGreaterThanOrEqual(1);
        expect(t.deepened.length, kind.id).toBeGreaterThanOrEqual(1);
        expect(t.epilogue.carried.length, kind.id).toBeGreaterThanOrEqual(1);
        if (kind.breaks) {
          expect(t.broke?.length, kind.id).toBeGreaterThanOrEqual(1);
          expect(t.epilogue.broken?.length, kind.id).toBeGreaterThanOrEqual(1);
        }
        if (kind.overcome) {
          expect(t.overcome?.length, kind.id).toBeGreaterThanOrEqual(1);
          expect(t.epilogue.overcome?.length, kind.id).toBeGreaterThanOrEqual(
            1,
          );
        }
      }
      const twins = new Map(strings(fr.afflictions[kind.id]));
      for (const [path, text] of strings(en.afflictions[kind.id])) {
        const where = `${kind.id}.${path}`;
        expect(twins.has(path), where).toBe(true);
        const twin = twins.get(path)!;
        expect(params(twin), where).toEqual(params(text));
        for (const line of [text, twin]) {
          expect(line, where).not.toMatch(/\d/);
          // Epilogues name the member, the rest the one who leads.
          for (const p of params(line))
            expect(
              path.startsWith('epilogue') ? ['name'] : ['actor'],
              where,
            ).toContain(p);
        }
        expect(twin, where).not.toMatch(/ [:;!?»]|« /);
        expect(twin, where).not.toMatch(
          /\b(de|que|le|la|ne|se|du|jusque|lorsque|puisque) \{(actor|name)\}/i,
        );
      }
    }
  });

  it('gives every affliction that can be lifted at least two scenes of its own, for new arcs only', () => {
    for (const kind of kinds.filter((k) => k.overcome)) {
      const own = situations.filter(
        (s) =>
          s.when?.affliction === kind.id || s.when?.affliction === kind.family,
      );
      expect(own.length, kind.id).toBeGreaterThanOrEqual(2);
      for (const s of own) {
        expect(s.since, s.id).toBe(10);
        expect(s.scope, s.id).toBe('personal');
      }
    }
    expect(PLOT_RULES).toBeGreaterThanOrEqual(10);
  });

  it('tags options only with known tags, and every kind reads a tag some option asks for', () => {
    const tagged = situations.flatMap((s) =>
      Object.values(s.nodes).flatMap((n) =>
        n.options.flatMap((o) => o.tags ?? []),
      ),
    );
    for (const tag of tagged) expect(AFFLICTION_TAGS, tag).toContain(tag);
    for (const kind of kinds) {
      for (const tag of [
        ...kind.blocks,
        ...kind.burdens,
        ...(kind.breaks ?? []),
      ])
        expect(AFFLICTION_TAGS, `${kind.id}.${tag}`).toContain(tag);
    }
  });

  it('tells a nightmare night in two ways per outcome', () => {
    for (const texts of [en, fr]) {
      const night = texts.vigil.nights.nightmare;
      for (const outcome of ROLLED_OUTCOMES)
        expect(night[outcome]?.length, outcome).toBe(2);
    }
  });
});

describe('campaign content, spec 023 stage 1: personal quests', () => {
  const threads = CAMPAIGN.threads!;
  const scenes = CAMPAIGN.situations.filter((s) => s.when?.thread);

  it('maps every secret, weakness and goal to a motif of its kind, and every motif back to a fragment', () => {
    const kindOf = { secret: 'past', weakness: 'weakness', goal: 'goal' };
    for (const f of fragments.filter((x) => x.category in kindOf)) {
      const motif = threads.byFragment[f.id];
      expect(motif, f.id).toBeTruthy();
      expect(
        threads.motifs[kindOf[f.category as keyof typeof kindOf] as ThreadKind],
        f.id,
      ).toContain(motif);
    }
    for (const kind of THREAD_KINDS)
      for (const motif of threads.motifs[kind])
        expect(Object.values(threads.byFragment), motif).toContain(motif);
  });

  it('has every family of scenes for every kind, all from rules 22, personal', () => {
    for (const kind of THREAD_KINDS) {
      const families = new Set(
        scenes
          .filter((s) => s.when!.thread!.kind === kind)
          .map((s) => s.when!.thread!.family),
      );
      expect([...families].sort(), kind).toEqual([
        'meet',
        'resolve',
        'setback',
        'step',
      ]);
    }
    for (const s of scenes) {
      expect([22, 32], s.id).toContain(s.since);
      expect(s.scope, s.id).toBe('personal');
    }
  });

  it('has enough scenes per kind and family from rules 32, each with one open to anyone (spec 025)', () => {
    const least = { meet: 4, step: 6, setback: 4, resolve: 4 };
    const members = ['classes', 'alignments', 'trait', 'weakness'] as const;
    const classes: string[] = Object.values(CharacterClasses);
    const parts = ['lawful', 'chaotic', 'good', 'evil'];
    const ids = new Set(fragments.map((f) => f.id));
    for (const kind of THREAD_KINDS) {
      for (const [family, count] of Object.entries(least)) {
        const these = scenes.filter(
          (s) =>
            s.when!.thread!.kind === kind && s.when!.thread!.family === family,
        );
        expect(these.length, `${kind} ${family}`).toBeGreaterThanOrEqual(count);
        expect(
          these.some((s) => members.every((m) => !s.when![m])),
          `${kind} ${family}`,
        ).toBe(true);
      }
    }
    for (const s of scenes) {
      for (const c of s.when!.classes ?? []) expect(classes, s.id).toContain(c);
      for (const p of s.when!.alignments ?? [])
        expect(parts, s.id).toContain(p);
      for (const t of [...(s.when!.trait ?? []), ...(s.when!.weakness ?? [])])
        expect(ids.has(t), `${s.id} ${t}`).toBe(true);
    }
  });

  it('ends every last scene three ways, with the same cards: see it through (rolled), betray, let go', () => {
    for (const s of scenes.filter(
      (x) => x.when!.thread!.family === 'resolve',
    )) {
      const options = s.nodes[s.start].options;
      expect(options.map((o) => o.thread).sort(), s.id).toEqual([
        'abandon',
        'betray',
        'resolve',
      ]);
      const resolve = options.find((o) => o.thread === 'resolve')!;
      expect(resolve.skill, s.id).toBeTruthy();
      for (const o of options.filter((x) => x.thread !== 'resolve'))
        expect(Object.keys(o.outcomes), s.id).toEqual(['auto']);
    }
  });

  it('keeps the same figures, titles, phrases and lines in both languages, with no digit', () => {
    const [english, french] = [en.threads!, fr.threads!];
    for (const [motif, count] of Object.entries(threads.figures)) {
      expect(english.figures[motif], motif).toHaveLength(count);
      expect(french.figures[motif], motif).toHaveLength(count);
      // Playtest fix: once met, a figure is named with a definite article.
      expect(english.theFigures?.[motif], motif).toHaveLength(count);
      expect(french.theFigures?.[motif], motif).toHaveLength(count);
      for (const name of english.theFigures![motif])
        expect(name, motif).toMatch(/^the /);
      for (const name of french.theFigures![motif])
        expect(name, motif).toMatch(/^(le |la |l’)/);
    }
    for (const [motif, count] of Object.entries(threads.titles)) {
      expect(english.titles[motif], motif).toHaveLength(count);
      expect(french.titles[motif], motif).toHaveLength(count);
    }
    for (const part of ['aims', 'pasts', 'flaws', 'generic'] as const)
      expect(Object.keys(french[part]).sort()).toEqual(
        Object.keys(english[part]).sort(),
      );
    const [a, b] = [strings(english), strings(french)];
    expect(b.map(([p]) => p)).toEqual(a.map(([p]) => p));
    for (const [i, [path, text]] of a.entries()) {
      expect(params(b[i][1]).sort(), path).toEqual(params(text).sort());
      expect(text, path).not.toMatch(/\d/);
    }
  });
});

describe('the hidden hand (spec 023 stage 3)', () => {
  const hands = CAMPAIGN.villains.filter((v) => v.hand && !v.finale);
  const fates = ['overthrown', 'escaped', 'triumphant', 'unknown', 'atLarge'];
  const lines = [
    'hand-named',
    'hand-final',
    ...HAND_MOVES.map((m) => `hand-${m}`),
  ];

  it('gives every mastermind a sign, every trace and fate two texts, every voice its lines', () => {
    for (const texts of [CAMPAIGN_TEXTS.en, CAMPAIGN_TEXTS.fr]) {
      for (const h of hands) expect(texts.hand?.signs[h.id], h.id).toBeTruthy();
      for (const hint of HAND_HINTS)
        expect(texts.hand?.hints[hint]?.length, hint).toBeGreaterThanOrEqual(2);
      for (const fate of fates)
        expect(texts.hand?.epilogue[fate]?.length, fate).toBeGreaterThanOrEqual(
          2,
        );
      for (const voice of ['classic', 'epic', 'sarcastic'])
        for (const line of lines)
          expect(
            (texts.narrator[voice] as Record<string, string[]> | undefined)?.[
              `announce-${line}`
            ]?.length,
            `${voice}.${line}`,
          ).toBe(2);
      for (const text of [
        ...Object.values(texts.hand!.hints).flat(),
        ...Object.values(texts.hand!.epilogue).flat(),
        ...Object.values(texts.hand!.signs),
      ])
        expect(text).not.toMatch(/\d/);
    }
  });
});

describe('campaign content, spec 025: camp talks', () => {
  const talks = CAMPAIGN.situations.filter((s) => s.camp);
  const classes: string[] = Object.values(CharacterClasses);

  it('has five talks per kind, two of them open to any pair, and valid pair conditions', () => {
    for (const kind of CAMP_KINDS) {
      const these = talks.filter((s) => s.camp === kind);
      expect(these.length, kind).toBeGreaterThanOrEqual(5);
      expect(these.filter((s) => !s.pair).length, kind).toBeGreaterThanOrEqual(
        2,
      );
    }
    for (const s of talks.filter((x) => x.pair)) {
      const pair = s.pair!;
      expect(s.since, s.id).toBe(s.camp === 'farewell' ? 34 : 32);
      for (const c of pair.classes ?? []) expect(classes, s.id).toContain(c);
      for (const p of pair.alignments ?? [])
        expect(['lawful', 'chaotic', 'good', 'evil'], s.id).toContain(p);
      if (pair.bond) expect(['close', 'strained'], s.id).toContain(pair.bond);
      if (pair.event)
        expect(
          ['offence', 'rescue', 'grief', 'quarrel', 'silence'],
          s.id,
        ).toContain(pair.event);
    }
  });
});

describe('second playtest (rules 33)', () => {
  const climaxes = situations.filter((s) => s.kind === 'climax');

  it('gives every duel two grounds of its own beside the adversary’s', () => {
    for (const s of climaxes.filter((s) => !s.rivalFight)) {
      const grounds = Object.values(s.nodes).filter((n) => n.ground);
      expect(grounds.length, s.id).toBeGreaterThanOrEqual(2);
      const skills = Object.values(s.nodes).flatMap((n) =>
        n.options.map((o) => o.skill),
      );
      expect(new Set(skills).size, s.id).toBeGreaterThanOrEqual(5);
    }
    for (const s of situations.filter((s) => s.kind !== 'climax'))
      for (const n of Object.values(s.nodes))
        expect(n.ground, s.id).toBeUndefined();
  });

  it('says the sky a scene speaks of', () => {
    const words = {
      dawn: /\bat dawn\b|\bgr[ae]y of (dawn|morning)\b/i,
      dusk: /\bat dusk\b/i,
      storm: /\bin a storm\b|\bstorm breaks\b/i,
    };
    for (const s of situations) {
      if (s.camp || s.kind === 'town' || s.kind === 'errand') continue;
      const text = en.situations[s.id].nodes[s.start].text;
      const first = text.split('.')[0];
      if (words.dawn.test(first)) expect(s.sky?.times, s.id).toContain('dawn');
      if (words.dusk.test(first)) expect(s.sky?.times, s.id).toContain('dusk');
      if (words.storm.test(first))
        expect(s.sky?.weathers, s.id).toContain('storm');
    }
  });

  it('has several settings for every sky, and several ways to end a camp talk', () => {
    for (const texts of [en, fr]) {
      for (const byWeather of Object.values(texts.settings))
        for (const lines of Object.values(byWeather))
          expect(lines.length).toBeGreaterThanOrEqual(2);
      for (const lines of Object.values(texts.vigil.closing))
        expect(lines.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('the last act and the epilogue (spec 026)', () => {
  const locales = { en: CAMPAIGN_TEXTS.en, fr: CAMPAIGN_TEXTS.fr };
  const talks = situations.filter((s) => s.camp === 'farewell');

  it('says farewell in at most two replies, none of them rolled', () => {
    expect(talks.length).toBeGreaterThanOrEqual(8);
    for (const s of talks) {
      expect(s.since, s.id).toBe(34);
      expect(s.start, s.id).toBe('open');
      for (const [id, node] of Object.entries(s.nodes)) {
        expect(node.options.length, s.id).toBeGreaterThanOrEqual(2);
        for (const o of node.options) {
          expect(o.skill, s.id).toBeUndefined();
          expect(Object.keys(o.outcomes), s.id).toEqual(['auto']);
          expect(o.outcomes.auto!.next, s.id).toBe(
            id === 'open' ? o.outcomes.auto!.next : undefined,
          );
        }
      }
    }
  });

  it.each(['en', 'fr'] as const)(
    'has several wordings of every fact, choice and evening in %s, without a digit',
    (locale) => {
      const { closing, narrator } = locales[locale];
      const weights = CAMPAIGN.tuning.closing!.weights;
      for (const kind of Object.keys(weights).filter((k) => k !== 'hand'))
        expect(closing.facts[kind]?.length, kind).toBeGreaterThanOrEqual(4);
      for (const kind of Object.keys(closing.facts))
        expect(weights[kind], kind).toBeGreaterThan(0);
      for (const kind of ['foe.broken', 'foe.escaped', 'cast.friend'])
        expect(closing.facts[kind].length, kind).toBeGreaterThanOrEqual(8);
      for (const key of Object.keys(closing.options))
        expect(closing.told[key]?.length, key).toBeGreaterThanOrEqual(2);
      for (const lines of [
        ...Object.values(closing.prompts),
        ...Object.values(closing.aftermath),
      ])
        expect(lines.length).toBeGreaterThanOrEqual(4);
      for (const evening of [
        'won',
        'bitter',
        'lost',
        'unfinished',
        'hand-won',
        'hand-lost',
      ] as const)
        for (const voice of ['classic', 'epic', 'sarcastic'])
          expect(
            narrator[voice][`announce-evening-${evening}`]?.length,
            `${voice} ${evening}`,
          ).toBeGreaterThanOrEqual(1);
      for (const [path, text] of strings(closing))
        expect(text, path).not.toMatch(/\d/);
    },
  );
});

describe('campaign content, spec 026 stage 2: the legacy of finished campaigns', () => {
  const traces = situations.filter((s) => s.when?.trace);
  // Spec 027 stage 3 added a kind of its own: a relic entrusted to someone.
  const older = traces.filter((s) => s.when!.trace!.kind !== 'relic');

  it('names every approach and reply a card shows, in both languages', () => {
    for (const s of situations)
      for (const node of Object.values(s.nodes))
        for (const o of node.options)
          for (const key of [
            o.approach && `campaign.approach.${o.approach}`,
            o.reply && `campaign.reply.${o.reply}`,
          ])
            if (key) {
              expect(enUi, `${s.id} ${o.id}`).toHaveProperty([key]);
              expect(frUi, `${s.id} ${o.id}`).toHaveProperty([key]);
            }
  });

  it('tells every kind of trace in several ways, wherever the company is', () => {
    expect(older.length).toBeGreaterThanOrEqual(20);
    for (const kind of ['tale', 'veteran', 'grave', 'town'] as const) {
      for (const tone of ['bright', 'dark'] as const) {
        // A grave is never a merry one.
        if (kind === 'grave' && tone === 'bright') continue;
        const mine = traces.filter(
          (s) => s.when!.trace!.kind === kind && s.when!.trace!.tone === tone,
        );
        expect(mine.length, `${kind} ${tone}`).toBeGreaterThanOrEqual(2);
      }
    }
    for (const s of older) {
      expect(s.since, s.id).toBe(35);
      expect(s.kind === 'town' || s.aside, s.id).toBe(true);
      if (s.kind === 'town') expect(s.places, s.id).toEqual(['town']);
    }
  });

  it('never needs a trace nor makes it the way to a clue alone: every scene has a choice without a roll', () => {
    for (const s of traces)
      expect(
        s.nodes[s.start].options.some((o) => o.outcomes.auto && !o.cost),
        s.id,
      ).toBe(true);
  });

  it('gives a former member words of their own for every alignment, and the narrator a line in every voice', () => {
    for (const texts of [en, fr]) {
      for (const part of ['lawful', 'neutral', 'chaotic', 'good', 'evil'])
        expect(texts.legacy.voices[part].length, part).toBeGreaterThanOrEqual(
          3,
        );
      for (const voice of Object.values(texts.narrator))
        expect(voice['announce-legacy-foe']?.length).toBeGreaterThan(0);
    }
    for (const [, line] of strings(fr.legacy.voices))
      expect(line).toMatch(/^«\u202f.*\u202f»$/u);
  });

  it('never makes an earlier company the subject of a French verb (its name may be singular or plural)', () => {
    for (const [path, text] of [
      ...traces.flatMap((s) => strings(fr.situations[s.id])),
      ...Object.values(fr.narrator).flatMap((v) =>
        strings(v['announce-legacy-foe']),
      ),
    ])
      expect(text, path).not.toMatch(
        /\{oldCompany\},? (?:n[’']|ne |l[’']|se |s[’']|qui )?(?:a|ont|avait|avaient|est|sont|était|étaient|\p{L}+ent)(?!\p{L})/u,
      );
  });
});

describe('campaign content, spec 027 stage 3: storied relics', () => {
  const { relics } = CAMPAIGN;
  const scenes = situations.filter((s) => s.when?.relic);
  const inherited = situations.filter((s) => s.when?.trace?.kind === 'relic');

  it('gives every relic a look, a story in three pieces, four ends and its own words, in both languages', () => {
    expect(relics.length).toBeGreaterThanOrEqual(12);
    for (const texts of [en, fr])
      for (const r of relics) {
        const own = texts.relics[r.id];
        for (const key of [
          'a',
          'the',
          'seeker',
          'look',
          'fears',
          'wants',
        ] as const)
          expect(own[key], `${r.id} ${key}`).toBeTruthy();
        expect(own.pieces, r.id).toHaveLength(3);
        for (const end of ['kept', 'returned', 'destroyed', 'passed'] as const)
          expect(own.ends[end], `${r.id} ${end}`).toBeTruthy();
      }
  });

  it('ties every relic to adversaries who exist, and every adversary to a relic it fears or wants', () => {
    const tied = new Set<string>();
    for (const r of relics) {
      expect(r.fears.length, r.id).toBeGreaterThan(0);
      expect(r.wants.length, r.id).toBeGreaterThan(0);
      expect(r.fears.filter((v) => r.wants.includes(v))).toEqual([]);
      for (const v of [...r.fears, ...r.wants]) {
        expect(CAMPAIGN.villains.map((x) => x.id)).toContain(v);
        tied.add(v);
      }
      expect(ARENA.items.map((i) => i.id)).toContain(r.base);
    }
    expect(tied.size).toBeGreaterThanOrEqual(18);
  });

  it('tells each relic in scenes of its own, one per piece, then its choice', () => {
    for (const r of relics)
      for (const step of [1, 2, 3, 'choice'] as const)
        expect(
          scenes.filter(
            (s) => s.when!.relic!.id === r.id && s.when!.relic!.step === step,
          ),
          `${r.id} ${step}`,
        ).toHaveLength(1);
    for (const end of ['kept', 'returned', 'destroyed', 'passed'] as const)
      expect(
        scenes.filter((s) => s.when!.relic!.after === end).length,
        end,
      ).toBeGreaterThanOrEqual(2);
    expect(scenes.filter((s) => s.when!.relic!.find).length).toBeGreaterThan(2);
    expect(scenes.filter((s) => s.when!.relic!.seen).length).toBeGreaterThan(2);
    expect(inherited.length).toBeGreaterThanOrEqual(2);
  });

  it('offers the four choices without a roll, a cost or a word on which is best', () => {
    for (const s of scenes.filter((x) => x.when!.relic!.step === 'choice')) {
      const { options } = s.nodes[s.start];
      expect(options.map((o) => o.id)).toEqual([
        'keep',
        'give',
        'destroy',
        'pass',
      ]);
      for (const o of options) {
        expect(Object.keys(o.outcomes), s.id).toEqual(['auto']);
        expect(o.cost, s.id).toBeUndefined();
      }
    }
  });

  it('keeps its scenes beside the hunt, always with a way out that rolls nothing', () => {
    for (const s of [...scenes, ...inherited]) {
      expect(s.since, s.id).toBe(39);
      expect(s.aside, s.id).toBe(true);
      expect(
        s.nodes[s.start].options.some((o) => o.outcomes.auto && !o.cost),
        s.id,
      ).toBe(true);
    }
  });

  it('never makes a relic the subject of a French verb that would agree with it', () => {
    for (const [path, text] of [
      ...[...scenes, ...inherited].flatMap((s) => strings(fr.situations[s.id])),
      ...strings(fr.relicUnfinished),
      ...strings(fr.relicLoot),
    ])
      expect(text, path).not.toMatch(
        /\{(theRelic|aRelic)\} (?:n'|ne )?(?:est|était|a été|fut) (?!toujours|là|en )\p{L}+(?:é|i|u|is|it)e?s?(?!\p{L})/u,
      );
  });
});
