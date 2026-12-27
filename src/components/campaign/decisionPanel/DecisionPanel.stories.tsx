import {
  bossCampaign,
  clueCampaign,
  nightCampaign,
  noReturnCampaign,
  recruitCampaign,
  shopCampaign,
  studyCampaign,
  tollCampaign,
  townCampaign,
  vigilCampaign,
} from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { renderDecision } from '../../../content/campaignText';
import DecisionPanel from './DecisionPanel';

const meta = {
  title: 'Campaign/DecisionPanel',
  component: DecisionPanel,
  tags: ['autodocs'],
  args: {
    onChoose: fn(),
    decision: {
      kind: 'situation',
      text: '',
      options: [
        {
          index: 0,
          id: 'cross',
          label: 'Cross one by one',
          approach: 'finesse',
          skill: 'athletics',
          actorName: 'Mira',
          base: 50,
          chance: 50,
          modifiers: [{ source: 'difficulty', value: -10 }],
          available: true,
        },
        {
          index: 1,
          id: 'rope',
          label: 'Rig a rope first',
          approach: 'wits',
          skill: 'lore',
          actorName: 'Korvus',
          base: 40,
          chance: 55,
          modifiers: [{ source: 'item.item-rope', value: 15 }],
          available: true,
        },
        {
          index: 2,
          id: 'pay',
          label: 'Pay the ferryman',
          approach: 'give',
          modifiers: [],
          available: false,
          reason: 'gold',
        },
      ],
    },
  },
} satisfies Meta<typeof DecisionPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Waiting: Story = { args: { disabled: true } };
export const Crossroads: Story = {
  args: {
    decision: {
      kind: 'crossroads',
      text: '',
      options: [
        {
          index: 0,
          id: 'marsh',
          label: 'The Sorrowfen',
          destination: { place: { kind: 'marsh', name: 0 }, known: true },
          cost: { days: 2 },
          danger: 'high',
          modifiers: [],
          available: true,
        },
        {
          index: 1,
          id: 'river',
          label: 'The Silverrun',
          destination: { place: { kind: 'river', name: 0 }, known: false },
          cost: { days: 3 },
          danger: 'medium',
          modifiers: [],
          available: true,
        },
        {
          index: 2,
          id: 'camp',
          label: 'camp',
          cost: { days: 1 },
          modifiers: [],
          available: true,
        },
      ],
    },
  },
};

const decisionOf = ({ campaign, state }: ReturnType<typeof townCampaign>) =>
  renderDecision(state, campaign, 'en')!;

export const Town: Story = { args: { decision: decisionOf(townCampaign()) } };
export const Village: Story = {
  args: { decision: decisionOf(townCampaign(3)) },
};
/** Maintainer feedback: a "!" on a building where something waits. */
export const VillageWithStory: Story = {
  args: { decision: decisionOf(townCampaign(3)), waiting: new Set(['shrine']) },
};
export const Merchant: Story = {
  args: { decision: decisionOf(shopCampaign('merchant')) },
};
export const Blacksmith: Story = {
  args: { decision: decisionOf(shopCampaign('blacksmith')) },
};
export const Temple: Story = {
  args: { decision: decisionOf(shopCampaign('temple')) },
};

const decisionFor = ({ campaign, state }: ReturnType<typeof bossCampaign>) =>
  renderDecision(state, campaign, 'en')!;

export const Boss: Story = { args: { decision: decisionFor(bossCampaign()) } };
export const Recruit: Story = {
  args: { decision: decisionFor(recruitCampaign()) },
};
export const Watch: Story = {
  args: { decision: decisionOf(vigilCampaign('watch')) },
};
export const Camp: Story = {
  args: { decision: decisionOf(vigilCampaign('camp')) },
};
/** Spec 020 stage 2: strike now, or prepare a little more. */
export const NoReturn: Story = {
  args: { decision: decisionOf(noReturnCampaign()) },
};
/** Spec 020 stage 2: the company has prepared as long as it can. */
export const NoReturnSpent: Story = {
  args: { decision: decisionOf(noReturnCampaign(2)) },
};
/** Spec 020 stage 2: a confrontation with every clue known (opened options look like any other). */
export const ConfrontationKnown: Story = {
  args: { decision: decisionOf(clueCampaign('all')) },
};
/** Spec 020 stage 2: the same confrontation, with nothing known. */
export const ConfrontationBlind: Story = {
  args: { decision: decisionOf(clueCampaign('none')) },
};
/** Spec 020 stage 2: the camp with a clue to study. */
export const CampStudy: Story = {
  args: { decision: decisionOf(studyCampaign()) },
};
/** Spec 021 stage 3: pay to soften a failure, or yield to it (no roll). */
export const Toll: Story = { args: { decision: decisionOf(tollCampaign()) } };
/** Spec 021 stage 3: the watch night asks the watcher something (no roll). */
export const Night: Story = { args: { decision: decisionOf(nightCampaign()) } };
/** Spec 029: an arc's end once the company knows that there is somebody: three ways on. */
export const LastRoad: Story = {
  args: {
    decision: {
      kind: 'arcEnd',
      text: '',
      options: ['next', 'retire', 'last'].map((id, index) => ({
        index,
        id,
        label: id,
        modifiers: [],
        available: true,
      })),
    },
  },
};
/** Spec 029: every other story has been told. */
export const OnlyLastRoad: Story = {
  args: {
    decision: {
      kind: 'arcEnd',
      text: '',
      options: ['retire', 'last'].map((id, index) => ({
        index: index + 1,
        id,
        label: id,
        modifiers: [],
        available: true,
      })),
    },
  },
};
