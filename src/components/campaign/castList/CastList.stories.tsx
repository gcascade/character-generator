import {
  castCampaign,
  marksCampaign,
  rivalsCampaign,
  castFatesCampaign,
} from '@Test/stubs/Campaign.stubs';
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
/** Spec 024: a stranger, a hidden rival and a merchant turned rival over an affront. */
export const StoryRivals: Story = { args: rivalsCampaign() };
export const ShowdownFates: Story = { args: castFatesCampaign() };
