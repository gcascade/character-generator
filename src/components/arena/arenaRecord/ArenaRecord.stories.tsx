import { Meta, StoryObj } from '@storybook/react-vite';
import ArenaRecord from './ArenaRecord';

const meta = {
  title: 'Arena/ArenaRecord',
  component: ArenaRecord,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { record: { matches: 5, wins: 2, defeats: 7 } },
} satisfies Meta<typeof ArenaRecord>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Veteran: Story = {};
export const FirstWin: Story = {
  args: { record: { matches: 1, wins: 1, defeats: 3 } },
};
