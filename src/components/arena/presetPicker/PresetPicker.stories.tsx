import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import PresetPicker from './PresetPicker';

const meta = {
  title: 'Arena/PresetPicker',
  component: PresetPicker,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: {
    config: { voice: 'classic' },
    saved: [],
    onApply: fn(),
    onSave: fn(),
    onDelete: fn(),
  },
} satisfies Meta<typeof PresetPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ReadyMade: Story = {};
export const Custom: Story = {
  args: { config: { theme: 'ruins', season: 'harvest', voice: 'epic' } },
};
export const Saved: Story = {
  args: {
    config: { theme: 'ruins', voice: 'epic' },
    saved: [
      {
        id: 'p1',
        name: 'Epic ruins',
        config: { theme: 'ruins', voice: 'epic' },
      },
    ],
  },
};
