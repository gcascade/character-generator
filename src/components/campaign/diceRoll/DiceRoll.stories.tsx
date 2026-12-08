import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import DiceRoll from './DiceRoll';

const meta = {
  title: 'Campaign/DiceRoll',
  component: DiceRoll,
  tags: ['autodocs'],
  args: {
    name: 'Ilari',
    roll: 31,
    chance: 36,
    outcome: 'success',
    onDone: fn(),
  },
} satisfies Meta<typeof DiceRoll>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NarrowSuccess: Story = {};
export const CriticalSuccess: Story = {
  args: { roll: 4, outcome: 'critical-success' },
};
export const CriticalFailure: Story = {
  args: { roll: 100, outcome: 'critical-failure' },
};
export const Cursed: Story = {
  args: { roll: 64, rolls: [12, 64], outcome: 'failure' },
};
export const Slow: Story = { args: { pace: 1.3 } };
