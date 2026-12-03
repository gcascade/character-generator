import type { Locale } from '../i18n';
import type {
  Character,
  CharacterBackground,
  ContentRefs,
} from '../types/character';
import { TEXTS } from './data';
import { DEPTH_PARTS, type DepthPart, withDepth } from './depth';
import { capitalize, renderText, selectGender } from './renderText';

/** What the interface shows for a character in a given language. */
export type RenderedCharacter = {
  /** Epithet as it appears in a sentence, e.g. "the Bold" / "la Hardie". */
  epithet: string;
  background: CharacterBackground;
  /** Trait, weakness and secret (spec 017), never repeated in the background. */
  depth: Record<DepthPart, string>;
  /** Changes whenever the secret changes, so a new secret starts hidden. */
  secretKey: string;
  /** Language of AI or legacy text, when it differs from the interface language. */
  writtenIn?: Locale;
  /** Who wrote the text shown in another language. */
  writtenBy?: 'ai' | 'legacy';
};

const renderEpithet = (
  content: ContentRefs,
  character: Character,
  locale: Locale,
) => selectGender(TEXTS[locale].epithet[content.epithetId], character.gender);

/**
 * Renders a character in the interface language: app content follows the
 * language; AI or legacy text is shown as written (FR-008, FR-015, FR-016).
 */
export const renderCharacter = (
  character: Character,
  locale: Locale,
): RenderedCharacter => {
  const { content } = character;
  const epithet =
    character.epithet ??
    (content ? renderEpithet(content, character, locale) : '');

  const names = {
    firstName: character.firstName,
    lastName: character.lastName,
    epithet,
  };
  const text = (category: keyof (typeof TEXTS)['en'], id: string) =>
    renderText(TEXTS[locale][category][id], character.gender, names);

  const background: CharacterBackground =
    character.background ??
    (content
      ? {
          title: text('title', content.titleId),
          content: [
            text('origin', content.originId),
            text('training', content.trainingId),
            text('turningPoint', content.turningPointId),
            text('goal', content.goalId),
          ],
        }
      : { title: capitalize(epithet), content: [] });

  // Older characters get their parts from a stream seeded by the character (research R3).
  const refs = withDepth(character, content ?? ({} as ContentRefs));
  const depth = Object.fromEntries(
    DEPTH_PARTS.map((part) => [
      part,
      character.depthText?.[part] ??
        text(part, refs[`${part}Id` as const] as string),
    ]),
  ) as Record<DepthPart, string>;

  const hasText =
    character.epithet !== undefined || character.background !== undefined;
  const textLanguage = character.textLanguage ?? 'en';
  const shownInAnotherLanguage = hasText && textLanguage !== locale;

  return {
    epithet,
    background,
    depth,
    secretKey: character.depthText?.secret ?? refs.secretId ?? '',
    writtenIn: shownInAnotherLanguage ? textLanguage : undefined,
    writtenBy: shownInAnotherLanguage
      ? (character.textSource ?? 'legacy')
      : undefined,
  };
};
