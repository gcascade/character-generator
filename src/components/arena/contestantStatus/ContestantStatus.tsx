import { Box, Chip, LinearProgress, Tooltip, Typography } from '@mui/material';
import React, { FC } from 'react';
import { ARENA_TEXTS } from '../../../content/data';
import { useLocale, useT } from '../../../i18n';
import type { ArenaSetup, FighterState } from '../../../types/arena';
import ContestantPeek, { PeekCard } from '../contestantPeek/ContestantPeek';
import PortraitStack from '../portraitStack/PortraitStack';
import { stateNotes } from '../contestantPeek/stateNotes';

type ContestantStatusProps = {
  setup: ArenaSetup;
  /** Everyone's state at the moment shown (end of the last revealed round). */
  state: Record<string, FighterState>;
  /** "After Night 2", "Before the start". */
  moment: string;
};

/** A chip that explains itself on hover, focus or tap (maintainer feedback). */
const HintChip: FC<{ label: string; hint: string }> = ({ label, hint }) => (
  <Tooltip title={hint} enterTouchDelay={0} arrow>
    <Chip size="small" label={label} tabIndex={0} aria-description={hint} />
  </Tooltip>
);

/**
 * Who is still standing, with hit points and gear, grouped by side as it is
 * now: teams, those who left them, alliances (maintainer feedback).
 */
const ContestantStatus: FC<ContestantStatusProps> = ({
  setup,
  state,
  moment,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const texts = ARENA_TEXTS[locale];
  const contestant = (id: string) =>
    setup.contestants.find((c) => c.id === id)!;
  const sideOf = (id: string) => setup.sides.find((s) => s.id === id);

  // Current sides, standing ones first.
  // Guests appear once they have entered (spec 013).
  const ids = setup.contestants.map((c) => c.id).filter((id) => state[id]);
  const sides = [...new Set(ids.map((id) => state[id].sideId))].sort(
    (a, b) =>
      Number(ids.some((id) => state[id].sideId === b && state[id].standing)) -
      Number(ids.some((id) => state[id].sideId === a && state[id].standing)),
  );
  const nameOfAlliance = (allianceId: string, self: string) =>
    ids
      .filter(
        (id) =>
          id !== self &&
          state[id].allianceId === allianceId &&
          state[id].standing,
      )
      .map((id) => contestant(id).character.firstName)
      .join(', ');

  return (
    <Box component="section" aria-label={t('arena.status')}>
      <Typography variant="h5" component="h2">
        {t('arena.status')}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
        {moment}
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {sides.map((sideId) => {
          const members = ids
            .filter((id) => state[id].sideId === sideId)
            .sort(
              (a, b) => Number(state[b].standing) - Number(state[a].standing),
            );
          const team = sideOf(sideId);
          return (
            <Box key={sideId}>
              {sideId.startsWith('couple:') && (
                <Typography
                  variant="overline"
                  component="h3"
                  sx={{ lineHeight: 1.6 }}
                >
                  {t('arena.couple')}
                </Typography>
              )}
              {team?.kind === 'team' && (
                <Typography
                  variant="overline"
                  component="h3"
                  sx={{ lineHeight: 1.6 }}
                >
                  {team.name}
                </Typography>
              )}
              <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
                {members.map((id) => {
                  const now = state[id];
                  const { character } = contestant(id);
                  const original = sideOf(contestant(id).sideId);
                  const left =
                    original?.kind === 'team' && now.sideId !== original.id;
                  const allies =
                    now.allianceId && nameOfAlliance(now.allianceId, id);
                  const notes = stateNotes(contestant(id), now, texts, t);
                  return (
                    <Box
                      component="li"
                      key={id}
                      aria-label={character.firstName}
                      sx={{
                        display: 'flex',
                        gap: 1,
                        alignItems: 'center',
                        py: 0.5,
                        opacity: now.standing ? 1 : 0.6,
                      }}
                    >
                      <PortraitStack
                        characters={[character]}
                        size={36}
                        faded={[!now.standing]}
                        peek={() => (
                          <PeekCard setup={setup} id={id} state={now} />
                        )}
                      />
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Box
                          sx={{
                            display: 'flex',
                            gap: 1,
                            alignItems: 'baseline',
                          }}
                        >
                          <ContestantPeek setup={setup} id={id} state={now}>
                            <Typography
                              variant="body2"
                              tabIndex={0}
                              sx={{
                                fontWeight: 600,
                                cursor: 'help',
                                textDecoration: 'underline dotted',
                                textUnderlineOffset: '3px',
                              }}
                              noWrap
                            >
                              {character.firstName} {character.lastName}
                            </Typography>
                          </ContestantPeek>
                          <Typography
                            variant="caption"
                            sx={{
                              color: 'text.secondary',
                              ml: 'auto',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {now.standing
                              ? `${t('arena.hp')} ${now.hp}/${now.maxHp}`
                              : t('arena.fell')}
                          </Typography>
                        </Box>
                        {now.standing && (
                          <LinearProgress
                            variant="determinate"
                            value={(100 * now.hp) / now.maxHp}
                            aria-hidden
                            sx={{ height: 4, borderRadius: 2, my: 0.25 }}
                          />
                        )}
                        <Typography
                          variant="caption"
                          component="p"
                          sx={{ color: 'text.secondary' }}
                        >
                          {now.items.length
                            ? now.items.map((i) => texts.items[i]?.a).join(', ')
                            : t('arena.noItems')}
                        </Typography>
                        {(left ||
                          allies ||
                          now.defeats > 0 ||
                          notes.length > 0) && (
                          <Box
                            sx={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              gap: 0.5,
                              mt: 0.25,
                            }}
                          >
                            {left && (
                              <HintChip
                                label={t('arena.leftTeam', {
                                  team: original.name ?? '',
                                })}
                                hint={t('arena.hint.leftTeam')}
                              />
                            )}
                            {allies && (
                              <HintChip
                                label={t('arena.alliance', { names: allies })}
                                hint={t('arena.hint.alliance')}
                              />
                            )}
                            {notes.map((note) => (
                              <HintChip key={note.label} {...note} />
                            ))}
                            {now.defeats > 0 && (
                              <HintChip
                                label={t('arena.defeatsCount', {
                                  count: now.defeats,
                                })}
                                hint={t('arena.hint.defeats')}
                              />
                            )}
                          </Box>
                        )}
                      </Box>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
};

export default ContestantStatus;
