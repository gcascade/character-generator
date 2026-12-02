import { ExpandMore as ExpandIcon } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Typography,
} from '@mui/material';
import React, { FC } from 'react';
import { useT, type MessageKey } from '../../../i18n';

/** The topics of the guide, in reading order. */
const GUIDE_TOPICS = [
  'dice',
  'perks',
  'body',
  'bonds',
  'beasts',
  'masters',
  'setup',
] as const;

/** How the arena works, folded under the roster (maintainer feedback). */
const ArenaGuide: FC = () => {
  const t = useT();
  return (
    <Accordion disableGutters variant="outlined">
      <AccordionSummary expandIcon={<ExpandIcon />}>
        <Typography
          component="span"
          variant="subtitle1"
          sx={{ fontWeight: 600 }}
        >
          {t('arena.guide')}
        </Typography>
      </AccordionSummary>
      <AccordionDetails
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
        }}
      >
        {GUIDE_TOPICS.map((topic) => (
          <Box
            component="section"
            key={topic}
            aria-labelledby={`guide-${topic}`}
          >
            <Typography
              id={`guide-${topic}`}
              component="h4"
              variant="subtitle2"
              sx={{ fontWeight: 600 }}
            >
              {t(`arena.guide.${topic}` as MessageKey)}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {t(`arena.guide.${topic}.text` as MessageKey)}
            </Typography>
          </Box>
        ))}
      </AccordionDetails>
    </Accordion>
  );
};

export default ArenaGuide;
