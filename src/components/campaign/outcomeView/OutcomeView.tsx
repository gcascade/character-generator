import {
  AutoAwesome as CriticalSuccessIcon,
  CheckCircle as SuccessIcon,
  ArrowForward as AutoIcon,
  Cancel as FailureIcon,
  Dangerous as CriticalFailureIcon,
} from '@mui/icons-material';
import { Box, Chip, Typography } from '@mui/material';
import React, { FC } from 'react';
import { characterOf } from '../../../content/campaign';
import { sealArt } from '../../../content/campaignArt';
import { clueArc } from '../../../content/campaignClues';
import {
  effectText,
  isBad,
  shownEffects,
} from '../../../content/campaignEffects';
import {
  clueText,
  skyCounted,
  skyCountedKey,
} from '../../../content/campaignText';
import { useLocale, useT, type MessageKey } from '../../../i18n';
import { outcomeToken } from '../../../themes/palette';
import { DISPLAY_FONT } from '../../../themes/themes';
import type { Campaign, Entry, Outcome } from '../../../types/campaign';
import HintChip from '../../common/hintChip/HintChip';
import DialogueView, { type SpokenLine } from '../dialogueView/DialogueView';

const ICONS: Record<Outcome, typeof AutoIcon> = {
  'critical-success': CriticalSuccessIcon,
  success: SuccessIcon,
  failure: FailureIcon,
  'critical-failure': CriticalFailureIcon,
  auto: AutoIcon,
};

type OutcomeViewProps = {
  entry: Entry;
  /** The outcome as told. */
  text: string;
  /** Spec 020 stage 3: what the outcome meant, when it ended the scene. */
  exit?: string;
  campaign: Campaign;
  /** Spec 022 stage 2: the reply said in a conversation, shown as the company's bubble before how it landed. */
  said?: SpokenLine;
};

/** What a choice gave: the roll, the outcome, its text and consequences (spec 018). */
/** How a clue helped, by its kind (`clue-<villain>-<kind>`); the plain line for anything else. */
const KNEW_KINDS = [
  'weakness',
  'lieutenant',
  'insideAlly',
  'wayIn',
  'truePlan',
] as const;
const knewKey = (id: string): MessageKey => {
  const kind = KNEW_KINDS.find((k) => id.endsWith(`-${k}`));
  return kind ? `campaign.knew.${kind}` : 'campaign.knew';
};

const OutcomeView: FC<OutcomeViewProps> = ({
  entry,
  text,
  exit,
  campaign,
  said,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const Icon = ICONS[entry.outcome];
  // Painted seals, once all four exist; the word then stands beside it.
  const painted = sealArt(entry.outcome);
  const name =
    (entry.actor && characterOf(campaign, entry.actor)?.firstName) || '';
  // A road taken or a town visited: no roll, the journey is the outcome.
  const road = entry.kind === 'crossroads';
  const town =
    entry.kind === 'town' ||
    entry.kind === 'service' ||
    entry.kind === 'recruit';
  // Spec 026: a choice of the last act: its words are the outcome.
  const closing = entry.kind === 'closing';
  // A reply in a conversation that asked no roll: the words are the outcome.
  const spoken = !!said && entry.roll === undefined;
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
            : closing
              ? t('campaign.closing.title')
              : t(`campaign.outcome.${entry.outcome}`)
      }
      sx={{ display: 'grid', gap: 1 }}
    >
      <Box
        sx={{
          display: road || town || closing || spoken ? 'none' : 'flex',
          gap: 1,
          alignItems: 'center',
          flexWrap: 'wrap',
        }}
      >
        {/* Stage 6: the outcome as a wax seal. */}
        <Box
          role="img"
          aria-label={t(`campaign.outcome.${entry.outcome}`)}
          data-seal={entry.outcome}
          sx={{
            width: 64,
            height: 64,
            flexShrink: 0,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            textAlign: 'center',
            bgcolor: outcomeToken(entry.outcome),
            color: 'badgeText.main',
            boxShadow:
              'inset 0 -4px 8px color-mix(in srgb, currentColor 25%, transparent), 0 2px 4px color-mix(in srgb, var(--mui-palette-text-primary) 35%, transparent)',
            transform: 'rotate(-8deg)',
            p: 0.5,
            ...(painted && {
              backgroundImage: `url(${painted})`,
              backgroundSize: '125%',
              backgroundPosition: 'center',
              '& > *': { visibility: 'hidden' },
            }),
          }}
        >
          <Icon sx={{ fontSize: 18 }} aria-hidden />
          {/* A Box, not a Typography: the theme's responsive body sizes would override the seal's small size. */}
          <Box
            component="span"
            aria-hidden
            sx={{
              fontFamily: DISPLAY_FONT,
              fontWeight: 700,
              fontSize: '0.55rem',
              lineHeight: 1.05,
              textTransform: 'uppercase',
            }}
          >
            {t(`campaign.outcome.${entry.outcome}`)}
          </Box>
        </Box>
        {painted && (
          <Box
            component="span"
            aria-hidden
            data-seal-word
            sx={{ fontFamily: DISPLAY_FONT, fontWeight: 700 }}
          >
            {t(`campaign.outcome.${entry.outcome}`)}
          </Box>
        )}
        <Typography variant="body2" color="text.secondary">
          {roll}
        </Typography>
      </Box>
      {said && <DialogueView lines={[said]} />}
      <Typography variant="story" sx={{ whiteSpace: 'pre-line' }}>
        {text}
      </Typography>
      {exit && <Typography variant="story">{exit}</Typography>}
      {entry.knew?.map((id) => (
        // Spec 020 stage 2: what the company knew is told after the roll, never on the cards.
        <Typography key={id} variant="body2" sx={{ color: 'text.secondary' }}>
          {t(knewKey(id), {
            fact: clueText(
              campaign,
              clueArc(campaign, id),
              id,
              'found',
              locale,
            ),
          })}
        </Typography>
      ))}
      {skyCounted(entry).map((modifier) => (
        // Spec 020 stage 3: the sky is told after the roll, never before the choice.
        <Typography
          key={modifier.source}
          variant="body2"
          sx={{ color: 'text.secondary' }}
        >
          {t(`campaign.skyCounted.${skyCountedKey(modifier)}`)}
        </Typography>
      ))}
      {entry.warded && (
        // Spec 020 stage 4: the adversary's ward, told after the roll like the sky.
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('campaign.moveCounted.ward')}
        </Typography>
      )}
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
          {shownEffects(entry.effects).map((effect, i) => {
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
