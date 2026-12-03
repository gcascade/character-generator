import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import FormatPicker from './FormatPicker';

const meta = {
  title: 'Arena/FormatPicker',
  component: FormatPicker,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { onChange: fn() },
} satisfies Meta<typeof FormatPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SingleMatch: Story = {};
export const TournamentOfThree: Story = { args: { matches: 3 } };
export const LargestTournament: Story = { args: { matches: 9 } };
