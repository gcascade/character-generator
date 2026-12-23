import {
  ExpandMore as ExpandIcon,
  Insights as SkillsIcon,
} from '@mui/icons-material';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import React, { FC, useState } from 'react';
import {
  bondOf,
  characterOf,
  freeMembers,
  ITEMS,
  passivesOf,
} from '../../../content/campaign';
import { CAMPAIGN, CAMPAIGN_TEXTS } from '../../../content/data';
import { depthOf, everyAffliction } from '../../../content/campaignAfflictions';
import {
  regardsOf,
  regardWho,
  regardWord,
} from '../../../content/campaignTowns';
import {
  companyNameOf,
  direText,
  foeName,
  itemDescription,
  itemName,
  skillName,
} from '../../../content/campaignText';
import { renderCharacter } from '../../../content/character';
import { label } from '../../../content/labels';
import { useLocale, useT, type MessageKey } from '../../../i18n';
import type { Campaign, CampaignState } from '../../../types/campaign';
import PortraitStack from '../../arena/portraitStack/PortraitStack';
import ThreadChip from '../threadChip/ThreadChip';
import { itemArt } from '../../../content/campaignArt';
import HintChip from '../../common/hintChip/HintChip';
import CastList from '../castList/CastList';
import SkillGrid from '../../arena/skillGrid/SkillGrid';
import type { MemberState, RelicState } from '../../../types/campaign';

type CompanySheetProps = {
  campaign: Campaign;
  state: CampaignState;
  /** Spec 020 stage 6: inside the journal, without the fold and the people met (the journal has its own tab). */
  plain?: boolean;
};

const capitalized = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** An item as a chip whose hint says what it is and what it helps with (maintainer feedback). */
/** Spec 021 stage 3: what a member lost after a failure and has not won back, in words. */
export const LostChips: FC<{ state: CampaignState; member: string }> = ({
  state,
  member,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const lost = (state.lost ?? []).filter(
    (l) => l.member === member && !l.recovered,
  );
  return (
    <>
      {lost.map((l, i) => (
        <HintChip
          key={`${l.item}-${i}`}
          label={t('campaign.lost.item', {
            item: capitalized(itemName(l.item, locale)),
            how: t(`campaign.lost.how.${l.how}`),
          })}
          hint={t('campaign.lost.hint')}
          variant="outlined"
        />
      ))}
    </>
  );
};

/**
 * Spec 021 stage 4: a member's afflictions in words: those carried (a deep one says so), then those overcome or
 * broken. Never a number.
 */
export const AfflictionChips: FC<{ state: CampaignState; member: string }> = ({
  state,
  member,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const texts = CAMPAIGN_TEXTS[locale].afflictions;
  return (
    <>
      {everyAffliction(state, member).map((a) => {
        const text = texts[a.kind];
        if (!text) return null;
        const over = a.overcome !== undefined || a.broken !== undefined;
        return (
          <HintChip
            key={a.kind}
            label={
              a.broken !== undefined
                ? t('campaign.affliction.broken', { affliction: text.label })
                : a.overcome !== undefined
                  ? t('campaign.affliction.overcome', {
                      affliction: text.label,
                    })
                  : text.label
            }
            hint={
              a.deep && !over
                ? `${text.hint} ${t(
                    depthOf(a) > 1
                      ? 'campaign.affliction.deeper'
                      : 'campaign.affliction.deep',
                  )}`
                : text.hint
            }
            color={over ? 'default' : 'error'}
            variant="outlined"
          />
        );
      })}
    </>
  );
};

/**
 * Spec 021 stage 5: how peoples, factions and rulers see the company, in words (hatred … honour), built by its deeds.
 */
export const RegardChips: FC<{ campaign: Campaign; state: CampaignState }> = ({
  campaign,
  state,
}) => {
  const t = useT();
  const { locale } = useLocale();
  const regards = regardsOf(state);
  if (!regards.length) return null;
  return (
    <Box>
      <Typography variant="subtitle2" component="h3">
        {t('campaign.regard.title')}
      </Typography>
      <Box
        sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}
        aria-label={t('campaign.regard.title')}
      >
        {regards.map(([key, value]) => (
          <HintChip
            key={key}
            label={t('campaign.regard.label', {
              who: regardWho(campaign, key, locale),
              word: CAMPAIGN_TEXTS[locale].living.regard[regardWord(value)],
            })}
            hint={t('campaign.regard.hint')}
            color={value > 0 ? 'success' : 'error'}
            variant="outlined"
          />
        ))}
      </Box>
    </Box>
  );
};

export const ItemChip: FC<{
  item: string;
  member: MemberState;
  /** Spec 027 stage 3: what the company knows of it, when it has a past. */
  relic?: RelicState;
}> = ({ item, member, relic }) => {
  const t = useT();
  const { locale } = useLocale();
  // A relic has no blacksmith's level: its hint says that it was kept.
  const level = relic ? 0 : (member.upgrades?.[item] ?? 0);
  const name = capitalized(itemName(item, locale));
  const skills = Object.keys(ITEMS.get(item)?.bonuses ?? {}).map((skill) =>
    skillName(skill, locale),
  );
  const hint = [
    itemDescription(item, locale),
    ...(relic
      ? CAMPAIGN_TEXTS[locale].relics[item].pieces.slice(0, relic.told)
      : []),
    skills.length
      ? t('campaign.item.helps', { skills: skills.join(', ') })
      : '',
    ...(CAMPAIGN.passives[item] ?? []).map((p) =>
      t(`campaign.passive.${p}.hint`),
    ),
    level ? t('campaign.item.level', { level }) : '',
  ]
    .filter(Boolean)
    .join(' ');
  const art = itemArt(item);
  return (
    <HintChip
      label={level ? t('campaign.level', { item: name, level }) : name}
      hint={hint}
      variant="outlined"
      {...(art && {
        icon: (
          <Box
            component="img"
            src={art}
            alt=""
            aria-hidden
            data-art="item"
            sx={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              objectFit: 'cover',
            }}
          />
        ),
      })}
    />
  );
};

