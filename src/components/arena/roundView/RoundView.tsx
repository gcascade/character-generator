import {
  Brightness2 as NightIcon,
  EmojiEvents as FinaleIcon,
  Healing as WoundIcon,
  PersonOff as DefeatIcon,
  WbSunny as DayIcon,
} from '@mui/icons-material';
import { Box, Chip, Fade, Typography } from '@mui/material';
import React, { FC } from 'react';
import { ARENA_TEXTS } from '../../../content/data';
import {
  eventSides,
  eventParts,
  renderRoundTitle,
} from '../../../content/arenaText';
import ContestantPeek, { PeekCard } from '../contestantPeek/ContestantPeek';
import { useLocale, useT } from '../../../i18n';
import type { ArenaSetup, EventResult, Round } from '../../../types/arena';
import PortraitStack from '../portraitStack/PortraitStack';
import { useTypewriter } from '../../../hooks/useTypewriter';

type RoundViewProps = {
  round: Round;
  setup: ArenaSetup;
  /** The last duels after the round limit. */
  finale?: boolean;
  /** Contestants still standing after this round (not shown when absent). */
  standing?: number;
  /** A title of its own (the highlights), instead of the round's. */
  title?: string;
  /** No visible title: the section is named by its container. */
  hideTitle?: boolean;
  /** Shows the dice rolled for each event. */
  showRolls?: boolean;
  /** Only the first events, while the match plays by itself. */
  visible?: number;
  /** The last shown event types itself (autoplay), then calls `onTyped`. */
  typing?: boolean;
  onTyped?: VoidFunction;
  /** Characters typed per tick. */
  typeStep?: number;
  /** The narrator's voice. */
  voice?: string;
};

/** The rolls of an event: "Ana: Perception 54% → 32 ✓". */
const Rolls: FC<{ event: EventResult; setup: ArenaSetup }> = ({
  event,
  setup,
}) => {
  const t = useT();
  const { locale } = useLocale();
  if (!event.rolls?.length) return null;
  const nameOf = (id: string) =>
    setup.contestants.find((c) => c.id === id)?.character.firstName ?? '';
  return (
    <Typography
      variant="caption"
      component="p"
      sx={{
        color: 'text.secondary',
        mt: 0.25,
        display: 'flex',
        flexWrap: 'wrap',
        columnGap: 1.5,
      }}
    >
      {event.rolls.map((roll, index) => (
        <Box component="span" key={index} sx={{ whiteSpace: 'nowrap' }}>
          {t('arena.roll', {
            name: nameOf(roll.actor),
            skill: ARENA_TEXTS[locale].skills[roll.skill],
            chance: roll.chance,
            roll: roll.roll,
          })}{' '}
          <Box
            component="span"
            role="img"
            aria-label={t(
              roll.success ? 'arena.rollSuccess' : 'arena.rollFailure',
            )}
          >
            {roll.success ? '✓' : '✗'}
          </Box>
          {roll.reroll && ` (${t('arena.reroll')})`}
        </Box>
      ))}
    </Typography>
  );
};

/** One round of the match: its title and its events, told in the interface language. */
type EventLineProps = {
  event: EventResult;
  setup: ArenaSetup;
  showRolls: boolean;
  first: boolean;
  latest: boolean;
  /** Types the text, then shows who undergoes the event (autoplay). */
  typing: boolean;
  onTyped?: VoidFunction;
  typeStep?: number;
  voice?: string;
};

