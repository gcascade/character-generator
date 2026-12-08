import {
  Delete as DeleteIcon,
  PlayArrow as ResumeIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Chip,
  Typography,
} from '@mui/material';
import React, { FC, useMemo, useState } from 'react';
import { campaignStatus, replay } from '../../../content/campaign';
import {
  companyNameOf,
  goalOf,
  villainOf,
} from '../../../content/campaignText';
import { useLocale, useT } from '../../../i18n';
import type { Campaign } from '../../../types/campaign';
import PortraitStack from '../../arena/portraitStack/PortraitStack';
import CardGrid from '../../common/cardGrid/CardGrid';

type CampaignListProps = {
  campaigns: Campaign[];
  onResume: (id: string) => void;
  onDelete: (id: string) => void;
};

/** Campaigns kept in this browser (spec 018 US4). */
const CampaignList: FC<CampaignListProps> = ({
  campaigns,
  onResume,
  onDelete,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const [confirming, setConfirming] = useState<string>();
  const statuses = useMemo(
    () =>
      new Map(campaigns.map((c) => [c.id, campaignStatus(replay(c))] as const)),
    [campaigns],
  );
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });

  if (!campaigns.length) {
    return (
      <Typography color="text.secondary">{t('campaign.empty')}</Typography>
    );
  }
  return (
    <CardGrid label={t('campaign.list')}>
      {campaigns.map((campaign) => {
        const arc = campaign.arcs.length - 1;
        const goal = goalOf(campaign, arc, locale);
        const villain = villainOf(campaign, arc, locale);
        const status: ReturnType<typeof campaignStatus> =
          statuses.get(campaign.id) ?? 'playing';
        return (
          <Card
            key={campaign.id}
            component="article"
            aria-label={companyNameOf(campaign, locale)}
            variant="outlined"
          >
            <CardContent sx={{ display: 'grid', gap: 1 }}>
              <Typography variant="h6" component="h3">
                {companyNameOf(campaign, locale)}
              </Typography>
              <Typography variant="body2">{goal.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {t('campaign.villain')} — {villain.name}
              </Typography>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  flexWrap: 'wrap',
                }}
              >
                <PortraitStack
                  characters={campaign.company.map((m) => m.character)}
                  size={40}
                />
                <Chip
                  size="small"
                  label={t(`campaign.status.${status}`)}
                  color={status === 'playing' ? 'primary' : 'default'}
                />
              </Box>
              <Typography variant="body2" color="text.secondary">
                {t('campaign.lastPlayed', {
                  date: date.format(
                    new Date(campaign.playedAt ?? campaign.createdAt),
                  ),
                })}
              </Typography>
            </CardContent>
            <CardActions>
              <Button
                startIcon={<ResumeIcon />}
                onClick={() => onResume(campaign.id)}
              >
                {t('campaign.resume')}
              </Button>
              <Button
                color={confirming === campaign.id ? 'error' : 'inherit'}
                startIcon={<DeleteIcon />}
                onClick={() => {
                  if (confirming === campaign.id) {
                    setConfirming(undefined);
                    onDelete(campaign.id);
                  } else setConfirming(campaign.id);
                }}
                onBlur={() => setConfirming(undefined)}
              >
                {confirming === campaign.id
                  ? t('campaign.deleteConfirm')
                  : t('campaign.delete')}
              </Button>
            </CardActions>
          </Card>
        );
      })}
    </CardGrid>
  );
};

export default CampaignList;
