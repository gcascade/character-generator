import {
  afflictedCampaign,
  lostCampaign,
  marksCampaign,
  troubledCampaign,
} from '@Test/stubs/Campaign.stubs';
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
/** Spec 021 stage 3: an item lost after a failure, still to win back. */
export const Lost: Story = {
  args: (() => {
    const l = lostCampaign();
    const loss = l.state.lost.findLast((x) => !x.recovered)!;
    return { ...l, member: loss.member };
  })(),
};
/** Spec 021 stage 4: a fear taken deep, a vow, nightmares overcome. */
export const Afflicted: Story = {
  args: afflictedCampaign(),
};
