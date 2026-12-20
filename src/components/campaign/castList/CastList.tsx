import { BookmarkAdd as SaveIcon } from '@mui/icons-material';
import { Box, Button, Chip, Typography } from '@mui/material';
import React, { FC, useContext, useState } from 'react';
import { attitudeWord, castOf, isRevealed } from '../../../content/campaign';
import { lieutenantsOf } from '../../../content/campaignAdversary';
import { lieutenantArt } from '../../../content/campaignArt';
import {
  castFateOf,
  outOfRace,
  rivalryOf,
  roleOf,
} from '../../../content/campaignRivals';
import { lieutenantName, personOf } from '../../../content/campaignText';
import { CAMPAIGN_TEXTS } from '../../../content/data';
import { label } from '../../../content/labels';
import { NpcContext } from '../../../contexts/NpcContext';
import { useLocale, useT, type MessageKey } from '../../../i18n';
import type {
  AttitudeWord,
  LieutenantFate,
  Campaign,
  CampaignState,
  CastMember,
} from '../../../types/campaign';
import HintChip from '../../common/hintChip/HintChip';

type CastListProps = { campaign: Campaign; state: CampaignState };

const FATE_COLORS: Record<LieutenantFate, 'error' | 'success' | 'default'> = {
  unmet: 'default',
  met: 'error',
  beaten: 'success',
  spared: 'default',
  escaped: 'error',
};

const ATTITUDE_COLORS: Record<AttitudeWord, 'error' | 'success' | 'default'> = {
  hostile: 'error',
  wary: 'default',
  neutral: 'default',
  friendly: 'success',
  loyal: 'success',
};

const ROW = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: 1,
  py: 0.5,
} as const;

const capitalized = (text: string) =>
  text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** A traitor looks like an ally until revealed; spec 024: a hidden rival like a stranger, a grudge makes a rival. */
const shownRole = (state: CampaignState, member: CastMember) =>
  member.role === 'traitor' && !isRevealed(state, member.id)
    ? 'ally'
    : roleOf(state, member);

/**
 * The people the company met in this arc (spec 018 stage 5): how they feel about it, their role once met, and a way
 * to keep the newly met in My collection.
 */
