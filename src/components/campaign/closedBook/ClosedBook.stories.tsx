import { finishedCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import ClosedBook from './ClosedBook';

const meta = {
  title: 'Campaign/ClosedBook',
  component: ClosedBook,
  tags: ['autodocs'],
  args: {
    ...finishedCampaign(90),
    onBack: fn(),
    onRename: fn(),
    onShare: fn(),
  },
} satisfies Meta<typeof ClosedBook>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SeveralArcs: Story = {};
export const OneArc: Story = { args: finishedCampaign(8) };
export const Phone: Story = {
  globals: { viewport: { value: 'mobile1' } },
};
export const Dark: Story = { globals: { mode: 'dark' } };
