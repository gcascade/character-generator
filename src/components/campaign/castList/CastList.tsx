import { BookmarkAdd as SaveIcon } from '@mui/icons-material';
import { Box, Button, Chip, Typography } from '@mui/material';
import React, { FC, useContext, useState } from 'react';
import { attitudeWord, castOf, isRevealed } from '../../../content/campaign';
import { label } from '../../../content/labels';
import { NpcContext } from '../../../contexts/NpcContext';
import { useLocale, useT } from '../../../i18n';
import type {
  AttitudeWord,
  Campaign,
  CampaignState,
  CastMember,
} from '../../../types/campaign';
import HintChip from '../../common/hintChip/HintChip';

type CastListProps = { campaign: Campaign; state: CampaignState };

const ATTITUDE_COLORS: Record<AttitudeWord, 'error' | 'success' | 'default'> = {
  hostile: 'error',
  wary: 'default',
  neutral: 'default',
  friendly: 'success',
  loyal: 'success',
};

/** A traitor looks like an ally until revealed. */
const shownRole = (state: CampaignState, member: CastMember) =>
  member.role === 'traitor' && !isRevealed(state, member.id)
    ? 'ally'
    : member.role;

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
              <Chip
                size="small"
                variant="outlined"
                color={role === 'traitor' ? 'error' : 'default'}
                label={t(`campaign.cast.role.${role}`)}
              />
              <HintChip
                label={t(`campaign.attitude.${word}`)}
                hint={t(`campaign.attitude.hint.${word}`)}
                color={ATTITUDE_COLORS[word]}
              />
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
    </Box>
  );
};

export default CastList;
