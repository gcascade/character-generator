import {
  Delete as DeleteIcon,
  BookmarkAdd as SaveIcon,
} from '@mui/icons-material';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  ListSubheader,
  MenuItem,
  Select,
  TextField,
  Tooltip,
} from '@mui/material';
import React, { FC, useState } from 'react';
import {
  PRESETS,
  sameConfig,
  type ArenaConfig,
  type Preset,
} from '../../../content/arenaConfig';
import { useT, type MessageKey } from '../../../i18n';

type PresetPickerProps = {
  config: ArenaConfig;
  /** Presets saved in this browser. */
  saved: Preset[];
  onApply: (config: ArenaConfig) => void;
  onSave: (name: string) => void;
  onDelete: (id: string) => void;
};

const CUSTOM = 'custom';

/**
 * Ready-made and saved arena setups (maintainer feedback); "Custom" when the
 * current choices match none of them, which can then be saved.
 */
const PresetPicker: FC<PresetPickerProps> = ({
  config,
  saved,
  onApply,
  onSave,
  onDelete,
}) => {
  const t = useT();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const all = [...PRESETS, ...saved];
  const current = all.find((p) => sameConfig(p.config, config));
  const nameOf = (p: Preset) =>
    p.name ?? t(`arena.preset.${p.id}` as MessageKey);
  const mine = current && saved.includes(current) ? current : undefined;

  const save = () => {
    if (!name.trim()) return;
    onSave(name);
    setName('');
    setNaming(false);
  };

  return (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
      <FormControl size="small" sx={{ minWidth: 260, maxWidth: 420 }}>
        <InputLabel id="arena-preset">{t('arena.preset')}</InputLabel>
        <Select
          labelId="arena-preset"
          label={t('arena.preset')}
          value={current?.id ?? CUSTOM}
          onChange={(event) => {
            const preset = all.find((p) => p.id === event.target.value);
            if (preset) onApply(preset.config);
          }}
        >
          {!current && (
            <MenuItem value={CUSTOM} disabled>
              {t('arena.presetCustom')}
            </MenuItem>
          )}
          {PRESETS.map((p) => (
            <MenuItem key={p.id} value={p.id}>
              {nameOf(p)}
            </MenuItem>
          ))}
          {saved.length > 0 && (
            <ListSubheader>{t('arena.presetSaved')}</ListSubheader>
          )}
          {saved.map((p) => (
            <MenuItem key={p.id} value={p.id}>
              {nameOf(p)}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      {!current && (
        <Tooltip title={t('arena.presetSave')}>
          <IconButton
            aria-label={t('arena.presetSave')}
            onClick={() => setNaming(true)}
          >
            <SaveIcon />
          </IconButton>
        </Tooltip>
      )}
      {mine && (
        <Tooltip title={t('arena.presetDelete')}>
          <IconButton
            aria-label={t('arena.presetDelete')}
            onClick={() => onDelete(mine.id)}
          >
            <DeleteIcon />
          </IconButton>
        </Tooltip>
      )}
      <Dialog open={naming} onClose={() => setNaming(false)}>
        <DialogTitle>{t('arena.presetSave')}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label={t('arena.presetName')}
            value={name}
            slotProps={{ htmlInput: { maxLength: 60 } }}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') save();
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNaming(false)}>{t('arena.cancel')}</Button>
          <Button variant="contained" disabled={!name.trim()} onClick={save}>
            {t('arena.save')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PresetPicker;
