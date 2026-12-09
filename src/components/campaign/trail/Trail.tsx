import { Box, Typography } from '@mui/material';
import React, { FC } from 'react';
import type { QuestView } from '../../../content/campaignQuest';
import { useT } from '../../../i18n';
import './Trail.css';

type TrailProps = {
  quest: QuestView;
};

/** The road drawn by the trail: from the left edge to the lair, gently winding. */
const ROAD = 'M 2 14 C 22 2, 38 26, 58 14 S 86 4, 96 14';

/**
 * The quest's trail (spec 020): the act, the quest's title and one sentence, and the company's banner on a road
 * that ends at the adversary's lair, with a seal for each clue found on the way (stage 2). No number, no step: the
 * banner's place and the seals are all there is.
 */
const Trail: FC<TrailProps> = ({ quest }) => {
  const t = useT();
  // Arcs begun before the plot have no acts: the page's goal is all they show.
  if (!quest.act) return null;
  return (
    <Box
      component="section"
      aria-label={t('campaign.trail.label')}
      className="trail"
      sx={{ display: 'grid', gap: 0.5 }}
    >
      <Typography
        variant="overline"
        sx={{ color: 'primary.main', lineHeight: 1.5 }}
      >
        {quest.actName}
      </Typography>
      <Typography sx={{ fontStyle: 'italic' }}>{quest.sentence}</Typography>
      <Box
        className="trail-road"
        aria-hidden
        style={{ '--progress': quest.progress } as React.CSSProperties}
        sx={{
          color: 'text.secondary',
          '& .trail-banner': { color: 'primary.main' },
          '& .trail-seal': { color: 'secondary.main' },
          '& .trail-lair': { color: 'error.main' },
        }}
      >
        <svg viewBox="0 0 100 28" preserveAspectRatio="none">
          <path
            d={ROAD}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeDasharray="2.5 2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {/* Stage 2: a seal for each clue found, on the road already travelled; never a count. */}
        {quest.clues
          .filter((c) => c.found)
          .map((c, i, found) => (
            <span
              key={c.kind}
              className="trail-seal"
              style={
                {
                  '--seal': (i + 1) / (found.length + 1),
                } as React.CSSProperties
              }
            >
              ◈
            </span>
          ))}
        <span className="trail-banner">⚑</span>
        <span className="trail-lair" title={t('campaign.trail.lair')}>
          ☗
        </span>
      </Box>
    </Box>
  );
};

export default Trail;
