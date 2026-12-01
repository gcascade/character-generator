import {
  FormControl,
  FormHelperText,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
} from '@mui/material';
import React, { FC } from 'react';
import { ARENA, ARENA_TEXTS } from '../../../content/data';
import { useLocale, useT } from '../../../i18n';

type ThemePickerProps = {
  /** None is the classic arena. */
  theme?: string;
  onChange: (theme?: string) => void;
  /** The arena is drawn for each match (a tournament). */
  disabled?: boolean;
};

const CLASSIC = 'classic';

/** The arena the match takes place in (spec 016). */
const ThemePicker: FC<ThemePickerProps> = ({ theme, onChange, disabled }) => {
  const t = useT();
  const { locale } = useLocale();
  const texts = ARENA_TEXTS[locale].themes;
  const value = theme ?? CLASSIC;
  const description =
    value === CLASSIC ? t('arena.themeClassicHint') : texts[value]?.description;
  return (
    <FormControl
      size="small"
      sx={{ minWidth: 240, maxWidth: 420 }}
      disabled={disabled}
    >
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
          selected === CLASSIC ? t('arena.themeClassic') : texts[selected]?.name
        }
      >
        <MenuItem value={CLASSIC}>
          <ListItemText
            primary={t('arena.themeClassic')}
            secondary={t('arena.themeClassicHint')}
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
