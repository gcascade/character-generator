import { Add as AddIcon, Remove as RemoveIcon } from '@mui/icons-material';
import {
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  OutlinedInput,
} from '@mui/material';
import React, { FC } from 'react';
import { useT } from '../../../i18n';
import { MAX_TOURNAMENT } from '../../../types/arena';

type FormatPickerProps = {
  /** Two or more for a tournament; none is a single match. */
  matches?: number;
  onChange: (matches?: number) => void;
};

/** The number of matches: one is a single match, more a tournament (spec 016). */
const FormatPicker: FC<FormatPickerProps> = ({ matches, onChange }) => {
  const t = useT();
  const count = matches ?? 1;
  const set = (next: number) => onChange(next > 1 ? next : undefined);

  // An outlined field, like the selects beside it, with − and + inside.
  return (
    <FormControl size="small" sx={{ minWidth: 220 }}>
      <InputLabel htmlFor="arena-format" shrink>
        {t('arena.format')}
      </InputLabel>
      <OutlinedInput
        id="arena-format"
        label={t('arena.format')}
        notched
        readOnly
        value={
          count > 1
            ? t('arena.tournamentOf', { count })
            : t('arena.singleMatch')
        }
        inputProps={{ 'aria-live': 'polite', style: { textAlign: 'center' } }}
        sx={{ px: 0.5 }}
        startAdornment={
          <InputAdornment position="start" sx={{ mr: 0 }}>
            <IconButton
              size="small"
              aria-label={t('arena.format.less')}
              disabled={count <= 1}
              onClick={() => set(count - 1)}
            >
              <RemoveIcon fontSize="small" />
            </IconButton>
          </InputAdornment>
        }
        endAdornment={
          <InputAdornment position="end" sx={{ ml: 0 }}>
            <IconButton
              size="small"
              aria-label={t('arena.format.more')}
              disabled={count >= MAX_TOURNAMENT}
              onClick={() => set(count + 1)}
            >
              <AddIcon fontSize="small" />
            </IconButton>
          </InputAdornment>
        }
      />
    </FormControl>
  );
};

export default FormatPicker;
