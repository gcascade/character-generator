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

type ThemePickerProps = {
  /** None is the classic arena; `random` draws one for each match. */
  theme?: string;
  onChange: (theme?: string) => void;
};

const CLASSIC = 'classic';

/** The arena the match takes place in (spec 016). */
const ThemePicker: FC<ThemePickerProps> = ({ theme, onChange }) => {
  const t = useT();
  const { locale } = useLocale();
  const texts = ARENA_TEXTS[locale].themes;
  const value = theme ?? CLASSIC;
  const description =
    value === CLASSIC
      ? t('arena.themeClassicHint')
      : value === RANDOM
        ? t('arena.randomHint')
        : texts[value]?.description;
  return (
    <FormControl size="small" sx={{ minWidth: 240, maxWidth: 420 }}>
      <InputLabel id="arena-theme">{t('arena.theme')}</InputLabel>
      <Select
        labelId="arena-theme"
        label={t('arena.theme')}
        value={value}
        onChange={(event) =>
          onChange(
            event.target.value === CLASSIC ? undefined : event.target.value,
          )
        }
        renderValue={(selected) =>
          selected === CLASSIC
            ? t('arena.themeClassic')
            : selected === RANDOM
              ? t('arena.random')
              : texts[selected]?.name
        }
      >
        <MenuItem value={CLASSIC}>
          <ListItemText
            primary={t('arena.themeClassic')}
            secondary={t('arena.themeClassicHint')}
          />
        </MenuItem>
        <MenuItem value={RANDOM}>
          <ListItemText
            primary={t('arena.random')}
            secondary={t('arena.randomHint')}
          />
        </MenuItem>
        {ARENA.themes.map((th) => (
          <MenuItem key={th.id} value={th.id}>
            <ListItemText
              primary={texts[th.id].name}
              secondary={texts[th.id].description}
            />
          </MenuItem>
        ))}
      </Select>
      {description && <FormHelperText>{description}</FormHelperText>}
    </FormControl>
  );
};

export default ThemePicker;
