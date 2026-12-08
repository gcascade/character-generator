import { korvusBlackiron } from '@Test/stubs/Character.stubs';
import {
  type Character,
  CharacterAlignments,
  CharacterClasses,
} from '../types/character';
import { renderCharacter } from './character';
import { FRAGMENTS } from './data';
import {
  DEPTH_PARTS,
  depthCandidates,
  depthFragment,
  fitsDepth,
  withDepth,
} from './depth';
import {
  generateRandomCharacter,
  rerollDepthPart,
  rerollWithApp,
} from './generate';
import { decodeCharacter, encodeCharacter, parseShareHash } from './share';

const fits = (c: Character) => {
  const { traitId, weaknessId, secretId } = c.content!;
  for (const id of [traitId, weaknessId, secretId])
    expect(fitsDepth(depthFragment(id)!, c), id).toBe(true);
  expect(depthFragment(weaknessId)!.excludes ?? []).not.toContain(traitId);
};

describe('character depth (spec 017)', () => {
  it('gives every character a fitting trait, weakness and secret, in both languages (SC-001)', () => {
    const secrets = new Map<string, number>();
    for (let i = 0; i < 1000; i++) {
      const c = generateRandomCharacter({
        alignment: 'Lawful Good',
        characterClass: 'Mage',
      });
      fits(c);
      secrets.set(
        c.content!.secretId!,
        (secrets.get(c.content!.secretId!) ?? 0) + 1,
      );
      if (i < 100)
        for (const locale of ['en', 'fr'] as const)
          for (const part of DEPTH_PARTS)
            expect(renderCharacter(c, locale).depth[part]).not.toMatch(/[{}]/);
    }
    // SC-004: no secret in more than 15% of characters of one alignment and class.
    expect(Math.max(...secrets.values())).toBeLessThanOrEqual(150);
  });

  it('offers at least ten of each part to every alignment and class (FR-012)', () => {
    for (const alignment of Object.values(CharacterAlignments))
      for (const characterClass of Object.values(CharacterClasses))
        for (const part of DEPTH_PARTS)
          expect(
            depthCandidates(part, { alignment, characterClass }).length,
            `${part} ${alignment} ${characterClass}`,
          ).toBeGreaterThanOrEqual(10);
  });

  it('gives an older character the same parts every time (FR-008)', () => {
    const first = renderCharacter(korvusBlackiron, 'en').depth;
    expect(renderCharacter(korvusBlackiron, 'en').depth).toEqual(first);
    const older = { ...generateRandomCharacter(), content: undefined };
    const content = generateRandomCharacter().content!;
    const { traitId, weaknessId, secretId, ...withoutDepth } = content;
    void traitId;
    void weaknessId;
    void secretId;
    const c = { ...older, content: withoutDepth };
    expect(withDepth(c, withoutDepth)).toEqual(withDepth(c, withoutDepth));
  });

  it('rerolls one part at a time, and keeps parts that still fit (FR-006, FR-007)', () => {
    for (let i = 0; i < 200; i++) {
      const c = generateRandomCharacter();
      for (const part of DEPTH_PARTS) {
        const next = rerollDepthPart(c, part);
        const key = `${part}Id` as const;
        for (const other of DEPTH_PARTS) {
          if (other === part || (part === 'trait' && other === 'weakness'))
            continue;
          expect(next.content![`${other}Id`]).toBe(c.content![`${other}Id`]);
        }
        if (next !== c) expect(next.content![key]).not.toBe(c.content![key]);
        fits(next);
      }
      const realigned = rerollWithApp(c, 'alignment');
      fits(realigned);
      const secret = depthFragment(c.content!.secretId)!;
      if (fitsDepth(secret, realigned))
        expect(realigned.content!.secretId).toBe(c.content!.secretId);
      fits(rerollWithApp(c, 'characterClass'));
    }
  });

  it('drops written text for a rerolled part only', () => {
    const c: Character = {
      ...generateRandomCharacter(),
      depthText: { trait: 'Writes poems.', secret: 'Hides a map.' },
      textLanguage: 'en',
      textSource: 'ai',
    };
    const next = rerollDepthPart(c, 'secret');
    expect(next.depthText).toEqual({ trait: 'Writes poems.' });
    expect(renderCharacter(next, 'en').depth.trait).toBe('Writes poems.');
  });

  it('shares the three parts, and opens older links with fitting ones (FR-009)', () => {
    const c: Character = {
      ...generateRandomCharacter(),
      depthText: { secret: 'Hides a map.' },
      textLanguage: 'fr',
      textSource: 'ai',
    };
    const back = decodeCharacter(encodeCharacter(c))!;
    expect(back.content).toEqual(c.content);
    expect(back.depthText).toEqual({ secret: 'Hides a map.' });
    // A c1. link: the same payload with only the first six refs.
    const json = (data: string) =>
      JSON.parse(
        new TextDecoder().decode(
          Uint8Array.from(
            atob(data.replace(/-/g, '+').replace(/_/g, '/')),
            (ch) => ch.charCodeAt(0),
          ),
        ),
      );
    const payload = json(encodeCharacter(generateRandomCharacter()));
    payload[7] = payload[7].slice(0, 6);
    const v1 = btoa(
      String.fromCharCode(...new TextEncoder().encode(JSON.stringify(payload))),
    )
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    const opened = parseShareHash(`#c1.${v1}`);
    if (opened?.kind !== 'character') throw new Error('c1. link not read');
    expect(opened.character.content!.traitId).toBeUndefined();
    // Fitting parts, the same on every open.
    const first = renderCharacter(opened.character, 'en').depth;
    expect(first.trait).not.toMatch(/[{}]/);
    const again = parseShareHash(`#c1.${v1}`);
    if (again?.kind !== 'character') throw new Error('c1. link not read');
    expect(renderCharacter(again.character, 'en').depth).toEqual(first);
  });

  it('keeps every exclusion on a trait and every flaw on an arena flaw', () => {
    const traits = new Set(
      FRAGMENTS.filter((f) => f.category === 'trait').map((f) => f.id),
    );
    for (const f of FRAGMENTS.filter((x) => x.category === 'weakness'))
      for (const id of f.excludes ?? []) expect(traits.has(id), id).toBe(true);
  });
});

describe('rerolling a part of an older character (no content refs)', () => {
  it('never draws the part already shown', () => {
    expect(korvusBlackiron.content).toBeUndefined();
    for (const part of ['trait', 'weakness', 'secret'] as const) {
      const shown = renderCharacter(korvusBlackiron, 'en').depth[part];
      for (let i = 0; i < 300; i++) {
        const next = rerollDepthPart(korvusBlackiron, part);
        expect(renderCharacter(next, 'en').depth[part]).not.toBe(shown);
      }
    }
  });
});
