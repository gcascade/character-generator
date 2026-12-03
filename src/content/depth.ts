import type { Character, ContentRefs } from '../types/character';
import { type DepthCategory, FRAGMENTS, type Fragment } from './data';
import { createRandom, type Random } from './random';

/**
 * Personality parts (spec 017): a trait, a weakness and a secret, chosen to fit
 * the character's alignment and class, a weakness never contradicting the trait.
 */
export const DEPTH_PARTS = ['trait', 'weakness', 'secret'] as const;
export type DepthPart = (typeof DEPTH_PARTS)[number];

const KEYS: Record<DepthPart, 'traitId' | 'weaknessId' | 'secretId'> = {
  trait: 'traitId',
  weakness: 'weaknessId',
  secret: 'secretId',
};

type Fit = Pick<Character, 'alignment' | 'characterClass'>;

const BY_ID = new Map(FRAGMENTS.map((f) => [f.id, f]));
const OF: Record<DepthCategory, Fragment[]> = {
  trait: FRAGMENTS.filter((f) => f.category === 'trait'),
  weakness: FRAGMENTS.filter((f) => f.category === 'weakness'),
  secret: FRAGMENTS.filter((f) => f.category === 'secret'),
};

export const depthFragment = (id: string | undefined) =>
  id === undefined ? undefined : BY_ID.get(id);

/** Whether a fragment fits the character's alignment and class. */
export const fitsDepth = (fragment: Fragment, character: Fit) =>
  (!fragment.alignments || fragment.alignments.includes(character.alignment)) &&
  (!fragment.classes || fragment.classes.includes(character.characterClass));

/** Whether a weakness contradicts a trait. */
const clashes = (weaknessId: string | undefined, traitId: string | undefined) =>
  !!traitId && !!depthFragment(weaknessId)?.excludes?.includes(traitId);

/** The ids of a part that fit the character (and, for a weakness, its trait). */
export const depthCandidates = (
  part: DepthPart,
  character: Fit,
  traitId?: string,
) =>
  OF[part]
    .filter(
      (f) =>
        fitsDepth(f, character) &&
        !(part === 'weakness' && clashes(f.id, traitId)),
    )
    .map((f) => f.id);

const draw = (random: Random, ids: readonly string[], not?: string) => {
  const others = ids.filter((id) => id !== not);
  return random.pick(others.length ? others : ids);
};

/** Whether the part's id exists, is of its kind and fits the character. */
const valid = (part: DepthPart, id: string | undefined, character: Fit) => {
  const fragment = depthFragment(id);
  return (
    !!fragment && fragment.category === part && fitsDepth(fragment, character)
  );
};

/** Fresh parts for a character. */
export const pickDepth = (
  character: Fit,
  random: Random = createRandom(String(Math.random())),
): Pick<ContentRefs, 'traitId' | 'weaknessId' | 'secretId'> => {
  const traitId = random.pick(depthCandidates('trait', character));
  return {
    traitId,
    weaknessId: random.pick(depthCandidates('weakness', character, traitId)),
    secretId: random.pick(depthCandidates('secret', character)),
  };
};

/**
 * Keeps the parts that still fit and redraws the others: for older characters,
 * with a stream seeded by the character, so the same character always gets the
 * same parts wherever it is loaded (research R3).
 */
export const fillDepth = (
  character: Character,
  content: ContentRefs,
  random: Random,
): ContentRefs => {
  const traitId = valid('trait', content.traitId, character)
    ? content.traitId
    : random.pick(depthCandidates('trait', character));
  const weaknessId =
    valid('weakness', content.weaknessId, character) &&
    !clashes(content.weaknessId, traitId)
      ? content.weaknessId
      : random.pick(depthCandidates('weakness', character, traitId));
  const secretId = valid('secret', content.secretId, character)
    ? content.secretId
    : random.pick(depthCandidates('secret', character));
  return { ...content, traitId, weaknessId, secretId };
};

const seedOf = (c: Character) =>
  [
    c.firstName,
    c.lastName,
    c.race,
    c.characterClass,
    c.gender,
    c.alignment,
    c.age,
  ].join('|');

/** The character's content with all three parts, the same each time for the same character. */
export const withDepth = (character: Character, content: ContentRefs) =>
  fillDepth(character, content, createRandom(`depth:${seedOf(character)}`));

/** Redraws only the parts that no longer fit (after an alignment or class reroll, FR-007). */
export const keepFitting = (character: Character): Character =>
  character.content
    ? {
        ...character,
        content: fillDepth(
          character,
          character.content,
          createRandom(String(Math.random())),
        ),
      }
    : character;

/**
 * Another fitting part (FR-006): the same character when nothing else fits. A
 * new trait also redraws a weakness it contradicts; written text for the part is dropped.
 */
export const rerollDepth = (
  character: Character,
  part: DepthPart,
  content: ContentRefs,
  random: Random = createRandom(String(Math.random())),
): Character => {
  const key = KEYS[part];
  const ids = depthCandidates(part, character, content.traitId);
  const current = content[key];
  if (!ids.some((id) => id !== current)) return character;
  const next: ContentRefs = { ...content, [key]: draw(random, ids, current) };
  if (part === 'trait' && clashes(next.weaknessId, next.traitId))
    next.weaknessId = draw(
      random,
      depthCandidates('weakness', character, next.traitId),
    );
  const copy: Character = { ...character, content: next };
  if (copy.depthText) {
    const rest = { ...copy.depthText };
    delete rest[part];
    if (part === 'trait' && next.weaknessId !== content.weaknessId)
      delete rest.weakness;
    if (Object.keys(rest).length) copy.depthText = rest;
    else delete copy.depthText;
  }
  return copy;
};
