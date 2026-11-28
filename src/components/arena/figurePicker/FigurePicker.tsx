import { Casino as RandomIcon } from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Typography,
} from '@mui/material';
import React, { FC } from 'react';
import { figureOf } from '../../../content/arena';
import { label } from '../../../content/labels';
import { useLocale, useT } from '../../../i18n';
import { type Figure, MAX_FIGURES } from '../../../types/arena';
import type { Npc } from '../../../types/npc';

type FigurePickerProps = {
  figures: Figure[];
  /** Saved side characters that can be added. */
  saved: Npc[];
  onAdd: (figure: Figure) => void;
  onRemove: (index: number) => void;
  /** Adds a random side character. */
  onRandom: VoidFunction;
};

/** Side characters seen around the arena: they help, sell, pray, boo… and never fight (spec 015). */
const FigurePicker: FC<FigurePickerProps> = ({
  figures,
  saved,
  onAdd,
  onRemove,
  onRandom,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const full = figures.length >= MAX_FIGURES;
  const available = saved.filter(
    (npc) => !figures.some((f) => f.sourceId && f.sourceId === npc.id),
  );
  const role = (f: Pick<Figure, 'occupation' | 'gender'>) =>
    label('occupation', f.occupation, f.gender, locale);

  return (
    <Box
      component="section"
      aria-label={t('arena.figures')}
      sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}
    >
      <Typography variant="h6" component="h2">
        {t('arena.figures')}
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {t('arena.figuresHint', { max: MAX_FIGURES })}
      </Typography>
      {figures.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {figures.map((f, index) => (
            <Chip
              key={`${f.firstName}-${index}`}
              label={`${f.firstName} (${role(f)})`}
              onDelete={() => onRemove(index)}
            />
          ))}
        </Box>
      )}
      <Box
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'center' }}
      >
        {available.length > 0 && (
          <FormControl size="small" sx={{ minWidth: 240 }} disabled={full}>
            <InputLabel id="arena-figure-add">
              {t('arena.addFigure')}
            </InputLabel>
            <Select
              labelId="arena-figure-add"
              label={t('arena.addFigure')}
              value=""
              onChange={(event) => {
                const npc = available.find((n) => n.id === event.target.value);
                if (npc) onAdd(figureOf(npc));
              }}
            >
              {available.map((npc) => (
                <MenuItem key={npc.id} value={npc.id}>
                  {npc.firstName} {npc.lastName} · {role(npc)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}
        <Button startIcon={<RandomIcon />} onClick={onRandom} disabled={full}>
          {t('arena.randomFigure')}
        </Button>
      </Box>
    </Box>
  );
};

export default FigurePicker;
