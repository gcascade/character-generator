import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import IntroCards from './IntroCards';

const played = playedCampaign(12);

const meta = {
  title: 'Campaign/IntroCards',
  component: IntroCards,
  tags: ['autodocs'],
  args: { campaign: played.campaign, state: played.state },
} satisfies Meta<typeof IntroCards>;

export default meta;
type Story = StoryObj<typeof meta>;

export const EveryoneMet: Story = {};
export const Dense: Story = { args: { dense: true } };
