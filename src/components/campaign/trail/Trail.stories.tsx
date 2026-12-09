import { actCampaign, clueCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { questOf } from '../../../content/campaignQuest';
import Trail from './Trail';

const questAt = (act: 'lead' | 'hunt' | 'confrontation') => {
  const { campaign, state } = actCampaign(act);
  return questOf(campaign, state, 'en');
};

const meta = {
  title: 'Campaign/Trail',
  component: Trail,
  tags: ['autodocs'],
  args: { quest: questAt('lead') },
} satisfies Meta<typeof Trail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Lead: Story = {};
export const Hunt: Story = { args: { quest: questAt('hunt') } };
export const Confrontation: Story = {
  args: { quest: questAt('confrontation') },
};
/** Stage 2: seals for clues found. */
export const Clues: Story = {
  args: {
    quest: (() => {
      const { campaign, state } = clueCampaign(2);
      return questOf(campaign, state, 'en');
    })(),
  },
};
/** Stage 2: nothing found yet. */
export const NoClues: Story = {
  args: {
    quest: (() => {
      const { campaign, state } = clueCampaign('none');
      return questOf(campaign, state, 'en');
    })(),
  },
};
