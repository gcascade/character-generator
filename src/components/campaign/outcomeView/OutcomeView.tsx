import {
  AutoAwesome as CriticalSuccessIcon,
  CheckCircle as SuccessIcon,
  ArrowForward as AutoIcon,
  Cancel as FailureIcon,
  Dangerous as CriticalFailureIcon,
} from '@mui/icons-material';
import { Box, Chip, Typography } from '@mui/material';
import React, { FC } from 'react';
import {
  attitudeWord,
  castMember,
  characterOf,
} from '../../../content/campaign';
import { direText, itemName, skillName } from '../../../content/campaignText';
import { useLocale, useT, type Locale, type MessageKey } from '../../../i18n';
import { outcomeToken } from '../../../themes/palette';
import type {
  AppliedEffect,
  Campaign,
  Entry,
  Outcome,
} from '../../../types/campaign';
import HintChip from '../../common/hintChip/HintChip';

const ICONS: Record<Outcome, typeof AutoIcon> = {
  'critical-success': CriticalSuccessIcon,
  success: SuccessIcon,
  failure: FailureIcon,
  'critical-failure': CriticalFailureIcon,
  auto: AutoIcon,
};

type T = ReturnType<typeof useT>;

const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

/** A consequence in words, and what it means. */
export const effectText = (
  effect: AppliedEffect,
  campaign: Campaign,
  t: T,
  locale: Locale,
): { label: string; hint: string } => {
  const name =
    ('member' in effect &&
      effect.member &&
      characterOf(campaign, effect.member)?.firstName) ||
    '';
  switch (effect.kind) {
    case 'gold':
    case 'supplies':
    case 'reputation':
    case 'days':
      return {
        label: t(`effect.${effect.kind}`, { value: signed(effect.value) }),
        hint: effect.kind === 'supplies' ? t('campaign.hint.supplies') : '',
      };
    case 'fatigue':
      return {
        label: t('effect.fatigue', { name, value: signed(effect.value) }),
        hint: t('campaign.hint.fatigue'),
      };
    case 'hunger':
      return {
        label: t('effect.hunger', { value: effect.value }),
        hint: t('campaign.hint.hunger'),
      };
    case 'ate':
      return { label: t('effect.ate'), hint: '' };
    case 'item':
    case 'loseItem':
      return {
        label: t(`effect.${effect.kind}`, {
          name,
          item: itemName(effect.item, locale),
        }),
        hint: '',
      };
    case 'wound':
      return {
        label: t('effect.wound', {
          name,
          wound: t(`arena.wound.${effect.wound}`),
        }),
        hint: t('campaign.hint.wound'),
      };
    case 'ailment':
      return {
        label: t('effect.ailment', {
          name,
          ailment: t(`arena.ailment.${effect.ailment}` as MessageKey),
        }),
        hint: t('campaign.hint.ailment'),
      };
    case 'dire': {
      const dire = direText(effect.dire, locale);
      const label = effect.escalated
        ? t('effect.escalated', { dire: dire.label })
        : name
          ? t('effect.dire', { name, dire: dire.label })
          : t('effect.companyDire', { dire: dire.label });
      return {
        label: effect.escalated && name ? `${name}: ${label}` : label,
        hint: dire.hint,
      };
    }
    case 'cure': {
      const what = effect.dire
        ? direText(effect.dire, locale).label
        : effect.wound
          ? t(`arena.wound.${effect.wound}`)
          : effect.ailment
            ? t(`arena.ailment.${effect.ailment}` as MessageKey)
            : '';
      return {
        label: name
          ? t('effect.cure', { name, what })
          : t('effect.companyCure', { what }),
        hint: '',
      };
    }
    case 'death':
      return { label: t('effect.death', { name }), hint: '' };
    case 'saved':
      return {
        label: t('effect.saved', { name, item: itemName(effect.item, locale) }),
        hint: '',
      };
    case 'reveal':
      return { label: t('effect.reveal', { name }), hint: '' };
    case 'bought':
    case 'sold':
    case 'forged':
      return {
        label: t(`effect.${effect.kind}`, {
          name,
          item: itemName(effect.item, locale),
        }),
        hint: '',
      };
    case 'upgraded':
      return {
        label: t('effect.upgraded', {
          name,
          item: itemName(effect.item, locale),
          level: effect.level,
        }),
        hint: t('campaign.hint.level'),
      };
    case 'flag':
      return {
        label: t(`effect.flag.${effect.flag}`),
        hint: t(`campaign.hint.flag.${effect.flag}`),
      };
    case 'rumour':
      return { label: t('effect.rumour'), hint: '' };
    case 'progress':
      return {
        label: t('effect.progress', {
          name,
          skill: skillName(effect.skill, locale),
          value: effect.value,
        }),
        hint: t('campaign.hint.progress'),
      };
    case 'offended':
      return {
        label: t('effect.offended', { name }),
        hint: t('campaign.hint.offended'),
      };
    case 'left':
    case 'betrayed':
    case 'joined':
    case 'rejoined':
      return { label: t(`effect.${effect.kind}`, { name }), hint: '' };
    case 'away':
      return {
        label: t('effect.away', { name }),
        hint: t('campaign.hint.away'),
      };
    case 'outOfFight':
      return {
        label: t('effect.outOfFight', { name }),
        hint: t('campaign.hint.outOfFight'),
      };
    case 'resisted':
      return {
        label: t('effect.resisted', {
          name,
          ailment: t(`arena.ailment.${effect.ailment}` as MessageKey),
        }),
        hint: '',
      };
    case 'bond':
      return {
        label: t(effect.value > 0 ? 'effect.bond.up' : 'effect.bond.down', {
          name,
          other: characterOf(campaign, effect.other)?.firstName ?? '',
        }),
        hint: t('campaign.hint.bond'),
      };
    case 'attitude':
      return {
        label: t('effect.attitude', {
          name: castMember(campaign, effect.cast)?.npc.firstName ?? '',
          word: t(`campaign.attitude.${attitudeWord(effect.value)}`),
        }),
        hint: t('campaign.hint.attitude'),
      };
  }
};

