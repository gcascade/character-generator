import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import GameBar from './GameBar';

const meta = {
  title: 'Campaign/GameBar',
  component: GameBar,
  tags: ['autodocs'],
  args: {
    ...playedCampaign(),
    onJournal: fn(),
    onMap: fn(),
    onCompany: fn(),
    onBack: fn(),
    onRename: fn(),
    onShare: fn(),
    onRetire: fn(),
  },
} satisfies Meta<typeof GameBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const JournalOpen: Story = { args: { active: 'journal' } };
/** US9: the gold glows once after a purchase. */
export const GoldChanged: Story = {
  args: {
    news: { gold: 'down', clues: [], hurt: [], members: false, leads: false },
  },
};