const CastList: FC<CastListProps> = ({ campaign, state }) => {
  const t = useT();
  const { locale } = useLocale();
  const npcs = useContext(NpcContext);
  const [saved, setSaved] = useState<string[]>([]);
  const met = castOf(campaign, state.arc).filter(
    (c) => state.lastSeen[c.id] !== undefined,
  );
  // Spec 020 stage 4: the adversary's people the company has met or heard of.
  const people = lieutenantsOf(campaign, state.arc, state).filter(
    (l) => l.fate !== 'unmet',
  );

  const marks = state.marks;
  const personName = (who: string) => {
    const person = personOf(campaign, locale, who);
    const epithet = who.startsWith('creditor:')
      ? CAMPAIGN_TEXTS[locale].creditors[who.slice(9)]?.epithet
      : undefined;
    return { name: capitalized(person?.name ?? ''), epithet };
  };
  const dealings: {
    key: string;
    name: string;
    epithet?: string;
    word: MessageKey;
    bad: boolean;
  }[] = [
    ...(marks?.debts ?? []).map((d, i) => ({
      key: `debt-${i}`,
      ...personName(d.creditor),
      word: `campaign.mark.debt.${d.state}` as MessageKey,
      bad: d.state !== 'paid',
    })),
    ...(marks?.favours ?? []).map((f, i) => ({
      key: `favour-${i}`,
      ...personName(f.who),
      word: (f.used
        ? 'campaign.mark.favour.used'
        : `campaign.mark.favour.${f.way}`) as MessageKey,
      bad: f.way === 'owing' && !f.used,
    })),
  ];
  const rivals = marks?.rivals ?? [];

  return (
    <Box component="section" aria-label={t('campaign.cast.title')}>
      <Typography variant="subtitle2" component="h3" sx={{ mb: 1 }}>
        {t('campaign.cast.title')}
      </Typography>
      {!met.length && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          {t('campaign.cast.none')}
        </Typography>
      )}
      <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
        {met.map((member) => {
          const { npc } = member;
          const word = attitudeWord(state.attitudes[member.id] ?? 0);
          const role = shownRole(state, member);
          const rivalry =
            role === 'rival' ? rivalryOf(state, member.id) : undefined;
          const fate = castFateOf(state, member.id);
          const name = `${npc.firstName} ${npc.lastName}`;
          return (
            <Box
              component="li"
              key={member.id}
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 1,
                py: 0.5,
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {name}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                {label('occupation', npc.occupation, npc.gender, locale)}
              </Typography>
              {rivalry ? (
                // Spec 024: why they turned, in words.
                <HintChip
                  label={t('campaign.cast.role.rival')}
                  hint={t(`campaign.rivalry.${rivalry.why}`)}
                />
              ) : (
                <Chip
                  size="small"
                  variant="outlined"
                  color={role === 'traitor' ? 'error' : 'default'}
                  label={t(`campaign.cast.role.${role}`)}
                />
              )}
              <HintChip
                label={t(`campaign.attitude.${word}`)}
                hint={t(`campaign.attitude.hint.${word}`)}
                color={ATTITUDE_COLORS[word]}
              />
              {state.hostage === member.id && (
                // Spec 020 stage 4: held by the adversary.
                <HintChip
                  label={t('campaign.cast.held')}
                  hint={t('campaign.cast.hint.held')}
                  color="error"
                />
              )}
              {fate && (
                // Spec 024 (rules 28): how a showdown ended for them.
                <Chip
                  size="small"
                  variant="outlined"
                  color={fate === 'dead' ? 'error' : 'default'}
                  label={t(`campaign.cast.fate.${fate}`)}
                />
              )}
              {member.sourceId ? (
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {t('campaign.cast.fromCollection')}
                </Typography>
              ) : (
                npcs &&
                (saved.includes(member.id) ? (
                  <Typography
                    variant="caption"
                    sx={{ color: 'text.secondary' }}
                  >
                    {t('campaign.cast.saved')}
                  </Typography>
                ) : (
                  <Button
                    size="small"
                    startIcon={<SaveIcon />}
                    aria-label={`${t('campaign.cast.save')}: ${name}`}
                    onClick={() => {
                      npcs.saveSharedNpc(npc);
                      setSaved((list) => [...list, member.id]);
                    }}
                  >
                    {t('campaign.cast.save')}
                  </Button>
                ))
              )}
            </Box>
          );
        })}
      </Box>
      {(dealings.length > 0 || rivals.length > 0) && (
        // Spec 020 stage 5: the people the company owes or who owe it, and the rival companies met.
        <Box component="section" aria-label={t('campaign.cast.marks')}>
          <Typography
            variant="subtitle2"
            component="h3"
            sx={{ mt: 1.5, mb: 1 }}
          >
            {t('campaign.cast.marks')}
          </Typography>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
            {dealings.map((d) => (
              <Box component="li" key={d.key} sx={ROW}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {d.name}
                </Typography>
                {d.epithet && (
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {d.epithet}
                  </Typography>
                )}
                <Chip
                  size="small"
                  variant="outlined"
                  color={d.bad ? 'error' : 'default'}
                  label={t(d.word)}
                />
              </Box>
            ))}
            {rivals.map((r) => (
              <Box component="li" key={r.id} sx={ROW}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {capitalized(CAMPAIGN_TEXTS[locale].rivals[r.id]?.name ?? '')}
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {CAMPAIGN_TEXTS[locale].rivals[r.id]?.motto}
                </Typography>
                <Chip
                  size="small"
                  variant="outlined"
                  color={
                    r.fortune === 'ahead'
                      ? 'error'
                      : outOfRace(r.fortune)
                        ? 'success'
                        : 'default'
                  }
                  label={t(
                    // Rules ≥ 30: rivals freed from a lair owe the company; those left there stay in chains.
                    r.lost
                      ? 'campaign.mark.rival.chained'
                      : r.freed !== undefined && !r.repaid
                        ? 'campaign.mark.rival.grateful'
                        : `campaign.mark.rival.${r.fortune}`,
                  )}
                />
              </Box>
            ))}
          </Box>
        </Box>
      )}
      {people.length > 0 && (
        <Box component="section" aria-label={t('campaign.quest.people')}>
          <Typography
            variant="subtitle2"
            component="h3"
            sx={{ mt: 1.5, mb: 1 }}
          >
            {t('campaign.quest.people')}
          </Typography>
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
            {people.map((person) => (
              <Box
                component="li"
                key={person.id}
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 1,
                  py: 0.5,
                }}
              >
                {lieutenantArt(person.id) && (
                  // Decorative: the name says who it is.
                  <Box
                    component="img"
                    src={lieutenantArt(person.id)}
                    alt=""
                    data-lieutenant-art
                    sx={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      objectFit: 'cover',
                    }}
                  />
                )}
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {lieutenantName(person.id, locale, true)}
                </Typography>
                <Chip
                  size="small"
                  variant="outlined"
                  color={FATE_COLORS[person.fate]}
                  label={t(`campaign.fate.${person.fate as 'met'}`)}
                />
              </Box>
            ))}
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default CastList;
