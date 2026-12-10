import { castCampaign, marksCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import CastList from './CastList';

const meta = {
  title: 'Campaign/CastList',
  component: CastList,
  tags: ['autodocs'],
  args: castCampaign(),
} satisfies Meta<typeof CastList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PeopleMet: Story = {};
export const NobodyYet: Story = {
  args: { state: { ...castCampaign().state, lastSeen: {} } },
};
export const WithRivals: Story = { args: marksCampaign('all') };
