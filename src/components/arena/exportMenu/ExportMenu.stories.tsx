import { Meta, StoryObj } from '@storybook/react-vite';
import { arenaSetup } from '@Test/stubs/Arena.stubs';
import { simulate } from '../../../content/arena';
import ExportMenu from './ExportMenu';

const meta = {
  title: 'Arena/ExportMenu',
  component: ExportMenu,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: { setup: arenaSetup, match: simulate(arenaSetup) },
} satisfies Meta<typeof ExportMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const EpicVoice: Story = { args: { voice: 'epic' } };
