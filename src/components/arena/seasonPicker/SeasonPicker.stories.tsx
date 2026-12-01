import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import SeasonPicker from './SeasonPicker';

const meta = {
  title: 'Arena/SeasonPicker',
  component: SeasonPicker,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { onChange: fn() },
} satisfies Meta<typeof SeasonPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ordinary: Story = {};
export const FullMoon: Story = { args: { season: 'fullmoon' } };
