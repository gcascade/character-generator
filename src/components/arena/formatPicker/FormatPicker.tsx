import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import React, { FC } from 'react';
import { useT } from '../../../i18n';
import { TOURNAMENT_SIZES, type Tournament } from '../../../types/arena';

type FormatPickerProps = {
  /** None is a single match. */
  matches?: Tournament['matches'];
  onChange: (matches?: Tournament['matches']) => void;
};

/** A single match, or a tournament of 3 or 5 matches (spec 016). */
const FormatPicker: FC<FormatPickerProps> = ({ matches, onChange }) => {
  const t = useT();
  return (
    <ToggleButtonGroup
      size="small"
      exclusive
      value={matches ?? 1}
      aria-label={t('arena.format')}
      onChange={(_, value: number | null) => {
        if (value === null) return;
        onChange(value === 1 ? undefined : (value as Tournament['matches']));
      }}
    >
      <ToggleButton value={1}>{t('arena.singleMatch')}</ToggleButton>
      {TOURNAMENT_SIZES.map((size) => (
        <ToggleButton key={size} value={size}>
          {t('arena.tournamentOf', { count: size })}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
};

export default FormatPicker;
