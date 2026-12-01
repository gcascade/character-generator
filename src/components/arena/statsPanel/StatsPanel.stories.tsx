import { Meta, StoryObj } from '@storybook/react-vite';
import StatsPanel from './StatsPanel';

const meta = {
  title: 'Arena/StatsPanel',
  component: StatsPanel,
  tags: ['autodocs'],
  args: {
    stats: {
      matches: 12,
      plays: {
        'class.Warrior': 10,
        'class.Mage': 8,
        'race.Orc': 6,
        'race.Elf': 7,
      },
      wins: {
        'class.Warrior': 3,
        'class.Mage': 4,
        'race.Orc': 2,
        'race.Elf': 3,
      },
      kills: { fights: 40, magic: 12, hazards: 9, beasts: 4, hunger: 1 },
    },
  },
} satisfies Meta<typeof StatsPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Played: Story = {};
export const Empty: Story = {
  args: { stats: { matches: 0, plays: {}, wins: {}, kills: {} } },
};
