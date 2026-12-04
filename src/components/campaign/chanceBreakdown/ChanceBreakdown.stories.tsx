import { Meta, StoryObj } from '@storybook/react-vite';
import ChanceBreakdown from './ChanceBreakdown';

const meta = {
  title: 'Campaign/ChanceBreakdown',
  component: ChanceBreakdown,
  tags: ['autodocs'],
  args: {
    actorName: 'Mira',
    option: {
      index: 0,
      id: 'climb',
      skill: 'athletics',
      base: 60,
      chance: 45,
      modifiers: [
        { source: 'difficulty', value: -10 },
        { source: 'wound.leg', value: -10 },
        { source: 'item.item-rope', value: 5 },
      ],
      available: true,
    },
  },
} satisfies Meta<typeof ChanceBreakdown>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Cursed: Story = {
  args: {
    option: { ...meta.args.option, base: 5, chance: 10, worseOfTwo: true },
  },
};
export const HungryInWinter: Story = {
  args: {
    option: {
      ...meta.args.option,
      chance: 25,
      modifiers: [
        { source: 'difficulty', value: -10 },
        { source: 'fatigue', value: -10 },
        { source: 'hunger', value: -10 },
        { source: 'season', value: -10 },
      ],
    },
  },
};
