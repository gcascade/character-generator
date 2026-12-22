import { finishedCampaign, playedCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import CampaignList from './CampaignList';

const { campaign } = playedCampaign();

const meta = {
  title: 'Campaign/CampaignList',
  component: CampaignList,
  tags: ['autodocs'],
  args: {
    campaigns: [campaign, { ...finishedCampaign(8).campaign, id: 'retired' }],
    onResume: fn(),
    onDelete: fn(),
  },
} satisfies Meta<typeof CampaignList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { campaigns: [] } };
