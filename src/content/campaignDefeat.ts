/**
 * Spec 022 stage 4 (rules ≥ 18): what a lost confrontation costs (research R5). Each free member draws on
 * `${seed}:defeat:<arc>:<id>`: death, with a chance rising with how hurt they already are, else capture, else a
 * lasting injury, else nothing; the company draws on `${seed}:defeat:<arc>:company` to lose an item or an ally. Every
 * part is a chance, none certain, and nobody is taken captive if that would leave the company with no one free.
 */
import { CAMPAIGN } from './data';
import { rising } from './campaignGrades';
import { injuriesOf } from './campaignMarks';
import { createRandom } from './random';
import type { Campaign, CampaignState, InjuryId } from '../types/campaign';

const D = () => CAMPAIGN.tuning.defeat!;

export const INJURIES: readonly InjuryId[] = [
  'limp',
  'scar',
  'blindEye',
  'stiffHand',
];

/** How hurt a member is: death's door, grave illness, wounds and lasting injuries add up. */
export const severityOf = (state: CampaignState, id: string) => {
  const s = D().severity;
  const m = state.members[id];
  let value = s.base;
  if (m.dire.some((d) => d.id === 'deathsDoor')) value += s.deathsDoor;
  if (m.dire.some((d) => d.id === 'gravelyIll')) value += s.gravelyIll;
  value += m.wounds.length * s.wound;
  value += injuriesOf(state, id).length * s.injury;
  return value;
};

/** The chance a member dies of a lost confrontation (never certain: under the curve's hidden ceiling). */
export const deathChance = (state: CampaignState, id: string) =>
  rising(severityOf(state, id), D().death);

export type DefeatPlan = {
  members: {
    member: string;
    kind: 'death' | 'capture' | 'injury';
    injury?: InjuryId;
  }[];
  /** The company loses an item (to whoever holds the field). */
  loss: boolean;
  /** An ally met in the arc turns away. */
  ally: boolean;
};

/** What a defeat will cost; pure and seeded, applied by the engine. */
export const defeatPlan = (
  campaign: Campaign,
  state: CampaignState,
): DefeatPlan => {
  const free = state.order.filter((id) => state.members[id].status === 'free');
  let standing = free.length;
  const members: DefeatPlan['members'] = [];
  for (const id of free) {
    const random = createRandom(`${campaign.seed}:defeat:${state.arc}:${id}`);
    const death = random.next();
    const capture = random.next();
    const injury = random.next();
    const kind = random.pick(INJURIES);
    if (death < deathChance(state, id)) {
      members.push({ member: id, kind: 'death' });
      standing -= 1;
    } else if (capture < D().capture && standing > 1) {
      members.push({ member: id, kind: 'capture' });
      standing -= 1;
    } else if (injury < D().injury) {
      members.push({ member: id, kind: 'injury', injury: kind });
    }
  }
  const company = createRandom(`${campaign.seed}:defeat:${state.arc}:company`);
  return {
    members,
    loss: company.next() < D().loss,
    ally: company.next() < D().ally,
  };
};

/** Captives, the longest held first. */
export const captivesOf = (state: CampaignState) =>
  state.order
    .filter((id) => state.members[id].status === 'captured')
    .sort(
      (a, b) =>
        (state.members[a].captiveSince ?? 0) -
          (state.members[b].captiveSince ?? 0) ||
        state.order.indexOf(a) - state.order.indexOf(b),
    );
