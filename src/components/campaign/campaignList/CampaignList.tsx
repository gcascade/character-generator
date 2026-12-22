import {
  Delete as DeleteIcon,
  MenuBook as BookIcon,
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
import { replay } from '../../../content/campaign';
import { endingWords } from '../../../content/campaignBook';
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

/** Campaigns kept in this browser (spec 018 US4): those in progress, then the finished ones, books to open (spec 026). */
const CampaignList: FC<CampaignListProps> = ({
  campaigns,
  onResume,
  onDelete,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const [confirming, setConfirming] = useState<string>();
  const states = useMemo(
    () => new Map(campaigns.map((c) => [c.id, replay(c)] as const)),
    [campaigns],
  );
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });

  if (!campaigns.length) {
    return (
      <Typography color="text.secondary">{t('campaign.empty')}</Typography>
    );
  }
  const cards = (list: Campaign[], label: string) => (
    <CardGrid label={label}>
      {list.map((campaign) => {
        const arc = campaign.arcs.length - 1;
        const goal = goalOf(campaign, arc, locale);
        const villain = villainOf(campaign, arc, locale);
        const state = states.get(campaign.id)!;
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
                {!state.ending && (
                  <Chip
                    size="small"
                    label={t('campaign.status.playing')}
                    color="primary"
                  />
                )}
              </Box>
              {state.ending && (
                // Spec 026 stage 3: how it ended, in words.
                <Typography variant="story" sx={{ fontStyle: 'italic' }}>
                  {t(endingWords(campaign, state), { villain: villain.name })}
                </Typography>
              )}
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
                startIcon={state.ending ? <BookIcon /> : <ResumeIcon />}
                onClick={() => onResume(campaign.id)}
              >
                {t(state.ending ? 'campaign.book.open' : 'campaign.resume')}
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
  const groups = [
    {
      title: t('campaign.list.running'),
      list: campaigns.filter((c) => !states.get(c.id)?.ending),
    },
    {
      title: t('campaign.list.finished'),
      list: campaigns.filter((c) => states.get(c.id)?.ending),
    },
  ].filter((group) => group.list.length);
  return (
    <Box sx={{ display: 'grid', gap: 4 }}>
      {groups.map(({ title, list }) => (
        <Box component="section" key={title} aria-label={title}>
          <Typography variant="h5" component="h2">
            {title}
          </Typography>
          {cards(list, title)}
        </Box>
      ))}
    </Box>
  );
};

export default CampaignList;
