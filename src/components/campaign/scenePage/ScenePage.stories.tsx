import {
  playedCampaign,
  shopCampaign,
  skyCampaign,
} from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import ScenePage from './ScenePage';

const meta = {
  title: 'Campaign/ScenePage',
  component: ScenePage,
  args: {
    ...playedCampaign(2),
    children: (
      <p>
        The mill groans under the west wind. The miller, floured to the elbows,
        watches the company come without letting go of his fork.
      </p>
    ),
  },
} satisfies Meta<typeof ScenePage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Scene: Story = {};
export const Fog: Story = { args: skyCampaign('fog') };
export const InTown: Story = { args: shopCampaign('merchant') };
