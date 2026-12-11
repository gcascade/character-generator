import {
  DirectionsRun as ChaseIcon,
  Shield as CompanyIcon,
  Whatshot as FoeIcon,
} from '@mui/icons-material';
import { Box, Typography } from '@mui/material';
import React, { FC } from 'react';
import { useT, type MessageKey } from '../../../i18n';
import { outcomeToken } from '../../../themes/palette';
import type { DuelAction, FightWord } from '../../../types/campaign';

type DuelPanelProps = {
  words: FightWord;
  /** What the adversary did after the last exchange, if anything. */
  action?: DuelAction;
  /** The adversary is running: the next exchange is a chase. */
  chase?: boolean;
};

/** How each word reads: good news for the company in the success colour, bad news in the failure colour. */
const FOE_TONE: Record<FightWord['foe'], string> = {
  falters: outcomeToken('critical-success'),
  wavers: outcomeToken('success'),
  holds: 'text.secondary',
  presses: outcomeToken('failure'),
};
const COMPANY_TONE: Record<FightWord['company'], string> = {
  holds: 'text.secondary',
  strained: outcomeToken('failure'),
  breaking: outcomeToken('critical-failure'),
};

const Line: FC<{ icon: React.ReactNode; color: string; text: string }> = ({
  icon,
  color,
  text,
}) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color }}>
    {icon}
    <Box component="span" sx={{ fontSize: '0.95rem', fontWeight: 600 }}>
      {text}
    </Box>
  </Box>
);

/**
 * Spec 021 stage 2: the confrontation in words only. How the adversary and the company stand, the adversary's last
 * move, and a chase when it runs. Never a number: two resolves within the same word look the same.
 */
const DuelPanel: FC<DuelPanelProps> = ({ words, action, chase }) => {
  const t = useT();
  return (
    <Box
      component="section"
      aria-label={t('campaign.duel.label')}
      data-foe={words.foe}
      data-company={words.company}
      sx={{
        mb: 1.5,
        p: 1.5,
        borderRadius: 1,
        border: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Typography
        variant="overline"
        component="h3"
        sx={{ color: 'text.secondary', lineHeight: 1.6 }}
      >
        {t('campaign.duel.label')}
      </Typography>
      <Box role="status" aria-live="polite" sx={{ display: 'grid', gap: 0.75 }}>
        <Line
          icon={<FoeIcon fontSize="small" />}
          color={FOE_TONE[words.foe]}
          text={t(`campaign.duel.foe.${words.foe}` as MessageKey)}
        />
        <Line
          icon={<CompanyIcon fontSize="small" />}
          color={COMPANY_TONE[words.company]}
          text={t(`campaign.duel.company.${words.company}` as MessageKey)}
        />
        {chase && (
          <Line
            icon={<ChaseIcon fontSize="small" />}
            color="text.primary"
            text={t('campaign.duel.chase')}
          />
        )}
        {action && !chase && (
          <Box
            component="p"
            sx={{ m: 0, color: 'text.secondary', fontSize: '0.85rem' }}
          >
            {t('campaign.duel.last', {
              action: t(`campaign.duel.action.${action}` as MessageKey),
            })}
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default DuelPanel;