/** One line of the story: the narrator, or an event with its portraits. */
const EventLine: FC<EventLineProps> = ({
  event,
  setup,
  showRolls,
  first,
  latest,
  typing,
  onTyped,
  typeStep,
  voice,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const parts = eventParts(event, setup, locale, voice);
  const length = parts.reduce(
    (sum, part) => sum + (typeof part === 'string' ? part : part.name).length,
    0,
  );
  const { shown, done, skip } = useTypewriter(
    length,
    typing,
    onTyped,
    typeStep,
  );
  const character = (id: string) =>
    setup.contestants.find((c) => c.id === id)!.character;
  const stack = (ids: string[]) => (
    <PortraitStack
      characters={ids.map(character)}
      faded={ids.map((id) => event.defeated.includes(id))}
      peek={(index) => (
        <PeekCard
          setup={setup}
          id={ids[index]}
          state={event.after?.[ids[index]]}
          before={event.before?.[ids[index]]}
        />
      )}
    />
  );
  // While typing, only the first `shown` characters; names appear whole.
  const sizes = parts.map(
    (part) => (typeof part === 'string' ? part : part.name).length,
  );
  const starts = sizes.map((_, i) =>
    sizes.slice(0, i).reduce((sum, size) => sum + size, 0),
  );
  const text = parts.map((part, index) => {
    const visible = Math.max(0, Math.min(sizes[index], shown - starts[index]));
    if (typeof part === 'string') return part.slice(0, visible);
    if (!visible) return null;
    return (
      <ContestantPeek
        key={index}
        setup={setup}
        id={part.actor}
        state={event.after?.[part.actor]}
        before={event.before?.[part.actor]}
      >
        <Box
          component="span"
          tabIndex={0}
          sx={{
            fontWeight: 600,
            textDecoration: 'underline dotted',
            textUnderlineOffset: '3px',
            cursor: 'help',
          }}
        >
          {part.name}
        </Box>
      </ContestantPeek>
    );
  });
  const story = (
    <Typography
      variant="story"
      component="p"
      sx={{ m: 0, ...(!done && { cursor: 'pointer' }) }}
      // The whole text is there for screen readers from the start.
      aria-label={
        done
          ? undefined
          : parts.map((p) => (typeof p === 'string' ? p : p.name)).join('')
      }
      onClick={done ? undefined : skip}
    >
      {text}
    </Typography>
  );

  if (event.eventId.startsWith('announce-')) {
    // The narrator: a line of its own between events.
    return (
      <Box
        component="li"
        data-latest={latest || undefined}
        sx={{
          my: 1.5,
          px: 2,
          py: 1.5,
          borderRadius: 2,
          bgcolor: 'action.hover',
          textAlign: 'center',
          '& p': { fontStyle: 'italic' },
        }}
      >
        {story}
      </Box>
    );
  }
  const sides = eventSides(event);
  // Wounds and ailments this event left (spec 014, 015).
  const newWounds = Object.entries(event.after ?? {}).flatMap(([id, after]) => [
    ...(after.wounds ?? [])
      .filter((w) => !event.before?.[id]?.wounds?.includes(w))
      .map((w) => ({ id, label: t(`arena.wound.${w}`) })),
    ...(after.ailments ?? [])
      .filter((x) => !event.before?.[id]?.ailments?.includes(x))
      .map((x) => ({ id, label: t(`arena.ailment.${x}`) })),
  ]);
  return (
    <Box
      component="li"
      data-latest={latest || undefined}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: { xs: 1, sm: 1.5 },
        py: 1,
        borderTop: first ? 0 : 1,
        borderColor: 'divider',
      }}
    >
      <Fade in appear={typing} timeout={400}>
        <Box sx={{ display: 'flex' }}>{stack(sides.left)}</Box>
      </Fade>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        {story}
        {done && newWounds.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
            {newWounds.map(({ id, label }) => (
              <Chip
                key={`${id}-${label}`}
                size="small"
                variant="outlined"
                icon={<WoundIcon fontSize="small" />}
                label={t('arena.newWound', {
                  wound: label,
                  name: character(id).firstName,
                })}
              />
            ))}
          </Box>
        )}
        {done && event.defeated.length > 0 && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
            {event.defeated.map((id) => (
              <Chip
                key={id}
                size="small"
                icon={<DefeatIcon fontSize="small" />}
                label={t('arena.out', { name: character(id).firstName })}
              />
            ))}
          </Box>
        )}
        {done && showRolls && <Rolls event={event} setup={setup} />}
      </Box>
      {/* Those who undergo the event appear once it is told. */}
      <Fade in={done} appear={typing} timeout={400}>
        <Box sx={{ display: 'flex' }}>{stack(sides.right)}</Box>
      </Fade>
    </Box>
  );
};

const RoundView: FC<RoundViewProps> = ({
  round,
  setup,
  finale,
  standing,
  title: ownTitle,
  hideTitle,
  showRolls = true,
  visible,
  typing = false,
  onTyped,
  typeStep,
  voice,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const title = ownTitle ?? renderRoundTitle(round, locale, finale);
  const Icon = finale
    ? FinaleIcon
    : round.phase === 'day'
      ? DayIcon
      : NightIcon;
  const shownEvents = round.events.slice(0, visible);

  return (
    <Box component="section" aria-label={title}>
      <Box
        sx={{
          display: hideTitle ? 'none' : 'flex',
          alignItems: 'center',
          gap: 1,
          mb: 1,
        }}
      >
        <Icon sx={{ color: 'text.secondary' }} />
        <Typography variant="h5" component="h3">
          {title}
        </Typography>
        {standing !== undefined && (
          <Typography
            variant="body2"
            sx={{ color: 'text.secondary', ml: 'auto' }}
          >
            {t('arena.standing', { count: standing })}
          </Typography>
        )}
      </Box>
      <Box component="ul" sx={{ m: 0, pl: 0, listStyle: 'none' }}>
        {shownEvents.map((event, index) => {
          const latest = index === shownEvents.length - 1;
          return (
            <EventLine
              key={index}
              event={event}
              setup={setup}
              showRolls={showRolls}
              first={index === 0}
              latest={latest}
              typing={latest && typing}
              onTyped={latest ? onTyped : undefined}
              typeStep={typeStep}
              voice={voice}
            />
          );
        })}
      </Box>
    </Box>
  );
};

export default RoundView;
