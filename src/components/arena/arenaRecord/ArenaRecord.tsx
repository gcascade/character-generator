import { EmojiEvents as TrophyIcon } from '@mui/icons-material';
import { Box, Chip, Typography } from '@mui/material';
import React, { FC } from 'react';
import {
  type ArenaRecord as Record,
  titlesOf,
} from '../../../content/storedRecords';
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
    <Box component="section" aria-label={t('arena.record')} sx={{ mt: 1 }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        <TrophyIcon fontSize="small" sx={{ color: 'text.secondary' }} />
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('arena.recordLine', {
            matches: record.matches,
            wins: record.wins,
            defeats: record.defeats,
          })}
        </Typography>
      </Box>
      {titlesOf(record).length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>
          {titlesOf(record).map((title) => (
            <Chip
              key={title}
              size="small"
              color="primary"
              variant="outlined"
              label={t(`arena.title.${title}`)}
            />
          ))}
        </Box>
      )}
    </Box>
  );
};

export default ArenaRecord;
