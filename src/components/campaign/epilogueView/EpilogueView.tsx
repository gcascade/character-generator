import { Box, Typography } from '@mui/material';
import React, { FC, useMemo } from 'react';
import { characterOf } from '../../../content/campaign';
import { epilogueChapters } from '../../../content/campaignEpilogue';
import { useLocale, useT } from '../../../i18n';
import { DISPLAY_FONT } from '../../../themes/themes';
import type { Campaign, CampaignState } from '../../../types/campaign';
import { FramedPortrait } from '../partyFrames/PartyFrames';

type EpilogueViewProps = {
  campaign: Campaign;
  state: CampaignState;
  /** In the journal: smaller text, no portraits. */
  dense?: boolean;
};

/**
 * Spec 026: what became of everything the campaign touched, chapter by chapter: the company, its adversaries, the people
 * and the places it met, then each member. Nothing while the campaign goes on.
 */
const EpilogueView: FC<EpilogueViewProps> = ({ campaign, state, dense }) => {
  const t = useT();
  const { locale } = useLocale();
  const chapters = useMemo(
    () => epilogueChapters(campaign, state, locale),
    [campaign, state, locale],
  );
  if (!chapters.length) return null;
  const text = dense ? 'body2' : 'body1';
  return (
    <Box
      component="section"
      aria-label={t('campaign.epilogue')}
      sx={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr)',
        gap: dense ? 1.5 : 2.5,
        ...(dense && { mt: 2 }),
      }}
    >
      <Typography variant={dense ? 'subtitle2' : 'h5'} component="h3">
        {t('campaign.epilogue')}
      </Typography>
      {chapters.map((chapter) => (
        <Box
          key={chapter.id}
          data-chapter={chapter.id}
          sx={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr)',
            gap: 1,
            pt: dense ? 1 : 2,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <Box
            component="h4"
            sx={{
              m: 0,
              fontFamily: DISPLAY_FONT,
              fontWeight: 700,
              fontVariant: 'small-caps',
              letterSpacing: '0.04em',
              fontSize: dense ? '1rem' : '1.2rem',
              color: 'primary.main',
            }}
          >
            {t(`campaign.epilogue.${chapter.id}`)}
          </Box>
          {chapter.paragraphs.map((p, i) => {
            const character =
              !dense && p.member ? characterOf(campaign, p.member) : undefined;
            return (
              <Box
                key={i}
                sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}
              >
                {character && (
                  <FramedPortrait character={character} size={48} />
                )}
                <Typography
                  variant={text}
                  sx={{ minWidth: 0, maxWidth: '68ch' }}
                >
                  {p.text}
                </Typography>
              </Box>
            );
          })}
        </Box>
      ))}
    </Box>
  );
};

export default EpilogueView;
