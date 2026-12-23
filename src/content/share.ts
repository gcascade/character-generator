import { z } from 'zod';
import {
  type Character,
  CharacterAlignments,
  CharacterClasses,
  CharacterRaces,
  type ContentRefs,
  Genders,
} from '../types/character';
import type { Party, PartyContentRefs, PartyMember } from '../types/party';
import { NPC_SECTIONS, type Npc, Occupations } from '../types/npc';
import { npcFragmentIds } from './npc';
import { parseNpc } from './storedNpc';
import {
  EPITHET_IDS,
  HOOK_IDS,
  PARTY_FRAGMENTS,
  type PartyFragmentCategory,
  ROLES,
  TIE_TYPES,
} from './data';
import { completeParty } from './partyDepth';
import { fragmentIds } from './generate';
import { depthCandidates, withDepth } from './depth';
import { MAX_PARTY_SIZE, MIN_PARTY_SIZE } from './party';
import { storedCharacterSchema } from './storedCharacter';
import { arenaSetupSchema } from './storedArena';
import type { ArenaSetup } from '../types/arena';
import {
  CAST_ROLES,
  MAX_TRACES,
  PLACE_KINDS,
  TRACE_KINDS,
  type Campaign,
  type CastRole,
  type Trace,
  type Member,
} from '../types/campaign';
import { MAX_OPTIONS, campaignSchema } from './storedCampaigns';

/*
 * Share links (spec 007): `<app>/share#c1.<data>`, `#p2.<data>` or (spec 010) `#n1.<data>`. The data is
 * a positional array (data-model.md) as base64url JSON, kept in the URL
 * fragment so it never reaches the server. Enum values are indexes in the
 * `as const` objects of src/types/character.ts, which must stay append-only.
 */

const RACES = Object.values(CharacterRaces);
const CLASSES = Object.values(CharacterClasses);
const GENDERS = Object.values(Genders);
const ALIGNMENTS = Object.values(CharacterAlignments);
const OCCUPATIONS = Object.values(Occupations);

const pick = <T>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)];

// --- base64url ------------------------------------------------------------

const toBase64Url = (value: unknown) => {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};

