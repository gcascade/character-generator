import { AutoStories as QuestIcon } from '@mui/icons-material';
import React, { FC } from 'react';
import { personalQuestsOf } from '../../../content/campaignQuest';
import { useLocale, useT } from '../../../i18n';
import type { Campaign, CampaignState } from '../../../types/campaign';
import HintChip from '../../common/hintChip/HintChip';

/**
 * Spec 023 stage 1: a member's personal quest once it has surfaced, in words (its title, its sentence, how it ended);
 * never how far it has gone. Nothing while it sleeps.
 */
const ThreadChip: FC<{
  campaign: Campaign;
  state: CampaignState;
  member: string;
}> = ({ campaign, state, member }) => {
  const t = useT();
  const { locale } = useLocale();
  const quest = personalQuestsOf(campaign, state, locale).find(
    (q) => q.member === member,
  );
  if (!quest) return null;
  const label = t('campaign.thread.chip', { title: quest.title });
  return (
    <HintChip
      icon={<QuestIcon fontSize="small" />}
      variant="outlined"
      label={
        quest.ending
          ? `${label} · ${t(`campaign.thread.end.${quest.ending}`)}`
          : label
      }
      hint={[
        quest.sentence,
        ...(quest.ending ? [t(`campaign.thread.hint.${quest.ending}`)] : []),
      ].join(' ')}
    />
  );
};

export default ThreadChip;
