import type { Meta, StoryObj } from '@storybook/react-vite';
import HintChip from './HintChip';

const meta: Meta<typeof HintChip> = {
  title: 'Common/HintChip',
  component: HintChip,
  args: { label: 'Cursed', hint: 'Rolls twice and keeps the worse result.' },
};

export default meta;

export const Default: StoryObj<typeof HintChip> = {};
export const Coloured: StoryObj<typeof HintChip> = { args: { color: 'error' } };
