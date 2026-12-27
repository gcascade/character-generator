/** Spec 026 stage 3: a finished campaign read as a book. Words only, worked out from the replayed state. */
import type { MessageKey } from '../i18n';
import type { Campaign, CampaignState } from '../types/campaign';
import { finaleAt } from './campaignFinale';
import { handFateOf, isFinalArc } from './campaignHand';
import { endTitleKey } from './campaignTextNarrator';

/**
 * How a finished campaign ended, for its cover and its card: the fight against the mastermind when it came to that
 * (`{villain}` is their name, known by then), the company lost, else what the last arc left when the road ended.
 */
export const endingWords = (
  campaign: Campaign,
  state: CampaignState,
): MessageKey => {
  // Spec 029: a finale has its own words, once it is over.
  const last = state.arcEnds.find((e) => e.arc === state.arc);
  if (last && finaleAt(campaign, state.arc)) {
    if (last.fate === 'bargained') return 'campaign.book.end.finale.bargained';
    if (last.ending === 'victory' || last.ending === 'bittersweet')
      return 'campaign.book.end.finale.won';
    return last.ending === 'escape'
      ? 'campaign.book.end.finale.escaped'
      : 'campaign.book.end.finale.lost';
  }
  if (isFinalArc(campaign, state.arc)) {
    const fate = handFateOf(campaign, state);
    // Ended on the way to that last fight: only told as an unfinished road.
    if (
      (fate === 'overthrown' || fate === 'escaped' || fate === 'triumphant') &&
      (state.endings[state.arc] || state.ending !== 'retired')
    )
      return `campaign.book.end.${fate}`;
  }
  if (state.ending === 'gameover') return 'campaign.book.end.fallen';
  switch (state.endings[state.arc]) {
    case 'victory':
      return 'campaign.book.end.victory';
    case 'bittersweet':
      return 'campaign.book.end.bitter';
    case 'defeat':
    case 'late':
    case 'forestalled':
      return 'campaign.book.end.defeat';
    case 'cold':
    case 'escape':
      return 'campaign.book.end.escapedLast';
    default:
      return 'campaign.book.end.unfinished';
  }
};

/** How one arc of the book ended: its own title, or the road left where it was. */
export const arcEndingKey = (state: CampaignState, arc: number): MessageKey => {
  const ending = state.endings[arc];
  if (ending) return endTitleKey(state, arc, ending);
  return state.ending === 'gameover'
    ? 'campaign.book.arc.fallen'
    : 'campaign.book.arc.unfinished';
};
