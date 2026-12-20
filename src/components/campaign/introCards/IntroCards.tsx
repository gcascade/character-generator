import { Box } from '@mui/material';
import React, { FC, useMemo } from 'react';
import { castMember } from '../../../content/campaign';
import {
  introOf,
  meetingsOf,
  type Meeting,
} from '../../../content/campaignIntros';
import { useLocale } from '../../../i18n';
import type { Campaign, CampaignState } from '../../../types/campaign';
import IntroCard from '../introCard/IntroCard';

type IntroCardsProps = {
  campaign: Campaign;
  state: CampaignState;
  /** Only the meetings told from this history index on (the page: since the last choice). */
  from?: number;
  /** Only these meetings (the journal places each card at its first meeting). */
  only?: (meeting: Meeting) => boolean;
  dense?: boolean;
};

/** Spec 024 stage 2: the cards of the people met, in the order of the tale. */
const IntroCards: FC<IntroCardsProps> = ({
  campaign,
  state,
  from = 0,
  only,
  dense,
}) => {
  const { locale } = useLocale();
  const cards = useMemo(
    () =>
      meetingsOf(campaign, state)
        .filter((m) => m.at >= from && (!only || only(m)))
        .map((m) => ({
          intro: introOf(campaign, state, m, locale),
          npc: m.kind === 'cast' ? castMember(campaign, m.id)?.npc : undefined,
        }))
        .filter((c) => c.intro),
    [campaign, state, from, only, locale],
  );
  if (!cards.length) return null;
  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {cards.map(({ intro, npc }) => (
        <IntroCard key={intro!.key} intro={intro!} npc={npc} dense={dense} />
      ))}
    </Box>
  );
};

export default IntroCards;
