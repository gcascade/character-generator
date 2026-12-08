import { endedArcCampaign, playedCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import SharedArc from './SharedArc';

const meta = {
  title: 'Campaign/SharedArc',
  component: SharedArc,
  tags: ['autodocs'],
  args: { campaign: endedArcCampaign().campaign, arc: 0, onStart: fn() },
} satisfies Meta<typeof SharedArc>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FinishedArc: Story = {};
export const Unfinished: Story = {
  args: { campaign: playedCampaign(4).campaign },
};
export const EpicVoice: Story = { args: { voice: 'epic' } };
