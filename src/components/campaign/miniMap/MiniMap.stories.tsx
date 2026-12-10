import { travelledCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import MiniMap, { MapDialog } from './MiniMap';

const meta = {
  title: 'Campaign/MiniMap',
  component: MiniMap,
  args: { ...travelledCampaign(2), onExpand: fn() },
  decorators: [(Story) => <div style={{ maxWidth: 300 }}>{Story()}</div>],
} satisfies Meta<typeof MiniMap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Panel: Story = {};
export const Medallion: Story = { args: { medallion: true } };
/** The full map with its itinerary and legend. */
export const Full: Story = {
  render: (args) => (
    <MapDialog
      campaign={args.campaign}
      state={args.state}
      open
      onClose={() => {}}
    />
  ),
};
