import { Meta, StoryObj } from '@storybook/react-vite';
import ArenaGuide from './ArenaGuide';

const meta = {
  title: 'Arena/ArenaGuide',
  component: ArenaGuide,
  tags: ['autodocs'],
} satisfies Meta<typeof ArenaGuide>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Folded: Story = {};
