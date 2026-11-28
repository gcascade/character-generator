import { EmojiEvents as TrophyIcon } from '@mui/icons-material';
import { Box, Typography } from '@mui/material';
import React, { FC } from 'react';
import type { ArenaRecord as Record } from '../../../content/storedRecords';
import { useT } from '../../../i18n';

type ArenaRecordProps = {
  /** Nothing is shown for a character who never finished a match. */
  record?: Record;
};

/** A saved character's arena record (spec 014 FR-008). */
const ArenaRecord: FC<ArenaRecordProps> = ({ record }) => {
  const t = useT();
  if (!record?.matches) return null;
  return (
    <Box
      component="section"
      aria-label={t('arena.record')}
      sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 1 }}
    >
      <TrophyIcon fontSize="small" sx={{ color: 'text.secondary' }} />
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {t('arena.recordLine', {
          matches: record.matches,
          wins: record.wins,
          defeats: record.defeats,
        })}
      </Typography>
    </Box>
  );
};

export default ArenaRecord;
