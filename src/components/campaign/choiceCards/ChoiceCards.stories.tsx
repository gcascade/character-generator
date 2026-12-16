import {
  blockedCampaign,
  playedCampaign,
  talkCampaign,
} from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { characterOf } from '../../../content/campaign';
import { renderDecision } from '../../../content/campaignText';
import ChoiceCards from './ChoiceCards';

const { campaign, state } = playedCampaign(0);

const meta = {
  title: 'Campaign/ChoiceCards',
  component: ChoiceCards,
  tags: ['autodocs'],
  args: {
    kind: 'situation',
    options: renderDecision(state, campaign, 'en')!.options,
    onChoose: fn(),
    characterOf: (m: string) => characterOf(campaign, m),
  },
} satisfies Meta<typeof ChoiceCards>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Scene: Story = {};
export const Roads: Story = {
  args: {
    kind: 'crossroads',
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
        id: 'road',
        label: 'The Drovers’ Way',
        destination: { place: { kind: 'road', name: 1 }, known: false },
        cost: { days: 3 },
        danger: 'low',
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
};

/** Spec 021 stage 4: the one best suited to the fire is afraid of it; the card names someone else and says why. */
export const Blocked: Story = {
  args: (() => {
    const b = blockedCampaign();
    return {
      options: renderDecision(b.state, b.campaign, 'en')!.options,
      characterOf: (m: string) => characterOf(b.campaign, m),
    };
  })(),
};

/** Spec 022 stage 2: a conversation's replies, each with its kind; one is weighed by a skill. */
export const Conversation: Story = {
  args: (() => {
    const c = talkCampaign('talk-hermit', 'open', 0);
    return {
      options: renderDecision(c.state, c.campaign, 'en')!.options,
      characterOf: (m: string) => characterOf(c.campaign, m),
    };
  })(),
};
