import { Box, Typography } from '@mui/material';
import React, { FC } from 'react';
import {
  direText,
  itemName,
  riskOf,
  skillLevelOf,
  skillName,
  type Risk,
} from '../../../content/campaignText';
import { outcomeToken } from '../../../themes/palette';
import { useLocale, useT, type Locale, type MessageKey } from '../../../i18n';
import type { OptionView } from '../../../types/campaign';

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

/** A modifier told without numbers: ▲ helps, ▼ hinders, doubled from 10 points. */
export const modifierWord = (value: number, t: T) => {
  const much = Math.abs(value) >= 10;
  return value > 0
    ? `${much ? '▲▲' : '▲'} ${t(much ? 'breakdown.helpsMuch' : 'breakdown.helps')}`
    : `${much ? '▼▼' : '▼'} ${t(much ? 'breakdown.hindersMuch' : 'breakdown.hinders')}`;
};

/** The colour a risk word is shown in (outcome tokens). */
export const RISK_COLOR: Record<Risk, string> = {
  favourable: outcomeToken('success'),
  uncertain: outcomeToken('auto'),
  risky: outcomeToken('failure'),
  desperate: outcomeToken('critical-failure'),
};

type ChanceBreakdownProps = {
  option: OptionView;
  actorName: string;
};

/**
 * Where a chance comes from, in words (maintainer feedback: no percentages): the actor's skill level, then what
 * helps or hinders. The numbers only show on the dice once the choice is made.
 */
const ChanceBreakdown: FC<ChanceBreakdownProps> = ({ option, actorName }) => {
  const t = useT();
  const { locale } = useLocale();
  if (option.chance === undefined || !option.skill) return null;
  const risk = t(`risk.${riskOf(option.chance)}`);
  const modifiers = option.modifiers.filter((m) => m.value !== 0);
  const raw =
    (option.base ?? 0) + modifiers.reduce((sum, m) => sum + m.value, 0);
  return (
    <Box
      component="section"
      aria-label={t('breakdown.title', { risk })}
      sx={{ p: 1.5, bgcolor: 'background.default', borderRadius: 1 }}
    >
      <Typography variant="subtitle2" component="p">
        {t('breakdown.title', { risk })}
      </Typography>
      <Typography variant="body2" sx={{ mt: 1 }}>
        {t('breakdown.base', {
          name: actorName,
          skill: skillName(option.skill, locale),
          level: t(`skill.level.${skillLevelOf(option.base ?? 0)}`),
        })}
      </Typography>
      {modifiers.length > 0 && (
        <Box
          component="dl"
          sx={{
            m: 0,
            mt: 0.5,
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            columnGap: 2,
            rowGap: 0.25,
            '& dd': { m: 0, textAlign: 'right' },
          }}
        >
          {modifiers.map((m, i) => (
            <React.Fragment key={`${m.source}-${i}`}>
              <Typography component="dt" variant="body2">
                {sourceLabel(m.source, t, locale)}
              </Typography>
              <Typography
                component="dd"
                variant="body2"
                sx={{
                  color:
                    m.value > 0
                      ? outcomeToken('success')
                      : outcomeToken('failure'),
                }}
              >
                {modifierWord(m.value, t)}
              </Typography>
            </React.Fragment>
          ))}
        </Box>
      )}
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
