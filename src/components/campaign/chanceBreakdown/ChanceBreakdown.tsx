import { Box, Typography } from '@mui/material';
import React, { FC } from 'react';
import { direText, itemName, skillName } from '../../../content/campaignText';
import { useLocale, useT, type Locale, type MessageKey } from '../../../i18n';
import type { Modifier, OptionView } from '../../../types/campaign';

type T = ReturnType<typeof useT>;

/** What a modifier's source is called: "Wounded arm", "Difficulty", "a sword". */
export const sourceLabel = (source: string, t: T, locale: Locale) => {
  const [kind, id = ''] = source.split(/\.(.*)/s);
  switch (kind) {
    case 'wound':
      return t(`arena.wound.${id}` as MessageKey);
    case 'ailment':
      return t(`arena.ailment.${id}` as MessageKey);
    case 'dire':
      return direText(id, locale).label;
    case 'item': {
      const name = itemName(id, locale);
      return name.charAt(0).toUpperCase() + name.slice(1);
    }
    case 'passive':
      return t(`campaign.passive.${id}` as MessageKey);
    default:
      return t(`breakdown.${kind}` as MessageKey);
  }
};

const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

type ChanceBreakdownProps = {
  option: OptionView;
  actorName: string;
};

/** Where a chance comes from: the skill, then every modifier (spec 018 FR-006c). */
const ChanceBreakdown: FC<ChanceBreakdownProps> = ({ option, actorName }) => {
  const t = useT();
  const { locale } = useLocale();
  if (option.chance === undefined || !option.skill) return null;
  const rows: Modifier[] = [
    {
      source: t('breakdown.base', {
        name: actorName,
        skill: skillName(option.skill, locale),
      }),
      value: option.base ?? 0,
    },
    ...option.modifiers.map((m) => ({
      source: sourceLabel(m.source, t, locale),
      value: m.value,
    })),
  ];
  const raw = rows.reduce((sum, r) => sum + r.value, 0);
  return (
    <Box
      component="section"
      aria-label={t('breakdown.title', { chance: option.chance })}
      sx={{ p: 1.5, bgcolor: 'background.default', borderRadius: 1 }}
    >
      <Typography variant="subtitle2" component="p">
        {t('breakdown.title', { chance: option.chance })}
      </Typography>
      <Box
        component="dl"
        sx={{
          m: 0,
          mt: 1,
          display: 'grid',
          gridTemplateColumns: '1fr auto',
          columnGap: 2,
          rowGap: 0.25,
          '& dd': {
            m: 0,
            textAlign: 'right',
            fontVariantNumeric: 'tabular-nums',
          },
        }}
      >
        {rows.map((row, i) => (
          <React.Fragment key={`${row.source}-${i}`}>
            <Typography component="dt" variant="body2">
              {row.source}
            </Typography>
            <Typography component="dd" variant="body2">
              {i === 0 ? row.value : signed(row.value)}
            </Typography>
          </React.Fragment>
        ))}
      </Box>
      {raw !== option.chance && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {t('breakdown.clamped')}
        </Typography>
      )}
      {option.worseOfTwo && (
        <Typography variant="body2" sx={{ mt: 1 }}>
          {t('breakdown.worseOfTwo')}
        </Typography>
      )}
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        {t('breakdown.criticals')}
      </Typography>
    </Box>
  );
};

export default ChanceBreakdown;
