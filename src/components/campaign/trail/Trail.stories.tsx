import { actCampaign } from '@Test/stubs/Campaign.stubs';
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
