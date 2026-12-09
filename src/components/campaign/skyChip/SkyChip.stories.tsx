import { Meta, StoryObj } from '@storybook/react-vite';
import SkyChip from './SkyChip';

const meta = {
  title: 'Campaign/SkyChip',
  component: SkyChip,
  tags: ['autodocs'],
  args: { sky: { time: 'day', weather: 'clear' } },
} satisfies Meta<typeof SkyChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ClearDay: Story = {};
export const FoggyNight: Story = {
  args: { sky: { time: 'night', weather: 'fog' } },
};
export const Storm: Story = {
  args: { sky: { time: 'dusk', weather: 'storm' } },
};
export const Snow: Story = { args: { sky: { time: 'dawn', weather: 'snow' } } };
