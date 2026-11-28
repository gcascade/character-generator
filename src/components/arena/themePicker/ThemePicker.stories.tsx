import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import ThemePicker from './ThemePicker';

const meta = {
  title: 'Arena/ThemePicker',
  component: ThemePicker,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { onChange: fn() },
} satisfies Meta<typeof ThemePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Classic: Story = {};
export const Frozen: Story = { args: { theme: 'frozen' } };
