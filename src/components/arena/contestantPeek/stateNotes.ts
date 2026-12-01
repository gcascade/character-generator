import {
  BOOED,
  FAVOURITE,
  HUNGRY,
  STARVING,
} from '../../../content/arenaEvents';
import { ARENA, type ArenaTexts } from '../../../content/data';
import type { useT } from '../../../i18n';
import type {
  Contestant,
  FighterState,
  SkillBonuses,
} from '../../../types/arena';

/** A note on a contestant, with what it means (shown on hover). */
export type StateNote = { label: string; hint: string };

/** Skills each wound hampers (mirrors the engine, spec 014). */
const WOUNDED: Record<string, string[]> = {
  leg: ['athletics', 'stealth'],
  arm: ['melee', 'ranged'],
  head: ['perception', 'lore'],
};

/**
 * What else is worth knowing about a contestant at a moment (spec 013–015): a
 * guest, a companion, hunger, the relic, wounds, ailments, the crowd. Each note
 * comes with a hint (maintainer feedback: hover the chips to learn more).
 */
export const stateNotes = (
  contestant: Contestant,
  state: FighterState | undefined,
  texts: ArenaTexts,
  t: ReturnType<typeof useT>,
): StateNote[] => {
  const skills = (list: string[]) =>
    list.map((s) => texts.skills[s as keyof ArenaTexts['skills']]).join(', ');
  const bonuses = (b: SkillBonuses = {}) =>
    Object.entries(b)
      .map(
        ([s, n]) =>
          `${n! > 0 ? '+' : '−'}${Math.abs(n!)} ${texts.skills[s as keyof ArenaTexts['skills']]}`,
      )
      .join(', ');
  const guest = contestant.guest
    ? [{ label: t('arena.guest'), hint: t('arena.hint.guest') }]
    : [];
  if (state && !state.standing) return guest;
  const hunger = state?.hunger ?? 0;
  const fame = state?.fame ?? 0;
  const animal = state?.companion
    ? ARENA.animals.find((x) => x.id === state.companion)
    : undefined;
  return [
    ...guest,
    ...(state?.companion
      ? [
          {
            label: t('arena.companion', {
              animal: texts.animals[state.companion]?.a,
            }),
            hint: t('arena.hint.companion', {
              bonuses: bonuses(animal?.bonuses),
            }),
          },
        ]
      : []),
    ...(hunger >= STARVING
      ? [{ label: t('arena.starving'), hint: t('arena.hint.starving') }]
      : hunger >= HUNGRY
        ? [{ label: t('arena.hungry'), hint: t('arena.hint.hungry') }]
        : []),
    ...(state?.relic
      ? [{ label: t('arena.relic'), hint: t('arena.hint.relic') }]
      : []),
    ...(state?.wounds ?? []).map((w) => ({
      label: t(`arena.wound.${w}`),
      hint: t('arena.hint.wound', { skills: skills(WOUNDED[w]) }),
    })),
    ...(state?.ailments ?? []).map((x) => ({
      label: t(`arena.ailment.${x}`),
      hint: t(`arena.hint.ailment.${x}`),
    })),
    ...(fame >= FAVOURITE
      ? [{ label: t('arena.favourite'), hint: t('arena.hint.favourite') }]
      : fame <= BOOED
        ? [{ label: t('arena.booed'), hint: t('arena.hint.booed') }]
        : []),
  ];
};
