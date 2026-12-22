import { Meta, StoryObj } from '@storybook/react-vite';
import CampaignRecord from './CampaignRecord';

const meta = {
  title: 'Campaign/CampaignRecord',
  component: CampaignRecord,
  tags: ['autodocs'],
  args: {
    record: {
      arcs: 6,
      won: 3,
      titles: [
        'quest:goal-thorn-wall',
        'bane:villain-lantern-widow',
        'veteran',
        'lastStanding',
      ],
      scars: ['arm'],
    },
  },
} satisfies Meta<typeof CampaignRecord>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Veteran: Story = {};
export const Fallen: Story = {
  args: {
    record: {
      arcs: 1,
      won: 0,
      titles: [],
      scars: ['leg', 'head'],
      fell: {
        name: 'The Ashen Road',
        goalId: 'goal-x',
        place: { kind: 'marsh', name: 0 },
      },
    },
  },
};
