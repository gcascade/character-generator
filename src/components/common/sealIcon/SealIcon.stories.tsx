import type { Meta, StoryObj } from '@storybook/react-vite';
import SealIcon from './SealIcon';

const meta: Meta<typeof SealIcon> = {
  title: 'Common/SealIcon',
  component: SealIcon,
  args: { fontSize: 'large', color: 'primary' },
};
export default meta;
type Story = StoryObj<typeof SealIcon>;

export const Default: Story = {};
