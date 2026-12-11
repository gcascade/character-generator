import { Meta, StoryObj } from '@storybook/react-vite';
import DuelPanel from './DuelPanel';

const meta = {
  title: 'Campaign/DuelPanel',
  component: DuelPanel,
  tags: ['autodocs'],
  args: { words: { foe: 'holds', company: 'holds' } },
} satisfies Meta<typeof DuelPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Holds: Story = {};
export const Falters: Story = {
  args: { words: { foe: 'falters', company: 'strained' }, action: 'press' },
};
export const Fleeing: Story = {
  args: {
    words: { foe: 'wavers', company: 'holds' },
    action: 'flee',
    chase: true,
  },
};
export const Bargain: Story = {
  args: { words: { foe: 'falters', company: 'holds' }, action: 'bargain' },
};
export const Surrender: Story = {
  args: { words: { foe: 'falters', company: 'breaking' }, action: 'surrender' },
};
