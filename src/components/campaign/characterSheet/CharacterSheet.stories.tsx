import { marksCampaign, troubledCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import CharacterSheet from './CharacterSheet';

const played = marksCampaign('injury');

const meta = {
  title: 'Campaign/CharacterSheet',
  component: CharacterSheet,
  args: {
    ...played,
    member: played.state.order[0],
    onClose: fn(),
    onSwitch: fn(),
  },
} satisfies Meta<typeof CharacterSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Injured: Story = {};
export const Troubled: Story = {
  args: (() => {
    const t = troubledCampaign();
    return { ...t, member: t.state.order[1] };
  })(),
};
