import {
  Groups as PeopleIcon,
  AccountBalance as RulerIcon,
} from '@mui/icons-material';
import React, { FC } from 'react';
import {
  hasLivingTowns,
  moodOf,
  peopleOf,
  regardValue,
  regardWord,
  rulerHere,
  rulerName,
  townData,
  peopleKey,
} from '../../../content/campaignTowns';
import { CAMPAIGN_TEXTS } from '../../../content/data';
import { useLocale, useT } from '../../../i18n';
import type { Campaign, CampaignState } from '../../../types/campaign';
import HintChip from '../../common/hintChip/HintChip';

type TownChipsProps = { campaign: Campaign; state: CampaignState };

/**
 * Spec 021 stage 5: a living town in words, in the scene's header: its people, who rules it (and how, in the hint),
 * the streets' mood and how its people see the company. Nothing in arcs before rules 11, nothing outside towns.
 */
const TownChips: FC<TownChipsProps> = ({ campaign, state }) => {
  const t = useT();
  const { locale } = useLocale();
  const place = state.town?.place;
  if (!place || !hasLivingTowns(campaign, state.arc)) return null;
  const texts = CAMPAIGN_TEXTS[locale].living;
  const data = townData(place);
  const ruler = rulerHere(campaign, state);
  const mood = moodOf(campaign, state, place);
  const people = peopleOf(place);
  const regard = people
    ? regardWord(regardValue(state, peopleKey(people)))
    : 'neutral';
  return (
    <>
      <HintChip
        icon={<PeopleIcon fontSize="small" />}
        label={texts.peoples[data.people ?? 'mixed']}
        hint={texts.peopleHint}
        variant="outlined"
      />
      <HintChip
        icon={<RulerIcon fontSize="small" />}
        label={ruler ? rulerName(ruler, locale) : texts.noRuler}
        hint={
          ruler
            ? `${texts.tempers[ruler.temper]}. ${texts.rules[ruler.rule]}.`
            : texts.noRulerHint
        }
        variant="outlined"
        color={
          ruler?.rule === 'persecuting' || ruler?.temper === 'hostile'
            ? 'error'
            : 'default'
        }
      />
      <HintChip
        label={texts.moods[mood]}
        hint={texts.moodHints[mood]}
        color={
          mood === 'warm' ? 'success' : mood === 'busy' ? 'default' : 'error'
        }
        variant="outlined"
      />
      {people && regard !== 'neutral' && (
        <HintChip
          label={t('campaign.regard.label', {
            who: texts.peoples[people],
            word: texts.regard[regard],
          })}
          hint={t('campaign.town.regardHint')}
          color={
            regard === 'liked' || regard === 'honoured' ? 'success' : 'error'
          }
        />
      )}
    </>
  );
};

export default TownChips;
