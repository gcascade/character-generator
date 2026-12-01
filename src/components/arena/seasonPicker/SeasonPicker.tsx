import {
  FormControl,
  FormHelperText,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
} from '@mui/material';
import React, { FC } from 'react';
import { RANDOM } from '../../../content/arenaConfig';
import { ARENA, ARENA_TEXTS } from '../../../content/data';
import { useLocale, useT } from '../../../i18n';

type SeasonPickerProps = {
  /** None is an ordinary season; `random` draws one for each match. */
  season?: string;
  onChange: (season?: string) => void;
};

const NONE = 'none';

/** The season of the games: full moon, harvest, eclipse (maintainer feedback). */
const SeasonPicker: FC<SeasonPickerProps> = ({ season, onChange }) => {
  const t = useT();
  const { locale } = useLocale();
  const texts = ARENA_TEXTS[locale].seasons;
  const value = season ?? NONE;
  const description =
    value === NONE
      ? t('arena.seasonNoneHint')
      : value === RANDOM
        ? t('arena.randomHint')
        : texts[value]?.description;
  return (
    <FormControl size="small" sx={{ minWidth: 220, maxWidth: 420 }}>
      <InputLabel id="arena-season">{t('arena.season')}</InputLabel>
      <Select
        labelId="arena-season"
        label={t('arena.season')}
        value={value}
        onChange={(event) =>
          onChange(event.target.value === NONE ? undefined : event.target.value)
        }
        renderValue={(selected) =>
          selected === NONE
            ? t('arena.seasonNone')
            : selected === RANDOM
              ? t('arena.random')
              : texts[selected]?.name
        }
      >
        <MenuItem value={NONE}>
          <ListItemText
            primary={t('arena.seasonNone')}
            secondary={t('arena.seasonNoneHint')}
          />
        </MenuItem>
        <MenuItem value={RANDOM}>
          <ListItemText
            primary={t('arena.random')}
            secondary={t('arena.randomHint')}
          />
        </MenuItem>
        {ARENA.seasons.map((s) => (
          <MenuItem key={s.id} value={s.id}>
            <ListItemText
              primary={texts[s.id].name}
              secondary={texts[s.id].description}
            />
          </MenuItem>
        ))}
      </Select>
      {description && <FormHelperText>{description}</FormHelperText>}
    </FormControl>
  );
};

export default SeasonPicker;
