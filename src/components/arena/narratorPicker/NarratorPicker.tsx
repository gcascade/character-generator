import { FormControl, InputLabel, MenuItem, Select } from '@mui/material';
import React, { FC } from 'react';
import { VOICES, type Voice } from '../../../content/storedPlayback';
import { useT } from '../../../i18n';

type NarratorPickerProps = {
  voice: Voice;
  onChange: (voice: Voice) => void;
};

/** The narrator's voice, chosen with the rest of the arena (maintainer feedback). */
const NarratorPicker: FC<NarratorPickerProps> = ({ voice, onChange }) => {
  const t = useT();
  return (
    <FormControl size="small" sx={{ minWidth: 160 }}>
      <InputLabel id="arena-voice">{t('arena.voice')}</InputLabel>
      <Select
        labelId="arena-voice"
        label={t('arena.voice')}
        value={voice}
        onChange={(event) => onChange(event.target.value as Voice)}
      >
        {VOICES.map((value) => (
          <MenuItem key={value} value={value}>
            {t(`arena.voice.${value}`)}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};

export default NarratorPicker;
