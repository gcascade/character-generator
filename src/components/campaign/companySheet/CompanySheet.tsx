import { ExpandMore as ExpandIcon } from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Chip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { FC } from 'react';
import {
  bondOf,
  characterOf,
  freeMembers,
  passivesOf,
} from '../../../content/campaign';
import { CAMPAIGN } from '../../../content/data';
import { direText, itemName, skillName } from '../../../content/campaignText';
import { renderCharacter } from '../../../content/character';
import { label } from '../../../content/labels';
import { useLocale, useT, type MessageKey } from '../../../i18n';
import type { Campaign, CampaignState } from '../../../types/campaign';
import PortraitStack from '../../arena/portraitStack/PortraitStack';
import HintChip from '../../common/hintChip/HintChip';
import CastList from '../castList/CastList';

type CompanySheetProps = { campaign: Campaign; state: CampaignState };

/** The company: each member's state, gold, food and standing (spec 018). */
const CompanySheet: FC<CompanySheetProps> = ({ campaign, state }) => {
  const t = useT();
  const { locale } = useLocale();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <Accordion
      component="section"
      aria-label={t('campaign.company')}
      defaultExpanded={!phone}
      disableGutters
      slotProps={{ heading: { component: 'h2' } }}
    >
      <AccordionSummary expandIcon={<ExpandIcon />}>
        <Typography variant="h6" component="span">
          {t('campaign.company')}
        </Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ display: 'grid', gap: 2 }}>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Chip size="small" label={t('campaign.gold', { gold: state.gold })} />
          <HintChip
            label={t('campaign.supplies', {
              supplies: state.supplies,
              days: Math.floor(
                state.supplies / Math.max(1, freeMembers(state).length),
              ),
            })}
            hint={t('campaign.hint.supplies')}
            color={state.supplies ? 'default' : 'error'}
          />
          <Chip
            size="small"
            label={t('campaign.reputation', {
              value:
                state.reputation > 0
                  ? `+${state.reputation}`
                  : state.reputation,
            })}
          />
          {(state.flags ?? []).map((flag) => (
            <HintChip
              key={flag}
              label={t(`campaign.flag.${flag}`)}
              hint={t(`campaign.hint.flag.${flag}`)}
            />
          ))}
          {state.companyStates.map((d) => {
            const dire = direText(d.id, locale);
            return (
              <HintChip
                key={d.id}
                label={dire.label}
                hint={dire.hint}
                color="error"
              />
            );
          })}
        </Box>
        <Box
          component="ul"
          sx={{ listStyle: 'none', p: 0, m: 0, display: 'grid', gap: 2 }}
        >
          {state.order.map((id) => {
            const character = characterOf(campaign, id);
            const m = state.members[id];
            if (!character || !m) return null;
            const secret =
              state.revealed.includes(id) &&
              renderCharacter(character, locale).depth.secret;
            // Bonds are shown once they matter (stage 4); discontent never is.
            const present = (other: string) =>
              other !== id &&
              ['free', 'away', 'captured'].includes(
                state.members[other]?.status,
              );
            const bonded = (sign: 1 | -1) =>
              state.order
                .filter(
                  (other) =>
                    present(other) &&
                    sign * bondOf(state, id, other) >= CAMPAIGN.tuning.bondAt,
                )
                .map((other) => characterOf(campaign, other)?.firstName)
                .join(', ');
            const close = bonded(1);
            const odds = bonded(-1);
            const lost = m.status === 'dead' || m.status === 'gone';
            // Skills grown since joining (stage 4).
            const grown = Object.entries(m.base ?? {})
              .map(([skill, base]) => ({
                skill,
                value:
                  m.skills.values[skill as keyof typeof m.skills.values] - base,
              }))
              .filter((g) => g.value > 0);
            return (
              <Box
                component="li"
                key={id}
                aria-label={character.firstName}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'auto 1fr',
                  gap: 1.5,
                  opacity: lost ? 0.6 : 1,
                }}
              >
                <PortraitStack
                  characters={[character]}
                  size={48}
                  faded={[lost]}
                />
                <Box sx={{ display: 'grid', gap: 0.5, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600 }}>
                    {character.firstName}{' '}
                    <Typography
                      component="span"
                      variant="body2"
                      color="text.secondary"
                    >
                      {label(
                        'class',
                        character.characterClass,
                        character.gender,
                        locale,
                      )}{' '}
                      — {t(`campaign.member.${m.status}`)}
                    </Typography>
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    {m.dire.map((d) => {
                      const dire = direText(d.id, locale);
                      return (
                        <HintChip
                          key={d.id}
                          label={dire.label}
                          hint={dire.hint}
                          color="error"
                        />
                      );
                    })}
                    {m.wounds.map((w) => (
                      <HintChip
                        key={w}
                        label={t(`arena.wound.${w}`)}
                        hint={t('campaign.hint.wound')}
                      />
                    ))}
                    {m.ailments.map((a) => (
                      <HintChip
                        key={a.id}
                        label={t(`arena.ailment.${a.id}` as MessageKey)}
                        hint={t('campaign.hint.ailment')}
                      />
                    ))}
                    {m.fatigue > 0 && (
                      <HintChip
                        label={t('campaign.fatigue', { value: m.fatigue })}
                        hint={t('campaign.hint.fatigue')}
                      />
                    )}
                    {m.hunger > 0 && (
                      <HintChip
                        label={t('campaign.hunger', { value: m.hunger })}
                        hint={t('campaign.hint.hunger')}
                        color="error"
                      />
                    )}
                    {grown.map((g) => (
                      <HintChip
                        key={g.skill}
                        label={t('campaign.grown', {
                          skill: skillName(g.skill, locale),
                          value: g.value,
                        })}
                        hint={t('campaign.hint.progress')}
                        color="success"
                      />
                    ))}
                    {passivesOf(m).map((p) => (
                      <HintChip
                        key={p}
                        label={t(`campaign.passive.${p}`)}
                        hint={t(`campaign.passive.${p}.hint`)}
                      />
                    ))}
                    {close && (
                      <HintChip
                        label={t('campaign.bond.close', { names: close })}
                        hint={t('campaign.hint.bond')}
                      />
                    )}
                    {odds && (
                      <HintChip
                        label={t('campaign.bond.odds', { names: odds })}
                        hint={t('campaign.hint.bond')}
                        color="error"
                      />
                    )}
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {m.items.length
                      ? t('campaign.itemsList', {
                          items: m.items
                            .map((i) =>
                              m.upgrades?.[i]
                                ? t('campaign.level', {
                                    item: itemName(i, locale),
                                    level: m.upgrades[i],
                                  })
                                : itemName(i, locale),
                            )
                            .join(', '),
                        })
                      : t('campaign.noItems')}
                  </Typography>
                  {secret && (
                    <Typography variant="body2">
                      <strong>{t('campaign.secret')}</strong> — {secret}
                    </Typography>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
        <CastList campaign={campaign} state={state} />
      </AccordionDetails>
    </Accordion>
  );
};

export default CompanySheet;
