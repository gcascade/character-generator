import {
  Close as DeclineIcon,
  GroupAdd as AcceptIcon,
} from '@mui/icons-material';
import { Box, Button, Chip, Paper, Typography } from '@mui/material';
import React, { FC } from 'react';
import { renderCharacter } from '../../../content/character';
import { label } from '../../../content/labels';
import { useLocale, useT } from '../../../i18n';
import type { Character } from '../../../types/character';
import PortraitStack from '../../arena/portraitStack/PortraitStack';

type RecruitCardProps = {
  character: Character;
  /** Met from My collection rather than drawn at random. */
  collection?: boolean;
  /** 0 welcomes the newcomer, 1 goes on without them. */
  onChoose: (index: number) => void;
  disabled?: boolean;
};

/** A newcomer the company may welcome (spec 018 stage 4): who they are, and the two answers. */
const RecruitCard: FC<RecruitCardProps> = ({
  character,
  collection,
  onChoose,
  disabled,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const name = character.firstName;
  const { gender } = character;
  const trait = renderCharacter(character, locale).depth.trait;
  return (
    <Paper
      component="section"
      variant="outlined"
      aria-labelledby="recruit-title"
      sx={{ p: 2, display: 'grid', gap: 1.5 }}
    >
      <Typography id="recruit-title" variant="h6" component="h2">
        {t('campaign.recruit.title')}
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'auto minmax(0, 1fr)',
          gap: 1.5,
          alignItems: 'center',
        }}
      >
        <PortraitStack characters={[character]} size={64} />
        <Box sx={{ display: 'grid', gap: 0.5, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 600 }}>{name}</Typography>
          <Typography variant="body2" color="text.secondary">
            {t('campaign.recruit.who', {
              class: label('class', character.characterClass, gender, locale),
              race: label('race', character.race, gender, locale),
            })}
            {' — '}
            {label('alignment', character.alignment, gender, locale)}
          </Typography>
          {collection && (
            <Chip
              size="small"
              variant="outlined"
              label={t('campaign.recruit.collection')}
              sx={{ justifySelf: 'start' }}
            />
          )}
        </Box>
      </Box>
      {trait && <Typography variant="story">{trait}</Typography>}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button
          variant="contained"
          startIcon={<AcceptIcon />}
          onClick={() => onChoose(0)}
          disabled={disabled}
          sx={{ textTransform: 'none' }}
        >
          {t('campaign.recruit.accept', { name })}
        </Button>
        <Button
          variant="outlined"
          startIcon={<DeclineIcon />}
          onClick={() => onChoose(1)}
          disabled={disabled}
          sx={{ textTransform: 'none' }}
        >
          {t('campaign.recruit.decline', { name })}
        </Button>
      </Box>
    </Paper>
  );
};

export default RecruitCard;
