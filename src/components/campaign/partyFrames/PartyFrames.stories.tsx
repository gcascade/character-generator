import { marksCampaign, troubledCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import PartyFrames from './PartyFrames';

const meta = {
  title: 'Campaign/PartyFrames',
  component: PartyFrames,
  tags: ['autodocs'],
  args: { ...troubledCampaign(), onOpen: fn() },
  decorators: [(Story) => <div style={{ maxWidth: 300 }}>{Story()}</div>],
} satisfies Meta<typeof PartyFrames>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Troubled: Story = {};
export const Injured: Story = { args: marksCampaign('injury') };
/** US9: a member just hurt shakes once. */
export const Shaking: Story = {
  args: (() => {
    const played = troubledCampaign();
    return { ...played, shaking: [played.state.order[0]] };
  })(),
};
