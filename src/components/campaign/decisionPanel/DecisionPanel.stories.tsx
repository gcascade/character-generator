import {
  bossCampaign,
  recruitCampaign,
  shopCampaign,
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
