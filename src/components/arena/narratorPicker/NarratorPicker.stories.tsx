import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import NarratorPicker from './NarratorPicker';

const meta = {
  title: 'Arena/NarratorPicker',
  component: NarratorPicker,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { voice: 'classic', onChange: fn() },
} satisfies Meta<typeof NarratorPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Classic: Story = {};
export const Epic: Story = { args: { voice: 'epic' } };
