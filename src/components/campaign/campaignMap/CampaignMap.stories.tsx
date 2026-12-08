import { playedCampaign, travelledCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { itineraryOf, mapOf } from '../../../content/campaignMap';
import CampaignMap from './CampaignMap';

const argsOf = ({ campaign, state }: ReturnType<typeof playedCampaign>) => ({
  map: mapOf(campaign, state),
  itinerary: itineraryOf(state),
});

const meta = {
  title: 'Campaign/CampaignMap',
  component: CampaignMap,
  tags: ['autodocs'],
  args: argsOf(travelledCampaign(2)),
} satisfies Meta<typeof CampaignMap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TwoArcs: Story = {};
export const FirstSteps: Story = { args: argsOf(playedCampaign(0)) };
export const LongCampaign: Story = {
  args: argsOf(travelledCampaign(6, 'long road')),
};
