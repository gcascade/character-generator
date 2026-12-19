import { Box, Typography } from '@mui/material';
import React, { FC } from 'react';
import { characterOf } from '../../../content/campaign';
import {
  epilogueOf,
  handEpilogue,
  marksEpilogue,
} from '../../../content/campaignEpilogue';
import {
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
                    {renderEntry(
                      entry,
                      state,
                      campaign,
                      locale,
                      state.arc,
                      voice,
                    )}
                  </Typography>
                </li>
              );
            }
            const index = state.history.indexOf(entry);
            const setting = settingOf(campaign, state, index, locale);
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
                  {entryOption(entry, locale, campaign)}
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
                <Typography variant="body2">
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
              </li>
            );
          })}
        </Box>
      )}
      {state.ending && (
        <Box
          component="section"
          aria-label={t('campaign.epilogue')}
          sx={{ mt: 2 }}
        >
          <Typography variant="subtitle2" component="h3" sx={{ mb: 1 }}>
            {t('campaign.epilogue')}
          </Typography>
          {handEpilogue(campaign, state, locale) && (
            <Typography variant="body2" sx={{ mb: 1 }}>
              {handEpilogue(campaign, state, locale)}
            </Typography>
          )}
          {epilogueOf(campaign, state, locale).map((epilogue) => (
            <Typography key={epilogue.member} variant="body2" sx={{ mb: 1 }}>
              {epilogue.parts.join(' ')}
            </Typography>
          ))}
          {marksEpilogue(campaign, state, locale).length > 0 && (
            <Typography variant="body2" sx={{ mb: 1 }}>
              {marksEpilogue(campaign, state, locale).join(' ')}
            </Typography>
          )}
        </Box>
      )}
    </>
  );
  return tale;
};

export default Journal;
