import {
  Check as SealIcon,
  Flag as BannerIcon,
  Fort as LairIcon,
} from '@mui/icons-material';
import { Box, Typography } from '@mui/material';
import React, { FC, ReactNode, useId } from 'react';
import type { QuestView } from '../../../content/campaignQuest';
import { reducedMotion } from '../../../hooks/useTypewriter';
import { useT } from '../../../i18n';
import { DISPLAY_FONT } from '../../../themes/themes';
import './Trail.css';

type TrailProps = {
  quest: QuestView;
  /** Stage 6: clue kinds found with the last choice; their seals drop onto the trail. */
  fresh?: string[];
  /** Stage 6, phone: the map's medallion in the trail's corner. */
  corner?: ReactNode;
  /** The page already shows the quest's title (shared arcs). */
  untitled?: boolean;
};

/** The road drawn by the trail: from the company's start to the lair, winding. */
const ROAD = 'M 1 18 C 12 30, 22 6, 34 16 S 56 26, 66 14 S 84 6, 92 12';

/**
 * The quest's trail (spec 020): the act, the quest's title and one sentence, and the company's banner on a road
 * that ends at the adversary's lair (named), with a seal for each clue found on the way. No number, no step, no
 * tick: the banner's place and the seals are all there is (FR-032).
 */
const Trail: FC<TrailProps> = ({ quest, fresh = [], corner, untitled }) => {
  const t = useT();
  const gradient = `trail-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  // Arcs begun before the plot have no acts: the page's goal is all they show.
  if (!quest.act) return null;
  const found = quest.clues.filter((c) => c.found);
  const motion = !reducedMotion();
  return (
    <Box
      component="section"
      aria-label={t('campaign.trail.label')}
      className="trail"
      sx={{
        display: 'grid',
        gap: { xs: 0.5, md: 3 },
        alignItems: 'center',
        gridTemplateColumns: {
          xs: 'minmax(0, 1fr) auto',
          md: 'minmax(0, 22rem) minmax(0, 1fr)',
        },
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="overline"
          sx={{
            color: 'text.secondary',
            letterSpacing: '0.25em',
            lineHeight: 1.6,
          }}
        >
          {quest.actName}
        </Typography>
        <Typography
          component={untitled ? 'p' : 'h2'}
          sx={{
            fontFamily: DISPLAY_FONT,
            fontWeight: 700,
            fontVariant: 'small-caps',
            fontSize: { xs: '1.1rem', sm: '1.5rem' },
            color: 'primary.main',
            lineHeight: 1.2,
          }}
        >
          {quest.title}
        </Typography>
        <Typography
          variant="story"
          sx={{
            fontStyle: 'italic',
            color: 'text.secondary',
            display: { xs: 'none', sm: 'block' },
          }}
        >
          {quest.sentence}
        </Typography>
      </Box>
      {corner && (
        <Box sx={{ display: { md: 'none' }, gridRow: { xs: '1 / 3' } }}>
          {corner}
        </Box>
      )}
      <Box
        className="trail-road"
        style={{ '--progress': quest.progress } as React.CSSProperties}
        sx={{ color: 'campaign.trail', minWidth: 0 }}
      >
        <svg viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden>
          <defs>
            {/* Darker as it nears the lair. */}
            <linearGradient id={gradient} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="currentColor" stopOpacity="0.45" />
              <stop offset="1" stopColor="currentColor" stopOpacity="1" />
            </linearGradient>
          </defs>
          <path
            d={ROAD}
            fill="none"
            stroke={`url(#${gradient})`}
            strokeWidth="3"
            strokeDasharray="1 5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {found.map((c, i) => (
          <Box
            component="span"
            key={c.kind}
            aria-hidden
            data-clue={c.kind}
            className={`trail-seal${
              motion && fresh.includes(c.kind) ? ' trail-seal-new' : ''
            }`}
            style={
              { '--seal': (i + 1) / (found.length + 1) } as React.CSSProperties
            }
            sx={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              bgcolor: 'campaign.page',
              border: 2,
              borderColor: 'campaign.trail',
              color: 'campaign.trail',
            }}
          >
            <SealIcon sx={{ fontSize: 14 }} />
          </Box>
        ))}
        <Box
          component="span"
          className="trail-banner"
          aria-hidden
          sx={{
            width: { xs: 36, sm: 44 },
            height: { xs: 36, sm: 44 },
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            boxShadow: 3,
          }}
        >
          <BannerIcon fontSize="small" />
        </Box>
        <Box
          className="trail-lair"
          title={t('campaign.trail.lair')}
          sx={{
            display: 'grid',
            justifyItems: 'center',
            color: 'text.primary',
          }}
        >
          <LairIcon sx={{ fontSize: { xs: 28, sm: 34 } }} aria-hidden />
          <Box
            component="span"
            sx={{
              fontFamily: DISPLAY_FONT,
              fontVariant: 'small-caps',
              fontSize: '0.75rem',
              textAlign: 'center',
              lineHeight: 1.1,
              maxWidth: '6rem',
            }}
          >
            {quest.adversary.name}
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default Trail;
