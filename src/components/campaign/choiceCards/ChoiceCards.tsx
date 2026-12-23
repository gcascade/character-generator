import { Fireplace as CampIcon } from '@mui/icons-material';
import { Box, ButtonBase, Typography } from '@mui/material';
import React, { FC } from 'react';
import { skillName, type RenderedOption } from '../../../content/campaignText';
import { daysWord, keyOf } from '../../../content/campaignView';
import { useLocale, useT, type MessageKey } from '../../../i18n';
import { DISPLAY_FONT, STORY_FONT } from '../../../themes/themes';
import type { Character } from '../../../types/character';
import { PLACE_ICONS } from '../decisionPanel/icons';
import { FramedPortrait } from '../partyFrames/PartyFrames';
import './ChoiceCards.css';

export type CardKind =
  | 'situation'
  | 'crossroads'
  | 'watch'
  | 'camp'
  | 'noReturn'
  /** Spec 021 stage 2: the answer to the adversary's bargain or surrender. */
  | 'bargain'
  | 'surrender'
  /** Spec 021 stage 3: pay a failure's price or yield to it, and what a watch night asks (no roll). */
  | 'toll'
  | 'night'
  /** Spec 026: a choice of the last act. */
  | 'closing';

type ChoiceCardsProps = {
  kind: CardKind;
  options: RenderedOption[];
  onChoose: (index: number) => void;
  /** While the scene is still being told. */
  disabled?: boolean;
  /** The member leading an option, for the portrait. */
  characterOf?: (member: string) => Character | undefined;
};

/** A small chip on a card: the approach, the skill, the kind of place. */
const Tag: FC<{ children: string }> = ({ children }) => (
  <Box
    component="span"
    sx={{
      px: 0.75,
      borderRadius: 0.5,
      bgcolor: 'background.default',
      color: 'text.secondary',
      fontSize: '0.7rem',
      letterSpacing: '0.1em',
      textTransform: 'uppercase',
      lineHeight: 1.6,
      whiteSpace: 'nowrap',
    }}
  >
    {children}
  </Box>
);

/** The words under a card's title: who leads and how, where and how far, or why it is shut. */
const useDetail = () => {
  const t = useT();
  const { locale } = useLocale();
  return (
    kind: CardKind,
    o: RenderedOption,
  ): { tags: string[]; text: string; reason?: string } => {
    if (!o.available) {
      return {
        tags: [],
        text: t(`campaign.reason.${o.reason ?? 'forbidden'}` as MessageKey),
      };
    }
    if (kind === 'crossroads') {
      const place = o.destination?.place.kind;
      if (!place) return { tags: [], text: t('campaign.camp.detail') };
      const days = daysWord(o.cost?.days ?? 1, t);
      const danger = o.danger ? t(`campaign.card.danger.${o.danger}`) : '';
      return {
        tags: [
          t(`place.${place}`),
          ...(o.destination?.known ? [t('campaign.known')] : []),
          // Rules ≥ 26: the road a rumour heard leads to (the company knows it: no hidden help).
          ...(o.rumour ? [t('campaign.card.rumour')] : []),
        ],
        text: [days, danger].filter(Boolean).join(' · '),
        // Spec 028: why the company would go there.
        ...(o.detail && { reason: o.detail }),
      };
    }
    if (kind === 'camp')
      return { tags: [], text: t(`campaign.vigil.hint.${o.id}` as MessageKey) };
    if (kind === 'noReturn') return { tags: [], text: o.detail ?? '' };
    if (
      kind === 'bargain' ||
      kind === 'surrender' ||
      kind === 'night' ||
      kind === 'closing'
    )
      return { tags: [], text: '' };
    if (kind === 'toll') {
      return {
        tags: [],
        text:
          o.price !== undefined ? t('campaign.price', { price: o.price }) : '',
      };
    }
    // Spec 022 stage 2: a reply in a conversation says what kind of reply it is (and its skill when it is weighed).
    if (o.reply) {
      const skill = o.skill ? skillName(o.skill, locale) : '';
      return {
        tags: [t(`campaign.reply.${o.reply}`), skill].filter(Boolean),
        text: '',
      };
    }
    // A scene, the watch: the approach and the skill, never the odds.
    const approach = o.approach ? t(`campaign.approach.${o.approach}`) : '';
    const skill = o.skill ? skillName(o.skill, locale) : '';
    return {
      tags: [approach, skill !== approach ? skill : ''].filter(Boolean),
      text: '',
    };
  };
};

