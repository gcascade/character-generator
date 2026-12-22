import { PersonOutlined as UnknownIcon } from '@mui/icons-material';
import { Box, Chip, Paper, Typography } from '@mui/material';
import React, { FC } from 'react';
import type { Intro } from '../../../content/campaignIntros';
import { useT } from '../../../i18n';
import type { Npc } from '../../../types/npc';
import CharacterImage from '../../character/characterImage/CharacterImage';
import TraceChip from '../traceChip/TraceChip';
import NpcPortrait from '../../npc/npcPortrait/NpcPortrait';

type IntroCardProps = {
  intro: Intro;
  /** A side character's own portrait (or race emblem). */
  npc?: Npc;
  /** Smaller, for the journal's list. */
  dense?: boolean;
};

const PORTRAIT = { xs: 64, sm: 88 };

/**
 * Spec 024 stage 2: who the company just met. Words only (look, manner, what is known and said), with a painted
 * portrait when there is one, else the side character's portrait or a plain emblem. Pictures are decorative.
 */
const IntroCard: FC<IntroCardProps> = ({ intro, npc, dense }) => {
  const t = useT();
  const size = dense ? 56 : PORTRAIT;
  const titleId = `intro-${intro.key.replace(/[^a-z0-9-]/gi, '-')}`;
  return (
    <Paper
      component="section"
      variant="outlined"
      aria-labelledby={titleId}
      data-intro={intro.kind}
      sx={{
        p: dense ? 1.5 : 2,
        display: 'grid',
        gridTemplateColumns: 'auto minmax(0, 1fr)',
        gap: 1.5,
        alignItems: 'start',
        bgcolor: 'campaign.page',
        color: 'campaign.onPage',
      }}
    >
      <Box
        aria-hidden
        sx={{
          width: size,
          height: size,
          borderRadius: 1,
          overflow: 'hidden',
          display: 'grid',
          placeItems: 'center',
          bgcolor: 'action.hover',
        }}
      >
        {intro.art ? (
          <Box
            component="img"
            src={intro.art}
            alt=""
            sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : intro.member ? (
          <CharacterImage
            race={intro.member.race}
            characterClass={intro.member.characterClass}
            gender={intro.member.gender}
            firstName={intro.member.firstName}
            lastName={intro.member.lastName}
            portraitId={intro.member.portraitId}
            age={intro.member.age}
            height="100%"
            width="100%"
            crop
            zoomable={false}
          />
        ) : npc ? (
          <NpcPortrait npc={npc} height="100%" width="100%" crop />
        ) : (
          <UnknownIcon fontSize="large" />
        )}
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          gap: 0.5,
          minWidth: 0,
        }}
      >
        <Box
          component="p"
          sx={{
            m: 0,
            typography: 'overline',
            lineHeight: 1.4,
            color: 'text.secondary',
          }}
        >
          {t(`campaign.intro.kind.${intro.kind}`)}
        </Box>
        <Typography
          id={titleId}
          variant={dense ? 'subtitle1' : 'h6'}
          component="h3"
          sx={{ lineHeight: 1.2 }}
        >
          {intro.name}
        </Typography>
        <Box
          sx={{
            display: 'flex',
            gap: 1,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <Typography variant="body2" color="text.secondary">
            {intro.title}
          </Typography>
          {intro.role && (
            <Chip
              size="small"
              variant="outlined"
              label={t(`campaign.cast.role.${intro.role}`)}
            />
          )}
        </Box>
        {intro.trace && (
          <Box>
            <TraceChip trace={intro.trace} />
          </Box>
        )}
        {intro.look && <Typography variant="story">{intro.look}</Typography>}
        {intro.manner && (
          <Typography variant="body2">{intro.manner}</Typography>
        )}
        <Typography variant="body2">{intro.known}</Typography>
        {intro.rumoured && (
          <Typography variant="body2" color="text.secondary">
            {t('campaign.intro.rumoured', { text: intro.rumoured })}
          </Typography>
        )}
      </Box>
    </Paper>
  );
};

export default IntroCard;
