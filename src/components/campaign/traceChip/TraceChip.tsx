import { HistoryEdu as TraceIcon } from '@mui/icons-material';
import { Chip } from '@mui/material';
import React, { FC, useContext } from 'react';
import { Link as RouterLink } from 'react-router';
import { oldCompanyName } from '../../../content/campaignText';
import { CampaignContext } from '../../../contexts/CampaignContext';
import { useLocale, useT } from '../../../i18n';
import type { Trace } from '../../../types/campaign';
import HintChip from '../../common/hintChip/HintChip';

type TraceChipProps = { trace: Trace };

/**
 * Spec 026 stage 2: which earlier company left what is met here. It leads to that campaign while it is still kept in
 * this browser; once deleted, or in a shared arc, it only says whose trace this is.
 */
const TraceChip: FC<TraceChipProps> = ({ trace }) => {
  const t = useT();
  const { locale } = useLocale();
  const campaigns = useContext(CampaignContext)?.campaigns;
  const name = oldCompanyName(trace, locale);
  const label = t('campaign.trace.from', { name });
  const kept =
    trace.campaign && campaigns?.some((c) => c.id === trace.campaign);
  if (!kept)
    return (
      <HintChip
        icon={<TraceIcon fontSize="small" />}
        variant="outlined"
        label={label}
        hint={t('campaign.trace.hint')}
      />
    );
  return (
    <Chip
      component={RouterLink}
      to={`/campaign/${encodeURIComponent(trace.campaign!)}`}
      clickable
      size="small"
      variant="outlined"
      icon={<TraceIcon fontSize="small" />}
      label={label}
      aria-label={t('campaign.trace.open', { name })}
      sx={{ maxWidth: '100%' }}
    />
  );
};

export default TraceChip;