/** The company: each member's state, gold, food and standing (spec 018). */
const CompanySheet: FC<CompanySheetProps> = ({ campaign, state, plain }) => {
  const t = useT();
  const { locale } = useLocale();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const [skillsOf, setSkillsOf] = useState<string>();
  const name = companyNameOf(campaign, locale);
  const shown = skillsOf ? state.members[skillsOf] : undefined;
  const lostBy = (id: string) =>
    (state.lost ?? []).some((l) => l.member === id && !l.recovered);

  const body = (
    <>
      <Box
        sx={{
          display: 'flex',
          gap: 1,
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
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
        <HintChip
          label={t('campaign.reputation', {
            value:
              state.reputation > 0 ? `+${state.reputation}` : state.reputation,
          })}
          hint={t('campaign.hint.reputation')}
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
          // Spec 020 stage 4: a sworn enemy has a face.
          const foe =
            d.id === 'swornEnemy' && state.sworn
              ? foeName(campaign, state.sworn.by, locale)
              : '';
          return (
            <HintChip
              key={d.id}
              label={
                foe ? t('campaign.sworn.label', { name: foe }) : dire.label
              }
              hint={
                foe
                  ? t('campaign.sworn.hint', { name: capitalized(foe) })
                  : dire.hint
              }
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
            ['free', 'away', 'captured'].includes(state.members[other]?.status);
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
              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr)',
                  gap: 0.5,
                  minWidth: 0,
                  // A long chip (a quest and how it ended) wraps instead of running off a phone.
                  '& .MuiChip-root': { height: 'auto', minHeight: 24 },
                  '& .MuiChip-label': { whiteSpace: 'normal' },
                }}
              >
                <Typography
                  sx={{
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5,
                    flexWrap: 'wrap',
                  }}
                >
                  {character.firstName}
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
                  <Tooltip
                    title={t('campaign.skills.open', {
                      name: character.firstName,
                    })}
                  >
                    <IconButton
                      size="small"
                      aria-label={t('campaign.skills.open', {
                        name: character.firstName,
                      })}
                      onClick={() => setSkillsOf(id)}
                    >
                      <SkillsIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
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
                  <AfflictionChips state={state} member={id} />
                  <ThreadChip campaign={campaign} state={state} member={id} />
                  {(state.marks?.injuries[id] ?? []).map((injury) => (
                    <HintChip
                      key={injury.id}
                      label={
                        CAMPAIGN_TEXTS[locale].injuries[injury.id]?.name ?? ''
                      }
                      hint={
                        CAMPAIGN_TEXTS[locale].injuries[injury.id]?.hint ?? ''
                      }
                      color="error"
                    />
                  ))}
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
                {m.items.length || lostBy(id) ? (
                  <Box
                    sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}
                    aria-label={t('campaign.items')}
                  >
                    {m.items.map((item, i) => (
                      <ItemChip
                        key={`${item}-${i}`}
                        item={item}
                        member={m}
                        relic={state.relics?.[item]}
                      />
                    ))}
                    <LostChips state={state} member={id} />
                  </Box>
                ) : (
                  <Typography variant="body2" color="text.secondary">
                    {t('campaign.noItems')}
                  </Typography>
                )}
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
      <RegardChips campaign={campaign} state={state} />
      {!plain && <CastList campaign={campaign} state={state} />}
      {shown && skillsOf && (
        <Dialog
          open
          onClose={() => setSkillsOf(undefined)}
          fullWidth
          maxWidth="sm"
        >
          <DialogTitle>
            {t('campaign.skills', {
              name: characterOf(campaign, skillsOf)?.firstName ?? '',
            })}
          </DialogTitle>
          <DialogContent>
            <SkillGrid
              skills={shown.skills}
              name={characterOf(campaign, skillsOf)?.firstName ?? ''}
              hideHp
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setSkillsOf(undefined)}>
              {t('campaign.skills.close')}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </>
  );
  if (plain) {
    return (
      <Box
        component="section"
        aria-label={t('campaign.company')}
        sx={{ display: 'grid', gap: 2 }}
      >
        {body}
      </Box>
    );
  }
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
          {name}
        </Typography>
      </AccordionSummary>
      <AccordionDetails sx={{ display: 'grid', gap: 2 }}>
        {body}
      </AccordionDetails>
    </Accordion>
  );
};

export default CompanySheet;
