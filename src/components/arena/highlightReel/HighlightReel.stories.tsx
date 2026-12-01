import { arenaSetup } from '@Test/stubs/Arena.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { matchSetup, simulate, summarize } from '../../../content/arena';
import HighlightReel from './HighlightReel';

const match = simulate(arenaSetup);

const meta = {
  title: 'Arena/HighlightReel',
  component: HighlightReel,
  tags: ['autodocs'],
  args: {
    setup: matchSetup(arenaSetup, match),
    moments: summarize(arenaSetup, match).moments,
  },
} satisfies Meta<typeof HighlightReel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Highlights: Story = {};
