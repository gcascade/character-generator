import {
  clueCampaign,
  hungryCampaign,
  playedCampaign,
  marksCampaign,
  omenCampaign,
} from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import Journal from './Journal';

const meta = {
  title: 'Campaign/Journal',
  component: Journal,
  tags: ['autodocs'],
  args: playedCampaign(5),
} satisfies Meta<typeof Journal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: playedCampaign(0) };
export const Hungry: Story = { args: hungryCampaign() };
/** Spec 020 stage 2: the quest section, with one clue found. */
export const Quest: Story = { args: clueCampaign(1) };
export const SideLeads: Story = { args: marksCampaign('all') };
export const OmenFulfilled: Story = { args: omenCampaign(true) };
