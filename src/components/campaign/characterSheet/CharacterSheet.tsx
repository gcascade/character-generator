import { Close as CloseIcon } from '@mui/icons-material';
import {
  Box,
  ButtonBase,
  Drawer,
  IconButton,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { FC } from 'react';
import { bondOf, characterOf } from '../../../content/campaign';
import { renderCharacter } from '../../../content/character';
import { direText } from '../../../content/campaignText';
import { conditionsOf } from '../../../content/campaignView';
import { CAMPAIGN, CAMPAIGN_TEXTS } from '../../../content/data';
import { label } from '../../../content/labels';
import { useLocale, useT } from '../../../i18n';
import { DISPLAY_FONT } from '../../../themes/themes';
import type { Campaign, CampaignState } from '../../../types/campaign';
import SkillGrid from '../../arena/skillGrid/SkillGrid';
import ThreadChip from '../threadChip/ThreadChip';
import HintChip from '../../common/hintChip/HintChip';
import {
  AfflictionChips,
  ItemChip,
  LostChips,
} from '../companySheet/CompanySheet';
import { ConditionMark, FramedPortrait } from '../partyFrames/PartyFrames';

type CharacterSheetProps = {
  campaign: Campaign;
  state: CampaignState;
  /** The member shown; the drawer is closed without one. */
  member?: string;
  onClose: VoidFunction;
  onSwitch: (member: string) => void;
};

const Heading: FC<{ children: string }> = ({ children }) => (
  <Typography
    component="h3"
    variant="overline"
    sx={{ color: 'text.secondary', letterSpacing: '0.2em', lineHeight: 2 }}
  >
    {children}
  </Typography>
);

/**
 * Spec 020 stage 6: a member's sheet, in a drawer (full screen on phone). Portrait, who they are, a line of their
 * own, what weighs on them, their exact skills, the bag as slots (empty ones shown), bonds and marks in words.
 * Thumbnails switch members. Never discontent nor tolerance.
 */
const CharacterSheet: FC<CharacterSheetProps> = ({
  campaign,
  state,
  member,
  onClose,
  onSwitch,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const c = member ? characterOf(campaign, member) : undefined;
  const m = member ? state.members[member] : undefined;

  const body = () => {
    if (!c || !m || !member) return null;
    const lost = m.status === 'dead' || m.status === 'gone';
    const trait = renderCharacter(c, locale).depth.trait;
    const present = (other: string) =>
      other !== member &&
      ['free', 'away', 'captured'].includes(state.members[other]?.status);
    const bonded = (sign: 1 | -1) =>
      state.order
        .filter(
          (other) =>
            present(other) &&
            sign * bondOf(state, member, other) >= CAMPAIGN.tuning.bondAt,
        )
        .map((other) => characterOf(campaign, other)?.firstName)
        .join(', ');
    const close = bonded(1);
    const odds = bonded(-1);
    const injuries = state.marks?.injuries[member] ?? [];
    const slots = Math.max(CAMPAIGN.tuning.maxItems, m.items.length);
    return (
      <>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'auto minmax(0, 1fr)' },
            gap: 2,
            alignItems: 'start',
          }}
        >
          <FramedPortrait character={c} size={phone ? 120 : 150} faded={lost} />
          <Box sx={{ display: 'grid', gap: 0.75 }}>
            <Typography
              component="h2"
              sx={{
                fontFamily: DISPLAY_FONT,
                fontVariant: 'small-caps',
                fontSize: '1.75rem',
                lineHeight: 1.1,
              }}
            >
              {c.firstName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {label('class', c.characterClass, c.gender, locale)}{' '}
              {label('race', c.race, c.gender, locale).toLocaleLowerCase(
                locale,
              )}{' '}
              · {label('alignment', c.alignment, c.gender, locale)} ·{' '}
              {t('campaign.sheet.age', { age: c.age })}
              {m.status !== 'free' && ` · ${t(`campaign.member.${m.status}`)}`}
            </Typography>
            {trait && (
              <Typography variant="story" sx={{ fontStyle: 'italic' }}>
                {t('campaign.quote', { text: trait })}
              </Typography>
            )}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {conditionsOf(state, member).map((condition) => (
                <Box
                  key={condition}
                  sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}
                >
                  <ConditionMark condition={condition} />
                  <Typography variant="caption" color="text.secondary">
                    {t(`campaign.condition.${condition}`)}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
        <Box component="section" aria-label={t('campaign.sheet.skills')}>
          <Heading>{t('campaign.sheet.skills')}</Heading>
          <SkillGrid skills={m.skills} name={c.firstName} hideHp />
        </Box>
        <Box component="section" aria-label={t('campaign.sheet.bag')}>
          <Heading>{t('campaign.sheet.bag')}</Heading>
          <Box
            component="ul"
            sx={{
              listStyle: 'none',
              m: 0,
              p: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(5.5rem, 1fr))',
              gap: 1,
            }}
          >
            {Array.from({ length: slots }, (_, i) => {
              const item = m.items[i];
              return (
                <Box
                  component="li"
                  key={i}
                  aria-label={item ? undefined : t('campaign.sheet.empty')}
                  data-slot={item ? 'item' : 'empty'}
                  sx={{
                    minHeight: 56,
                    borderRadius: 1,
                    border: 1,
                    borderStyle: item ? 'solid' : 'dashed',
                    borderColor: 'divider',
                    display: 'grid',
                    placeItems: 'center',
                    p: 0.5,
                    bgcolor: item ? 'campaign.page' : 'transparent',
                  }}
                >
                  {item && (
                    <ItemChip
                      item={item}
                      member={m}
                      relic={state.relics?.[item]}
                    />
                  )}
                </Box>
              );
            })}
          </Box>
        </Box>
        <Box component="section" aria-label={t('campaign.sheet.marks')}>
          <Heading>{t('campaign.sheet.marks')}</Heading>
          <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap' }}>
            {close && (
              <HintChip
                label={t('campaign.bond.close', { names: close })}
                hint={t('campaign.hint.bond')}
                variant="outlined"
              />
            )}
            {odds && (
              <HintChip
                label={t('campaign.bond.odds', { names: odds })}
                hint={t('campaign.hint.bond')}
                color="error"
                variant="outlined"
              />
            )}
            <LostChips state={state} member={member} />
            <AfflictionChips state={state} member={member} />
            <ThreadChip campaign={campaign} state={state} member={member} />
            {injuries.map((injury) => (
              <HintChip
                key={injury.id}
                label={CAMPAIGN_TEXTS[locale].injuries[injury.id]?.name ?? ''}
                hint={CAMPAIGN_TEXTS[locale].injuries[injury.id]?.hint ?? ''}
                color="error"
                variant="outlined"
              />
            ))}
            {m.dire.map((d) => {
              const dire = direText(d.id, locale);
              return (
                <HintChip
                  key={d.id}
                  label={dire.label}
                  hint={dire.hint}
                  color="error"
                  variant="outlined"
                />
              );
            })}
            {m.wounds.map((w) => (
              <HintChip
                key={w}
                label={t(`arena.wound.${w}`)}
                hint={t('campaign.hint.wound')}
                variant="outlined"
              />
            ))}
          </Box>
        </Box>
      </>
    );
  };

  return (
    <Drawer
      anchor="right"
      open={!!c}
      onClose={onClose}
      slotProps={{
        paper: {
          role: 'dialog',
          'aria-label': c
            ? t('campaign.sheet.label', { name: c.firstName })
            : '',
          sx: {
            width: { xs: '100%', sm: 520 },
            bgcolor: 'campaign.page',
            color: 'campaign.onPage',
            p: { xs: 2, sm: 3 },
            display: 'grid',
            gap: 2,
            alignContent: 'start',
          },
        },
      }}
    >
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
        {state.order.map((id) => {
          const other = characterOf(campaign, id);
          if (!other) return null;
          const lost = ['dead', 'gone'].includes(state.members[id]?.status);
          return (
            <Tooltip key={id} title={other.firstName}>
              <ButtonBase
                onClick={() => onSwitch(id)}
                aria-label={other.firstName}
                aria-pressed={id === member}
                sx={{
                  borderRadius: 1,
                  outline: id === member ? 2 : 0,
                  outlineColor: 'primary.main',
                  outlineOffset: 2,
                  opacity: id === member ? 1 : 0.75,
                }}
              >
                <FramedPortrait character={other} size={44} faded={lost} />
              </ButtonBase>
            </Tooltip>
          );
        })}
        <Box sx={{ flexGrow: 1 }} />
        <IconButton onClick={onClose} aria-label={t('campaign.sheet.close')}>
          <CloseIcon />
        </IconButton>
      </Box>
      {body()}
    </Drawer>
  );
};

export default CharacterSheet;
