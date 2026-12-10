import {
  AutoFixOff as CurseIcon,
  Bedtime as FatigueIcon,
  Bloodtype as WoundIcon,
  NoFood as HungerIcon,
  PersonalInjury as InjuryIcon,
  Sick as AilmentIcon,
  Warning as DireIcon,
} from '@mui/icons-material';
import { Box, ButtonBase, Tooltip, Typography } from '@mui/material';
import React, { FC } from 'react';
import { characterOf } from '../../../content/campaign';
import { conditionsOf, type Condition } from '../../../content/campaignView';
import { label } from '../../../content/labels';
import { reducedMotion } from '../../../hooks/useTypewriter';
import { useLocale, useT } from '../../../i18n';
import { DISPLAY_FONT } from '../../../themes/themes';
import type { Campaign, CampaignState } from '../../../types/campaign';
import type { Character } from '../../../types/character';
import CharacterImage from '../../character/characterImage/CharacterImage';
import './PartyFrames.css';

export const CONDITION_ICONS: Record<Condition, typeof WoundIcon> = {
  wound: WoundIcon,
  fatigue: FatigueIcon,
  ailment: AilmentIcon,
  curse: CurseIcon,
  dire: DireIcon,
  injury: InjuryIcon,
  hunger: HungerIcon,
};

/** A portrait in a gilded frame (frames, cards, the sheet). */
export const FramedPortrait: FC<{
  character: Character;
  size: number;
  faded?: boolean;
}> = ({ character: c, size, faded }) => (
  <Box
    aria-hidden
    sx={{
      width: size,
      height: size,
      flexShrink: 0,
      borderRadius: size > 60 ? 1.5 : '50%',
      overflow: 'hidden',
      border: 2,
      borderColor: 'secondary.main',
      boxShadow: 1,
      opacity: faded ? 0.5 : 1,
      filter: faded ? 'grayscale(1)' : undefined,
      '& img': { display: 'block' },
    }}
  >
    <CharacterImage
      race={c.race}
      characterClass={c.characterClass}
      gender={c.gender}
      firstName={c.firstName}
      lastName={c.lastName}
      portraitId={c.portraitId}
      age={c.age}
      height={size}
      width={size}
      crop
    />
  </Box>
);

/** A condition as a pictogram that explains itself in words. */
export const ConditionMark: FC<{ condition: Condition }> = ({ condition }) => {
  const t = useT();
  const Icon = CONDITION_ICONS[condition];
  const words = t(`campaign.condition.${condition}`);
  return (
    <Tooltip title={words} enterTouchDelay={0} arrow>
      <Box
        component="span"
        role="img"
        aria-label={words}
        data-condition={condition}
        sx={{
          width: 22,
          height: 22,
          borderRadius: '50%',
          display: 'inline-grid',
          placeItems: 'center',
          bgcolor: 'background.default',
          color: condition === 'fatigue' ? 'text.secondary' : 'error.main',
          border: 1,
          borderColor: 'divider',
        }}
      >
        <Icon sx={{ fontSize: 14 }} />
      </Box>
    </Tooltip>
  );
};

type PartyFramesProps = {
  campaign: Campaign;
  state: CampaignState;
  onOpen: (member: string) => void;
  /** Members hurt by the last choice: their frame shakes once (US9). */
  shaking?: string[];
};

/**
 * Spec 020 stage 6: the company as framed portraits, in company order: name, class and race, and what weighs on
 * each in pictograms (words on hover). The fallen are greyed, the away marked. A frame opens the member's sheet.
 */
const PartyFrames: FC<PartyFramesProps> = ({
  campaign,
  state,
  onOpen,
  shaking = [],
}) => {
  const t = useT();
  const { locale } = useLocale();
  const motion = !reducedMotion();
  return (
    <Box
      component="section"
      aria-label={t('campaign.frames')}
      sx={{ display: 'grid', gap: 1 }}
    >
      {state.order.map((id) => {
        const c = characterOf(campaign, id);
        const m = state.members[id];
        if (!c || !m) return null;
        const lost = m.status === 'dead' || m.status === 'gone';
        const conditions = lost ? [] : conditionsOf(state, id);
        const shake = motion && shaking.includes(id);
        return (
          <Box
            key={id}
            data-member={id}
            data-shaking={shaking.includes(id) || undefined}
            className={shake ? 'party-frame-shake' : undefined}
            sx={{
              position: 'relative',
              bgcolor: 'campaign.page',
              borderRadius: 1.5,
              border: 1,
              borderColor: 'divider',
              boxShadow: 1,
            }}
          >
            <ButtonBase
              onClick={() => onOpen(id)}
              aria-label={t('campaign.frames.open', { name: c.firstName })}
              sx={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                gap: 1.5,
                p: 1,
                borderRadius: 1.5,
                textAlign: 'left',
              }}
            >
              <FramedPortrait character={c} size={56} faded={lost} />
              <Box sx={{ minWidth: 0, opacity: lost ? 0.7 : 1 }}>
                <Typography
                  component="span"
                  sx={{
                    display: 'block',
                    fontFamily: DISPLAY_FONT,
                    fontWeight: 700,
                    fontVariant: 'small-caps',
                    lineHeight: 1.2,
                  }}
                >
                  {c.firstName}
                </Typography>
                <Typography
                  component="span"
                  variant="caption"
                  sx={{ display: 'block', color: 'text.secondary' }}
                >
                  {label('class', c.characterClass, c.gender, locale)}{' '}
                  {label('race', c.race, c.gender, locale).toLocaleLowerCase(
                    locale,
                  )}
                  {m.status !== 'free' &&
                    ` · ${t(`campaign.member.${m.status}`)}`}
                </Typography>
              </Box>
            </ButtonBase>
            {/* Outside the button: each pictogram explains itself on hover, focus or tap. */}
            <Box
              sx={{
                display: 'flex',
                gap: 0.5,
                flexWrap: 'wrap',
                px: 1,
                pb: 1,
                pl: 9.5,
                mt: -1,
              }}
            >
              {conditions.length ? (
                conditions.map((condition) => (
                  <ConditionMark key={condition} condition={condition} />
                ))
              ) : !lost && m.status === 'free' ? (
                <Typography variant="caption" color="text.secondary">
                  {t('campaign.frames.fit')}
                </Typography>
              ) : null}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
};

export default PartyFrames;
