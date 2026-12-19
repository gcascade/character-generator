import { personalCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import ThreadChip from './ThreadChip';

const played = personalCampaign();
const member = Object.entries(played.state.threads ?? {}).find(
  ([, t]) => t.state !== 'dormant',
)?.[0];

const meta = {
  title: 'Campaign/ThreadChip',
  component: ThreadChip,
  tags: ['autodocs'],
  args: { ...played, member: member ?? 'm1' },
} satisfies Meta<typeof ThreadChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Open: Story = {};