const isBad = (effect: AppliedEffect) => {
  switch (effect.kind) {
    case 'gold':
    case 'supplies':
    case 'reputation':
      return effect.value < 0;
    case 'fatigue':
      return effect.value > 0;
    case 'hunger':
    case 'wound':
    case 'ailment':
    case 'dire':
    case 'death':
    case 'loseItem':
    case 'offended':
    case 'left':
    case 'betrayed':
    case 'outOfFight':
      return true;
    case 'bond':
      return effect.value < 0;
    case 'attitude':
      return effect.by < 0;
    default:
      return false;
  }
};

type OutcomeViewProps = {
  entry: Entry;
  /** The outcome as told. */
  text: string;
  campaign: Campaign;
};

/** What a choice gave: the roll, the outcome, its text and consequences (spec 018). */
const OutcomeView: FC<OutcomeViewProps> = ({ entry, text, campaign }) => {
  const t = useT();
  const { locale } = useLocale();
  const Icon = ICONS[entry.outcome];
  const name =
    (entry.actor && characterOf(campaign, entry.actor)?.firstName) || '';
  // A road taken or a town visited: no roll, the journey is the outcome.
  const road = entry.kind === 'crossroads';
  const town =
    entry.kind === 'town' ||
    entry.kind === 'service' ||
    entry.kind === 'recruit';
  const roll =
    entry.roll === undefined
      ? t('campaign.noRoll', { name })
      : entry.rolls
        ? t('campaign.rolls', {
            name,
            first: entry.rolls[0],
            second: entry.rolls[1],
            roll: entry.roll,
            chance: entry.chance ?? 0,
          })
        : t('campaign.roll', {
            name,
            roll: entry.roll,
            chance: entry.chance ?? 0,
          });
  return (
    <Box
      component="section"
      aria-live="polite"
      aria-label={
        road
          ? t('campaign.road')
          : town
            ? t('campaign.inTown')
            : t(`campaign.outcome.${entry.outcome}`)
      }
      sx={{ display: 'grid', gap: 1 }}
    >
      <Box
        sx={{
          display: road || town ? 'none' : 'flex',
          gap: 1,
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        <Chip
          icon={<Icon />}
          label={t(`campaign.outcome.${entry.outcome}`)}
          sx={{
            bgcolor: outcomeToken(entry.outcome),
            color: 'badgeText.main',
            fontWeight: 700,
            '& .MuiChip-icon': { color: 'inherit' },
          }}
        />
        <Typography variant="body2" color="text.secondary">
          {roll}
        </Typography>
      </Box>
      <Typography variant="story">{text}</Typography>
      {entry.effects.length > 0 && (
        <Box
          component="ul"
          sx={{
            listStyle: 'none',
            p: 0,
            m: 0,
            display: 'flex',
            gap: 0.75,
            flexWrap: 'wrap',
          }}
        >
          {entry.effects.map((effect, i) => {
            const { label, hint } = effectText(effect, campaign, t, locale);
            return (
              <li key={`${effect.kind}-${i}`}>
                {hint ? (
                  <HintChip
                    label={label}
                    hint={hint}
                    color={isBad(effect) ? 'error' : 'default'}
                  />
                ) : (
                  <Chip
                    size="small"
                    label={label}
                    variant={isBad(effect) ? 'outlined' : 'filled'}
                  />
                )}
              </li>
            );
          })}
        </Box>
      )}
    </Box>
  );
};

export default OutcomeView;
