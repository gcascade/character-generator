import { arenaSetup } from '@Test/stubs/Arena.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import TournamentStandings from './TournamentStandings';

const meta = {
  title: 'Arena/TournamentStandings',
  component: TournamentStandings,
  tags: ['autodocs'],
  args: {
    setup: arenaSetup,
    standings: [
      { id: 'korvus', points: 12, wins: 2, defeats: 3 },
      { id: 'aela', points: 4, wins: 0, defeats: 3 },
      { id: 'brom', points: 2, wins: 0, defeats: 1 },
    ],
    played: 2,
    total: 3,
  },
} satisfies Meta<typeof TournamentStandings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const MidTournament: Story = {};
export const Final: Story = { args: { played: 3 } };