const fromBase64Url = (data: string): unknown => {
  try {
    const binary = atob(data.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return undefined;
  }
};

// --- short fragment references (research R3) -------------------------------

/** The shortest ending of `id` (in `-` segments) that no other candidate shares. */
const shorten = (id: string, candidates: readonly string[]) => {
  const segments = id.split('-');
  for (let k = 1; k <= segments.length; k++) {
    const slug = segments.slice(-k).join('-');
    const matches = candidates.filter(
      (c) => c === slug || c.endsWith(`-${slug}`),
    );
    if (matches.length === 1) return slug;
  }
  return id;
};

/** The fragment a short reference points to, or one of the same kind if it is gone (FR-008). */
const resolve = (slug: string, candidates: readonly string[]) =>
  candidates.find((c) => c === slug || c.endsWith(`-${slug}`)) ??
  pick(candidates);

type RefKey = keyof ContentRefs;

const REF_KEYS: RefKey[] = [
  'titleId',
  'originId',
  'trainingId',
  'turningPointId',
  'goalId',
  'epithetId',
  // Spec 017: links made before it carry the first six only.
  'traitId',
  'weaknessId',
  'secretId',
];

const candidatesFor = (key: RefKey, character: Character): string[] => {
  switch (key) {
    case 'titleId':
      return fragmentIds('title', character);
    case 'originId':
      return fragmentIds('origin', character);
    case 'trainingId':
      return fragmentIds('training', character);
    case 'turningPointId':
      return fragmentIds('turningPoint', character);
    case 'goalId':
      return fragmentIds('goal', character);
    case 'epithetId':
      return [...EPITHET_IDS];
    case 'traitId':
      return depthCandidates('trait', character);
    case 'weaknessId':
      return depthCandidates('weakness', character);
    case 'secretId':
      return depthCandidates('secret', character);
  }
};

// --- character payload ------------------------------------------------------

const name = z.string().max(40);
const slug = z.string().min(1).max(60);
const index = (items: readonly unknown[]) =>
  z
    .number()
    .int()
    .min(0)
    .max(items.length - 1);

const textSchema = z.tuple([
  z.enum(['en', 'fr']),
  z.enum(['ai', 'legacy']),
  z.string().max(400).nullable(),
  z.string().max(400).nullable(),
  z.array(z.string().max(4000)).max(20).nullable(),
]);

const refsSchema = z.union([
  z.array(slug).length(6),
  z.array(slug).length(REF_KEYS.length),
  z.literal(0),
]);

/** Trait, weakness and secret written by the AI (spec 017). */
const depthTextSchema = z.tuple([
  z.string().max(300).nullable(),
  z.string().max(300).nullable(),
  z.string().max(300).nullable(),
]);

const identity = [
  name.min(1),
  name,
  index(RACES),
  index(CLASSES),
  index(GENDERS),
  index(ALIGNMENTS),
  z.number().int().min(0).max(100000),
  refsSchema,
] as const;

const characterPayload = z.union([
  z.tuple(identity),
  z.tuple([...identity, textSchema]),
  z.tuple([...identity, textSchema.nullable(), depthTextSchema]),
]);

type CharacterPayload = z.infer<typeof characterPayload>;

const toPayload = (character: Character): CharacterPayload => {
  // Every part is shared, older characters' included (spec 017).
  const content = character.content && withDepth(character, character.content);
  const refs = content
    ? REF_KEYS.map((key) =>
        shorten(content[key] as string, candidatesFor(key, character)),
      )
    : (0 as const);
  const base = [
    character.firstName,
    character.lastName,
    RACES.indexOf(character.race),
    CLASSES.indexOf(character.characterClass),
    GENDERS.indexOf(character.gender),
    ALIGNMENTS.indexOf(character.alignment),
    character.age,
    refs,
  ] as const;
  const written =
    character.epithet !== undefined || character.background !== undefined;
  const text = written
    ? ([
        character.textLanguage ?? 'en',
        character.textSource ?? 'legacy',
        character.epithet ?? null,
        character.background?.title ?? null,
        character.background?.content ?? null,
      ] as const)
    : null;
  const depth = character.depthText;
  if (depth)
    return [
      ...base,
      text && [...text],
      [depth.trait ?? null, depth.weakness ?? null, depth.secret ?? null],
    ];
  return text ? [...base, [...text]] : [...base];
};

const fromPayload = (payload: unknown): Character | undefined => {
  const parsed = characterPayload.safeParse(payload);
  if (!parsed.success) return undefined;
  const [firstName, lastName, r, c, g, a, age, refs, text, depthText] =
    parsed.data;
  const character: Character = {
    firstName,
    lastName,
    race: RACES[r],
    characterClass: CLASSES[c],
    gender: GENDERS[g],
    alignment: ALIGNMENTS[a],
    age,
  };
  if (refs !== 0) {
    // Links without depth get it from the character, the same on every open (spec 017).
    character.content = Object.fromEntries(
      REF_KEYS.slice(0, refs.length).map((key, i) => [
        key,
        resolve(refs[i], candidatesFor(key, character)),
      ]),
    ) as ContentRefs;
  }
  if (depthText) {
    const [trait, weakness, secret] = depthText;
    character.depthText = {
      ...(trait !== null && { trait }),
      ...(weakness !== null && { weakness }),
      ...(secret !== null && { secret }),
    };
    character.textLanguage ??= text?.[0] ?? 'en';
    character.textSource ??= 'ai';
  }
  if (text) {
    const [language, source, epithet, title, paragraphs] = text;
    if (epithet !== null) character.epithet = epithet;
    if (title !== null || paragraphs !== null) {
      character.background = { title: title ?? '', content: paragraphs ?? [] };
    }
    character.textLanguage = language;
    character.textSource = source;
  }
  // The same rules as for characters stored on the device (constitution IV).
  const checked = storedCharacterSchema.safeParse(character);
  return checked.success ? checked.data : undefined;
};

export const encodeCharacter = (character: Character) =>
  toBase64Url(toPayload(character));

export const decodeCharacter = (data: string): Character | undefined =>
  fromPayload(fromBase64Url(data));

/** Same character, whatever its id (spec 007 R6). */
export const sameCharacter = (a: Character, b: Character) => {
  const strip = (character: Character) => {
    const copy = { ...character };
    delete copy.id;
    delete copy.portraitId;
    return JSON.stringify(copy);
  };
  return strip(a) === strip(b);
};

// --- party payload ----------------------------------------------------------

const partyCandidates = (category: PartyFragmentCategory) =>
  PARTY_FRAGMENTS.filter((f) => f.category === category).map((f) => f.id);

const PARTY_REFS: [keyof PartyContentRefs, PartyFragmentCategory][] = [
  ['nameId', 'name'],
  ['meetingId', 'meeting'],
  ['goalId', 'goal'],
];

const optionalIndex = (items: readonly unknown[]) =>
  z
    .number()
    .int()
    .min(-1)
    .max(items.length - 1);

const partyHead = [
  slug,
  slug,
  slug,
  z.union([z.literal(0), z.literal(1)]),
  z.tuple([
    optionalIndex(RACES),
    optionalIndex(CLASSES),
    optionalIndex(GENDERS),
    optionalIndex(ALIGNMENTS),
  ]),
  z.array(z.unknown()).min(MIN_PARTY_SIZE).max(MAX_PARTY_SIZE),
] as const;

const partyTextV1 = z.tuple([
  z.enum(['en', 'fr']),
  z.string().trim().min(1).max(200),
  z.array(z.string().trim().min(1).max(4000)).min(1).max(10),
]);

/** p1 (spec 007): no ties, roles or hook. */
const partyPayloadV1 = z.tuple([...partyHead, partyTextV1.optional()]);

/** p2 (spec 008): AI text may carry the hook; then ties, roles and hook. */
const partyPayloadV2 = z.tuple([
  ...partyHead,
  z
    .union([
      partyTextV1,
      z.tuple([...partyTextV1.def.items, z.string().trim().min(1).max(4000)]),
    ])
    .nullable(),
  z.tuple([
    z
      .array(
        z.tuple([
          slug,
          z
            .number()
            .int()
            .min(0)
            .max(MAX_PARTY_SIZE - 1),
          z
            .number()
            .int()
            .min(0)
            .max(MAX_PARTY_SIZE - 1),
        ]),
      )
      .max(12),
    z.array(slug.nullable()).max(MAX_PARTY_SIZE),
    z.tuple([slug, slug, slug]).nullable(),
  ]),
]);

const ROLE_IDS = ROLES.map((r) => r.id);
const TIE_IDS = TIE_TYPES.map((t) => t.id);
const HOOK_KINDS = ['place', 'patron', 'threat'] as const;

export const encodeParty = (party: Party) => {
  const { race, characterClass, gender, alignment } = party.constraints;
  const index = (id: string) => party.members.findIndex((m) => m.id === id);
  const payload = [
    ...PARTY_REFS.map(([key, category]) =>
      shorten(party.content[key], partyCandidates(category)),
    ),
    party.alignmentMode === 'anything' ? 1 : 0,
    [
      race ? RACES.indexOf(race) : -1,
      characterClass ? CLASSES.indexOf(characterClass) : -1,
      gender ? GENDERS.indexOf(gender) : -1,
      alignment ? ALIGNMENTS.indexOf(alignment) : -1,
    ],
    party.members.map((m) => toPayload(m.character)),
    party.text
      ? [
          party.text.language,
          party.text.name,
          party.text.story,
          ...(party.text.hook ? [party.text.hook] : []),
        ]
      : null,
    [
      (party.ties ?? []).map((t) => [
        shorten(t.type, TIE_IDS),
        index(t.from),
        index(t.to),
      ]),
      party.members.map((m) => (m.role ? shorten(m.role, ROLE_IDS) : null)),
      party.hook
        ? [
            shorten(party.hook.placeId, HOOK_IDS.place),
            shorten(party.hook.patronId, HOOK_IDS.patron),
            shorten(party.hook.threatId, HOOK_IDS.threat),
          ]
        : null,
    ],
  ];
  return toBase64Url(payload);
};

/** Shared parts of p1 and p2: members, content, constraints, mode. */
const decodeHead = (
  head: [
    string,
    string,
    string,
    0 | 1,
    [number, number, number, number],
    unknown[],
  ],
): Party | undefined => {
  const [nameSlug, meetingSlug, goalSlug, mode, [r, c, g, a], rawMembers] =
    head;
  const members: PartyMember[] = [];
  for (const raw of rawMembers) {
    const character = fromPayload(raw);
    if (!character) return undefined;
    // Locks are not shared: members arrive free, with new ids.
    members.push({ id: crypto.randomUUID(), character, locked: false });
  }
  const slugs = [nameSlug, meetingSlug, goalSlug];
  const content = Object.fromEntries(
    PARTY_REFS.map(([key, category], i) => [
      key,
      resolve(slugs[i], partyCandidates(category)),
    ]),
  ) as PartyContentRefs;
  const constraints: Party['constraints'] = {};
  if (r >= 0) constraints.race = RACES[r];
  if (c >= 0) constraints.characterClass = CLASSES[c];
  if (g >= 0) constraints.gender = GENDERS[g];
  if (a >= 0) constraints.alignment = ALIGNMENTS[a];
  return {
    id: crypto.randomUUID(),
    members,
    constraints,
    alignmentMode: mode === 1 ? 'anything' : 'harmonious',
    content,
  };
};

/** Reads a party link of the given format version (p1 links get roles and a hook). */
export const decodeParty = (
  data: string,
  version: 1 | 2 = 2,
): Party | undefined => {
  const json = fromBase64Url(data);
  if (version === 1) {
    const parsed = partyPayloadV1.safeParse(json);
    if (!parsed.success) return undefined;
    const party = decodeHead(parsed.data.slice(0, 6) as never);
    const text = parsed.data[6];
    return (
      party &&
      completeParty({
        ...party,
        ...(text && {
          text: {
            language: text[0],
            name: text[1],
            story: text[2],
            source: 'ai',
          },
        }),
      })
    );
  }
  const parsed = partyPayloadV2.safeParse(json);
  if (!parsed.success) return undefined;
  const party = decodeHead(parsed.data.slice(0, 6) as never);
  if (!party) return undefined;
  const text = parsed.data[6];
  const [ties, roles, hook] = parsed.data[7];
  const ids = party.members.map((m) => m.id);
  return completeParty({
    ...party,
    members: party.members.map((m, i) =>
      roles[i] ? { ...m, role: resolve(roles[i], ROLE_IDS) } : m,
    ),
    ties: ties
      .filter(([, from, to]) => from !== to && ids[from] && ids[to])
      .map(([type, from, to]) => ({
        id: crypto.randomUUID(),
        type: resolve(type, TIE_IDS),
        from: ids[from],
        to: ids[to],
      })),
    ...(hook && {
      hook: {
        placeId: resolve(hook[0], HOOK_IDS[HOOK_KINDS[0]]),
        patronId: resolve(hook[1], HOOK_IDS[HOOK_KINDS[1]]),
        threatId: resolve(hook[2], HOOK_IDS[HOOK_KINDS[2]]),
      },
    }),
    ...(text && {
      text: {
        language: text[0],
        name: text[1],
        story: text[2],
        ...(text[3] && { hook: text[3] }),
        source: 'ai',
      },
    }),
  });
};

// --- links --------------------------------------------------------------------

// --- side characters (spec 010, research R7) ---------------------------------

const npcText = z.string().max(600);

const npcPayload = z.union([
  z.tuple([
    name.min(1),
    name,
    index(RACES),
    index(GENDERS),
    z.number().int().min(0).max(100000),
    index(OCCUPATIONS),
    z.array(slug).length(NPC_SECTIONS.length),
  ]),
  z.tuple([
    name.min(1),
    name,
    index(RACES),
    index(GENDERS),
    z.number().int().min(0).max(100000),
    index(OCCUPATIONS),
    z.array(slug).length(NPC_SECTIONS.length),
    // [language, look, daily, quirk, rumour, secret, opinion]
    z.tuple([
      z.enum(['en', 'fr']),
      npcText,
      npcText,
      npcText,
      npcText,
      npcText,
      npcText,
    ]),
  ]),
]);

const npcToPayload = (npc: Npc) => {
  const refs = NPC_SECTIONS.map((section) =>
    shorten(npc.content[section], npcFragmentIds(section, npc.occupation)),
  );
  const base = [
    npc.firstName,
    npc.lastName,
    RACES.indexOf(npc.race),
    GENDERS.indexOf(npc.gender),
    npc.age,
    OCCUPATIONS.indexOf(npc.occupation),
    refs,
  ];
  return npc.text
    ? [
        ...base,
        [
          npc.text.language,
          ...NPC_SECTIONS.map((section) => npc.text![section]),
        ],
      ]
    : base;
};

export const encodeNpc = (npc: Npc) => toBase64Url(npcToPayload(npc));

export const decodeNpc = (data: string): Npc | undefined =>
  npcFromPayload(fromBase64Url(data));

const npcFromPayload = (payload: unknown): Npc | undefined => {
  const parsed = npcPayload.safeParse(payload);
  if (!parsed.success) return undefined;
  const [firstName, lastName, r, g, age, o, refs, text] = parsed.data;
  const occupation = OCCUPATIONS[o];
  const npc = {
    firstName,
    lastName,
    race: RACES[r],
    gender: GENDERS[g],
    age,
    occupation,
    content: Object.fromEntries(
      NPC_SECTIONS.map((section, i) => [
        section,
        resolve(refs[i], npcFragmentIds(section, occupation)),
      ]),
    ),
    ...(text && {
      text: {
        language: text[0],
        source: 'ai',
        ...Object.fromEntries(
          NPC_SECTIONS.map((section, i) => [section, text[i + 1]]),
        ),
      },
    }),
  };
  // The same rules as for side characters stored on the device (constitution IV).
  return parseNpc(npc);
};

const PREFIX = {
  character: 'c2.',
  characterV1: 'c1.',
  party: 'p2.',
  partyV1: 'p1.',
  npc: 'n1.',
} as const;

export const shareUrl = (
  shared:
    | { kind: 'character'; character: Character }
    | { kind: 'party'; party: Party }
    | { kind: 'npc'; npc: Npc },
  base = `${location.origin}${import.meta.env.BASE_URL}`,
) =>
  `${base}share#${
    shared.kind === 'character'
      ? PREFIX.character + encodeCharacter(shared.character)
      : shared.kind === 'party'
        ? PREFIX.party + encodeParty(shared.party)
        : PREFIX.npc + encodeNpc(shared.npc)
  }`;

export type SharedContent =
  | { kind: 'character'; character: Character }
  | { kind: 'party'; party: Party }
  | { kind: 'npc'; npc: Npc };

/** Reads the `#…` part of a share link; `undefined` when it cannot be read (FR-007). */
export const parseShareHash = (hash: string): SharedContent | undefined => {
  const value = hash.startsWith('#') ? hash.slice(1) : hash;
  // c1. links (before spec 017) have six refs; the decoder reads both.
  for (const prefix of [PREFIX.character, PREFIX.characterV1]) {
    if (value.startsWith(prefix)) {
      const character = decodeCharacter(value.slice(prefix.length));
      return character && { kind: 'character', character };
    }
  }
  if (value.startsWith(PREFIX.npc)) {
    const npc = decodeNpc(value.slice(PREFIX.npc.length));
    return npc && { kind: 'npc', npc };
  }
  if (value.startsWith(PREFIX.party)) {
    const party = decodeParty(value.slice(PREFIX.party.length), 2);
    return party && { kind: 'party', party };
  }
  // Links shared before spec 008 keep opening.
  if (value.startsWith(PREFIX.partyV1)) {
    const party = decodeParty(value.slice(PREFIX.partyV1.length), 1);
    return party && { kind: 'party', party };
  }
  return undefined;
};

// --- arena (spec 012 R9) -------------------------------------------------------

const toBytes = async (stream: ReadableStream<Uint8Array>) =>
  new Uint8Array(await new Response(stream).arrayBuffer());

const compress = async (text: string) =>
  toBytes(
    new Response(text).body!.pipeThrough(new CompressionStream('deflate-raw')),
  );

const decompress = async (bytes: Uint8Array) =>
  new TextDecoder('utf-8', { fatal: true }).decode(
    await toBytes(
      new Response(bytes as BodyInit).body!.pipeThrough(
        new DecompressionStream('deflate-raw'),
      ),
    ),
  );

const bytesToBase64Url = (bytes: Uint8Array) => {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
};

const base64UrlToBytes = (data: string) =>
  Uint8Array.from(atob(data.replace(/-/g, '+').replace(/_/g, '/')), (c) =>
    c.charCodeAt(0),
  );

/** A character for the arena link: written stories are dropped, only what the arena uses is kept. */
const arenaCharacter = (character: Character): Character => {
  const copy = { ...character };
  delete copy.portraitId;
  if (copy.epithet !== undefined || copy.background !== undefined) {
    copy.epithet = copy.epithet ?? '';
    copy.background = { title: '', content: [] };
  }
  return copy;
};

const arenaPayload = z.tuple([
  z.string().min(1).max(40),
  z
    .array(
      z.tuple([
        z.union([z.literal(0), z.literal(1)]),
        z.string().max(200).nullable(),
        z
          .array(
            z.tuple([z.string().max(60), z.number().int(), z.number().int()]),
          )
          .max(40),
      ]),
    )
    .max(48),
  z
    .array(
      z.tuple([
        z.string().min(1).max(40),
        z.unknown(),
        z.number().int().min(0),
        z.string().max(60).nullable(),
        z.array(z.string().max(60)).max(5),
        z.array(z.string().max(60)).max(5),
      ]),
    )
    .max(48),
  // Figures of the arena (spec 015): first name, gender and occupation indexes.
  z
    .array(
      z.tuple([
        z.string().min(1).max(60),
        z.number().int().min(0),
        z.number().int().min(0),
      ]),
    )
    .max(6)
    .optional(),
  // The themed arena (spec 016).
  z.string().max(40).optional(),
  // The season of the games.
  z.string().max(40).optional(),
]);

/** The roster, choices and seed of a match, compressed for a link. */
export const encodeArena = async (setup: ArenaSetup) => {
  const sideIndex = new Map(setup.sides.map((s, i) => [s.id, i]));
  const contestantIndex = new Map(setup.contestants.map((c, i) => [c.id, i]));
  const payload = [
    setup.seed,
    setup.sides.map((side) => [
      side.kind === 'team' ? 1 : 0,
      side.name ?? null,
      side.ties.map((tie) => [
        tie.type,
        contestantIndex.get(tie.from),
        contestantIndex.get(tie.to),
      ]),
    ]),
    setup.contestants.map((c) => [
      c.id,
      toPayload(arenaCharacter(c.character)),
      sideIndex.get(c.sideId),
      c.role ?? null,
      c.perks,
      c.items,
    ]),
    // Only when there are figures, a theme or a season, so older links stay the same.
    ...(setup.figures?.length || setup.theme || setup.season
      ? [
          (setup.figures ?? []).map((f) => [
            f.firstName,
            Object.values(Genders).indexOf(f.gender),
            Object.values(Occupations).indexOf(f.occupation),
          ]),
        ]
      : []),
    ...(setup.theme || setup.season ? [setup.theme ?? ''] : []),
    ...(setup.season ? [setup.season] : []),
  ];
  return bytesToBase64Url(await compress(JSON.stringify(payload)));
};

/** A shared match, validated like a stored arena (constitution IV); undefined when unreadable. */
export const decodeArena = async (
  data: string,
): Promise<ArenaSetup | undefined> => {
  try {
    const parsed = arenaPayload.safeParse(
      JSON.parse(await decompress(base64UrlToBytes(data))),
    );
    if (!parsed.success) return undefined;
    const [seed, sides, contestants, figures, theme, season] = parsed.data;
    const sideIds = sides.map((_, i) => `side-${i}`);
    const ids = contestants.map(([id]) => id);
    const characters = contestants.map(([, character]) =>
      fromPayload(character),
    );
    if (characters.some((c) => !c)) return undefined;
    const setup = {
      seed,
      shownRounds: 1,
      sides: sides.map(([kind, sideName, ties], i) => ({
        id: sideIds[i],
        kind: kind === 1 ? ('team' as const) : ('solo' as const),
        ...(sideName !== null && { name: sideName }),
        ties: ties.map(([type, from, to], t) => ({
          id: `tie-${i}-${t}`,
          type,
          from: ids[from] ?? '',
          to: ids[to] ?? '',
        })),
      })),
      contestants: contestants.map(([id, , side, role, perks, items], i) => ({
        id,
        character: characters[i]!,
        sideId: sideIds[side] ?? '',
        ...(role !== null && { role }),
        perks,
        items,
      })),
      ...(theme && { theme }),
      ...(season && { season }),
      ...(figures?.length && {
        figures: figures.map(([firstName, gender, occupation]) => ({
          firstName,
          gender: Object.values(Genders)[gender],
          occupation: Object.values(Occupations)[occupation],
        })),
      }),
    };
    const checked = arenaSetupSchema.safeParse(setup);
    return checked.success &&
      checked.data.contestants.length === contestants.length
      ? checked.data
      : undefined;
  } catch {
    return undefined;
  }
};

export const ARENA_PREFIX = 'a1.';

/** `<app>/arena#a1.<data>` */
export const arenaUrl = async (
  setup: ArenaSetup,
  base = `${location.origin}${import.meta.env.BASE_URL}`,
) => `${base}arena#${ARENA_PREFIX}${await encodeArena(setup)}`;

// --- campaign arcs (spec 018 stage 5, research R16) ---------------------------------

const CAST_ROLE_LIST: readonly CastRole[] = CAST_ROLES;

/** Villain and goal ids travel without their prefix. */
const short = (id: string, prefix: string) =>
  id.startsWith(prefix) ? id.slice(prefix.length) : id;

const memberPayload = z.tuple([
  z.string().min(1).max(20),
  z.unknown(),
  z.number().int().min(0).max(200),
  z.union([z.literal(0), z.literal(1), z.literal(2)]),
]);

/** Kind, tone, company (name, index), villain, goal, place (kind, name), character. */
const tracePayload = z.tuple([
  z.number().int().min(0),
  z.union([z.literal(0), z.literal(1)]),
  z.string().min(1).max(60).nullable(),
  z.number().int().min(0).max(999),
  z.string().max(80),
  z.string().max(80),
  z.number().int().min(0),
  z.number().int().min(0),
  z.unknown(),
  // Spec 027 stage 3: the relic entrusted there.
  z.string().max(80).optional(),
]);

const TONES = ['bright', 'dark'] as const;

/** A trace for a link: never the finished campaign's id, which only means something in its own browser. */
const toTrace = (t: Trace) => [
  TRACE_KINDS.indexOf(t.kind),
  TONES.indexOf(t.tone),
  t.company.name ?? null,
  t.company.index,
  short(t.villainId, 'villain-'),
  short(t.goalId, 'goal-'),
  PLACE_KINDS.indexOf(t.place.kind),
  t.place.name,
  t.member ? toPayload(arenaCharacter(t.member)) : null,
  ...(t.relic ? [short(t.relic, 'relic-')] : []),
];

const fromTrace = (
  [
    kind,
    tone,
    name,
    index,
    villain,
    goal,
    placeKind,
    placeName,
    character,
    relic,
  ]: z.infer<typeof tracePayload>,
  id: string,
) => {
  const member = character === null ? undefined : fromPayload(character);
  return {
    id,
    kind: TRACE_KINDS[kind],
    tone: TONES[tone],
    company: { ...(name !== null && { name }), index },
    villainId: `villain-${villain}`,
    goalId: `goal-${goal}`,
    place: { kind: PLACE_KINDS[placeKind], name: placeName },
    ...(member && { member }),
    ...(relic !== undefined && { relic: `relic-${relic}` }),
  };
};

const campaignPayload = z.tuple([
  z.string().min(1).max(40),
  z.number().int().min(0).max(3),
  z.string().max(200),
  z.array(memberPayload).min(1).max(6),
  z
    .array(
      z.tuple([
        z.string().max(80),
        z.string().max(80),
        z.string().max(80).nullable(),
        z.array(memberPayload).max(6),
        z
          .array(
            z.tuple([
              z.string().min(1).max(20),
              z.unknown(),
              z.number().int().min(0),
              z.union([z.literal(0), z.literal(1)]),
            ]),
          )
          .max(20),
        // Spec 020: the arc's plot rules (omitted when 0: links from before spec 020).
        z.number().int().min(0).optional(),
        // Spec 026 stage 2: traces of finished campaigns (omitted when there is none).
        z.array(tracePayload).max(MAX_TRACES).optional(),
      ]),
    )
    .min(1)
    .max(200),
  z.array(z.array(z.number().int().min(0).max(MAX_OPTIONS)).max(2000)).max(200),
  z.union([z.literal(0), z.literal(1)]),
]);

const ORIGINS = [undefined, 'collection', 'generated'] as const;

const toMember = (m: Member) => [
  m.id,
  toPayload(arenaCharacter(m.character)),
  m.joinedArc,
  ORIGINS.indexOf(m.origin),
];

/**
 * A campaign up to arc `arc`, for a link (research R16): its inputs only (seed, season, company, arcs with their
 * recruits and cast, choices); the receiver replays them, so no state travels.
 */
export const encodeCampaignArc = async (campaign: Campaign, arc: number) => {
  const last = Math.max(0, Math.min(arc, campaign.arcs.length - 1));
  const arcs = campaign.arcs.slice(0, last + 1);
  const payload = [
    campaign.seed,
    campaign.startSeason ?? 0,
    campaign.name,
    campaign.company.map(toMember),
    arcs.map((a) => [
      short(a.villainId, 'villain-'),
      short(a.goalId, 'goal-'),
      a.placeId ?? null,
      (a.recruits ?? []).map(toMember),
      (a.cast ?? []).map((c) => [
        c.id,
        npcToPayload(c.npc),
        CAST_ROLE_LIST.indexOf(c.role),
        c.sourceId ? 1 : 0,
      ]),
      ...(a.rules || a.legacy ? [a.rules ?? 0] : []),
      ...(a.legacy ? [a.legacy.map(toTrace)] : []),
    ]),
    // An earlier arc stops at its end: the choice that began the next arc stays behind.
    campaign.choices
      .slice(0, last + 1)
      .map((c, i) =>
        i === last && last < campaign.arcs.length - 1 ? c.slice(0, -1) : c,
      ),
    // A finished campaign shared at its last arc ends the same way.
    campaign.retired && last === campaign.arcs.length - 1 ? 1 : 0,
  ];
  return bytesToBase64Url(await compress(JSON.stringify(payload)));
};

const fromMember = ([id, character, joinedArc, origin]: z.infer<
  typeof memberPayload
>) => {
  const decoded = fromPayload(character);
  return (
    decoded && {
      id,
      character: decoded,
      joinedArc,
      ...(ORIGINS[origin] && { origin: ORIGINS[origin] }),
    }
  );
};

/** A shared arc: the campaign to replay, and the arc shown; undefined when unreadable. */
export const decodeCampaignArc = async (
  data: string,
): Promise<{ campaign: Campaign; arc: number } | undefined> => {
  try {
    const parsed = campaignPayload.safeParse(
      JSON.parse(await decompress(base64UrlToBytes(data))),
    );
    if (!parsed.success) return undefined;
    const [seed, startSeason, campaignName, company, arcs, choices, retired] =
      parsed.data;
    const members = company.map(fromMember);
    if (members.some((m) => !m)) return undefined;
    const decodedArcs = arcs.map(
      ([villain, goal, placeId, recruits, cast, rules, legacy], n) => ({
        villainId: `villain-${villain}`,
        goalId: `goal-${goal}`,
        ...(placeId !== null && { placeId }),
        ...(rules && { rules }),
        ...(legacy?.length && {
          legacy: legacy.map((t, i) => fromTrace(t, `t${n}-${i + 1}`)),
        }),
        recruits: recruits.map(fromMember).filter((m) => !!m),
        cast: cast.flatMap(([id, npc, role, saved]) => {
          const decoded = npcFromPayload(npc);
          const castRole = CAST_ROLE_LIST[role];
          return decoded && castRole
            ? [
                {
                  id,
                  npc: decoded,
                  role: castRole,
                  ...(saved === 1 && { sourceId: 'shared' }),
                },
              ]
            : [];
        }),
      }),
    );
    if (decodedArcs.some((a, i) => a.recruits.length !== arcs[i][3].length)) {
      return undefined;
    }
    const now = new Date().toISOString();
    // The same rules as for stored campaigns; unknown villains and goals are drawn again from the seed.
    const checked = campaignSchema.safeParse({
      id: 'shared',
      name: campaignName,
      seed,
      createdAt: now,
      company: members,
      arcs: decodedArcs,
      choices,
      startSeason,
      ...(retired === 1 && { retired: true }),
    });
    if (!checked.success) return undefined;
    // A trace the receiver cannot read would replay another story.
    if (
      checked.data.arcs.some(
        (a, i) => (a.legacy?.length ?? 0) !== (arcs[i][6]?.length ?? 0),
      )
    )
      return undefined;
    return { campaign: checked.data, arc: decodedArcs.length - 1 };
  } catch {
    return undefined;
  }
};

export const CAMPAIGN_PREFIX = 'g1.';

/** `<app>/campaign#g1.<data>` */
export const campaignArcUrl = async (
  campaign: Campaign,
  arc: number,
  base = `${location.origin}${import.meta.env.BASE_URL}`,
) =>
  `${base}campaign#${CAMPAIGN_PREFIX}${await encodeCampaignArc(campaign, arc)}`;
