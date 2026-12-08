import { splitCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import MemberSkills from './MemberSkills';

const { state } = splitCampaign();

const meta = {
  title: 'Campaign/MemberSkills',
  component: MemberSkills,
  tags: ['autodocs'],
  args: {
    name: 'Korvus',
    member: state.members[state.order[0]],
    open: true,
    onClose: () => {},
  },
} satisfies Meta<typeof MemberSkills>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
