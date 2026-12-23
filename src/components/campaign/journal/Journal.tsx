import { Box, Typography } from '@mui/material';
import React, { FC, useMemo } from 'react';
import { castMember, characterOf } from '../../../content/campaign';
import { introOf, meetingsOf } from '../../../content/campaignIntros';
import { tracesMet } from '../../../content/campaignLegacy';
import { beatsAt } from '../../../content/campaignBeats';
import IntroCard from '../introCard/IntroCard';
import TraceChip from '../traceChip/TraceChip';
import EpilogueView from '../epilogueView/EpilogueView';
import {
  askedLine,
  entryOption,
  exitOf,
  leavingLine,
  renderEntry,
  settingOf,
} from '../../../content/campaignText';
import { useLocale, useT } from '../../../i18n';
import { outcomeToken } from '../../../themes/palette';
import type { Voice } from '../../../content/storedPlayback';
import type { Campaign, CampaignState } from '../../../types/campaign';

type JournalProps = {
  campaign: Campaign;
  state: CampaignState;
  /** The narrator's voice for announcements. */
  voice?: Voice;
};

/** The arc so far, newest last (spec 018 US1g); the quest journal's Tale tab (spec 020 stage 6). */
const Journal: FC<JournalProps> = ({ campaign, state, voice = 'classic' }) => {
  const t = useT();
  const { locale } = useLocale();
  // A welcomed recruit is told by the narrator's line that follows.
  const entries = state.log.filter(
    (e) => e.kind !== 'arcEnd' && !(e.kind === 'recruit' && e.accepted),
  );
  // Spec 024 stage 2: each person's card where the tale first names them.
  const meetings = useMemo(
    () => meetingsOf(campaign, state),
    [campaign, state],
  );
  const cardsAt = (index: number) => {
    const here = meetings.filter((m) => m.at === index);
    if (!here.length) return null;
    return (
      <Box sx={{ display: 'grid', gap: 1, mt: 1 }}>
        {here.map((m) => {
          const intro = introOf(campaign, state, m, locale);
          return (
            intro && (
              <IntroCard
                key={m.key}
                intro={intro}
                npc={
                  m.kind === 'cast'
                    ? castMember(campaign, m.id)?.npc
                    : undefined
                }
                dense
              />
            )
          );
        })}
      </Box>
    );
  };
  // Spec 026 stage 2: whose trace a scene or a line told, once.
  const traces = useMemo(() => tracesMet(campaign, state), [campaign, state]);
  const traceAt = (index: number) => {
    const met = traces.find((m) => m.at === index);
    return (
      met && (
        <Box sx={{ mt: 0.5 }}>
          <TraceChip trace={met.trace} />
        </Box>
      )
    );
  };
  const tale = (
    <>
      {entries.length === 0 ? (
        <Typography color="text.secondary">
          {t('campaign.journal.empty')}
        </Typography>
      ) : (
        <Box
          component="ol"
          aria-label={t('campaign.journal.tale')}
          sx={{ m: 0, pl: 3, display: 'grid', gap: 1.5 }}
        >
          {entries.map((entry, i) => {
            if (entry.kind !== 'situation') {
              // A road taken, or the narrator telling time passing.
              return (
                <li key={`${entry.index}-${i}`}>
                  <Typography
                    variant="body2"
                    sx={{
                      fontStyle:
                        entry.kind === 'announcement' ? 'italic' : 'normal',
                      color: 'text.secondary',
                    }}
                  >
                    {[
                      askedLine(entry, campaign, locale, state.arc),
                      renderEntry(
                        entry,
                        state,
                        campaign,
                        locale,
                        state.arc,
                        voice,
                      ),
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  </Typography>
                  {traceAt(state.history.indexOf(entry))}
                  {cardsAt(state.history.indexOf(entry))}
                </li>
              );
            }
            const index = state.history.indexOf(entry);
            // Spec 024 stage 3: the scene's opening, as the page told it (setting, reaction, stake).
            const beats = beatsAt(campaign, state, index, locale);
            const setting = [
              settingOf(campaign, state, index, locale),
              beats.reaction,
              beats.stake,
            ]
              .filter(Boolean)
              .join(' ');
            const exit = exitOf(state, campaign, index, locale);
            const leaving = leavingLine(campaign, state, index, locale);
            const name =
              (entry.actor && characterOf(campaign, entry.actor)?.firstName) ||
              '';
            return (
              <li key={`${entry.index}-${i}`}>
                {setting && (
                  <Typography
                    variant="body2"
                    sx={{ color: 'text.secondary', mb: 0.5 }}
                  >
                    {setting}
                  </Typography>
                )}
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {entryOption(entry, locale, campaign, state)}
                  {name && ` — ${name}`}{' '}
                  <Box
                    component="span"
                    sx={{
                      px: 0.75,
                      borderRadius: 1,
                      bgcolor: outcomeToken(entry.outcome),
                      color: 'badgeText.main',
                      fontWeight: 700,
                    }}
                  >
                    {t(`campaign.outcome.${entry.outcome}`)}
                  </Box>
                </Typography>
                <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                  {renderEntry(entry, state, campaign, locale)}
                  {exit && ` ${exit}`}
                </Typography>
                {leaving && (
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'text.secondary',
                      fontStyle: 'italic',
                      mt: 0.5,
                    }}
                  >
                    {leaving}
                  </Typography>
                )}
                {traceAt(index)}
                {cardsAt(index)}
              </li>
            );
          })}
        </Box>
      )}
      <EpilogueView campaign={campaign} state={state} dense />
    </>
  );
  return tale;
};

export default Journal;