/**
 * Spec 020 stage 6: the choices as cards. A scene's card shows who leads (portrait and name), the label and the
 * approach; a road shows its kind, its days in words and its danger in words. Nothing marks a card helped by a
 * clue or a favour, nor which is best, nor any odds. Each available card has its key (1–9).
 */
const ChoiceCards: FC<ChoiceCardsProps> = ({
  kind,
  options,
  onChoose,
  disabled,
  characterOf,
}) => {
  const t = useT();
  const detail = useDetail();
  return (
    <Box
      component="ul"
      sx={{
        listStyle: 'none',
        p: 0,
        m: 0,
        display: 'grid',
        gap: 1.5,
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 13rem), 1fr))',
      }}
    >
      {options.map((o) => {
        const key = keyOf(options, o);
        const leader = o.actor ? characterOf?.(o.actor) : undefined;
        const place =
          kind === 'crossroads' ? o.destination?.place.kind : undefined;
        const Icon =
          kind === 'crossroads'
            ? place
              ? PLACE_ICONS[place]
              : CampIcon
            : undefined;
        const { tags, text, reason } = detail(kind, o);
        const label =
          kind === 'crossroads' && !place ? t('campaign.camp') : o.label;
        return (
          <Box
            component="li"
            key={`${o.index}-${o.id}`}
            sx={{ display: 'grid' }}
          >
            <ButtonBase
              onClick={() => onChoose(o.index)}
              disabled={disabled || !o.available}
              aria-keyshortcuts={key}
              sx={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr)',
                justifyContent: 'stretch',
                alignContent: 'start',
                justifyItems: 'start',
                gap: 0.75,
                p: 1.5,
                pr: 3,
                position: 'relative',
                textAlign: 'left',
                borderRadius: 1.5,
                border: 1,
                borderColor: 'divider',
                borderBottomWidth: 3,
                bgcolor: 'campaign.page',
                color: 'campaign.onPage',
                boxShadow: 1,
                transition: 'transform 150ms, box-shadow 150ms',
                '&:hover': { transform: 'translateY(-2px)', boxShadow: 3 },
                '&.Mui-disabled': { opacity: o.available ? 0.85 : 0.55 },
                '&.Mui-focusVisible': {
                  outline: 3,
                  outlineColor: 'secondary.main',
                },
                '@media (prefers-reduced-motion: reduce)': {
                  transition: 'none',
                  '&:hover': { transform: 'none' },
                },
              }}
            >
              {(leader || o.actorName || Icon) && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  {leader ? (
                    <FramedPortrait character={leader} size={32} />
                  ) : (
                    Icon && (
                      <Icon sx={{ color: 'text.secondary' }} aria-hidden />
                    )
                  )}
                  {(leader || o.actorName) && kind !== 'crossroads' && (
                    <Typography variant="caption" color="text.secondary">
                      {t('campaign.card.leads', {
                        name: leader?.firstName ?? o.actorName ?? '',
                      })}
                    </Typography>
                  )}
                </Box>
              )}
              <Typography
                component="span"
                sx={{
                  fontFamily: STORY_FONT,
                  fontWeight: 700,
                  fontSize: '1.05rem',
                  lineHeight: 1.25,
                }}
              >
                {label}
              </Typography>
              {o.blockedLine && (
                <Typography
                  component="span"
                  variant="caption"
                  color="text.secondary"
                  data-blocked
                  sx={{ fontStyle: 'italic' }}
                >
                  {o.blockedLine}
                </Typography>
              )}
              {reason && (
                <Typography component="span" variant="body2">
                  {reason}
                </Typography>
              )}
              {(tags.length > 0 || text) && (
                <Box
                  component="span"
                  sx={{
                    display: 'flex',
                    gap: 0.75,
                    flexWrap: 'wrap',
                    alignItems: 'center',
                  }}
                >
                  {tags.map((tag) => (
                    <Tag key={tag}>{tag}</Tag>
                  ))}
                  {text && (
                    <Typography
                      component="span"
                      variant="caption"
                      color="text.secondary"
                    >
                      {text}
                    </Typography>
                  )}
                </Box>
              )}
              {key && (
                <Box
                  component="kbd"
                  aria-hidden
                  className="choice-card-key"
                  data-key={key}
                  sx={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    fontFamily: DISPLAY_FONT,
                    fontSize: '0.7rem',
                    color: 'text.secondary',
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 0.5,
                    px: 0.5,
                    lineHeight: 1.4,
                    display: { xs: 'none', sm: 'block' },
                  }}
                />
              )}
            </ButtonBase>
          </Box>
        );
      })}
    </Box>
  );
};

export default ChoiceCards;
