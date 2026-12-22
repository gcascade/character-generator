import { AutoStories as ChronicleIcon } from '@mui/icons-material';
import { Box, Typography } from '@mui/material';
import React, { FC } from 'react';
import { titleText } from '../../../content/campaignEpilogue';
import { CAMPAIGN_TEXTS } from '../../../content/data';
import { placeName } from '../../../content/campaignText';
import type { CampaignRecord as Record } from '../../../content/storedCampaignRecords';
import { type Locale, useLocale, useT } from '../../../i18n';
import HintChip from '../../common/hintChip/HintChip';

type CampaignRecordProps = {
  /** Nothing is shown for a character who never lived an arc. */
  record?: Record;
};

/** The name of the quest a title comes from. */
const questTitle = (title: string, locale: Locale) => {
  const goalId = title.slice('quest:'.length);
  return CAMPAIGN_TEXTS[locale].goals[goalId]?.title ?? goalId;
};

const hintKey = (title: string) =>
  title.startsWith('bane:')
    ? 'campaign.record.hint.bane'
    : (`campaign.record.hint.${title}` as
        'campaign.record.hint.veteran' | 'campaign.record.hint.lastStanding');

/** A saved character's campaign record (spec 018 stage 5): arcs lived, titles, scars, where they fell. */
const CampaignRecord: FC<CampaignRecordProps> = ({ record }) => {
  const t = useT();
  const { locale } = useLocale();
  if (!record || (!record.arcs && !record.fell)) return null;
  return (
    <Box component="section" aria-label={t('campaign.record')} sx={{ mt: 1 }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        <ChronicleIcon fontSize="small" sx={{ color: 'text.secondary' }} />
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('campaign.record.line', { arcs: record.arcs, won: record.won })}
        </Typography>
      </Box>
      {record.titles.length > 0 && (
        <Box
          aria-label={t('campaign.record.titles')}
          sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}
        >
          {record.titles.map((title) => (
            <HintChip
              key={title}
              color="primary"
              label={titleText(title, locale)}
              hint={
                title.startsWith('quest:')
                  ? t('campaign.record.hint.quest', {
                      quest: questTitle(title, locale),
                    })
                  : t(hintKey(title))
              }
            />
          ))}
        </Box>
      )}
      {record.scars.length > 0 && (
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          {t('campaign.record.scars', {
            parts: record.scars
              .map((w) => t(`arena.wound.${w}`).toLocaleLowerCase(locale))
              .join(', '),
          })}
        </Typography>
      )}
      {record.fell && (
        <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
          {t('campaign.record.fell', {
            campaign: record.fell.name,
            place: placeName(record.fell.place, locale),
          })}
        </Typography>
      )}
    </Box>
  );
};

export default CampaignRecord;
