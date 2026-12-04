import { eiraKragnir } from '@Test/stubs/Character.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import RecruitCard from './RecruitCard';

const meta = {
  title: 'Campaign/RecruitCard',
  component: RecruitCard,
  tags: ['autodocs'],
  args: { character: eiraKragnir, onChoose: fn() },
} satisfies Meta<typeof RecruitCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Stranger: Story = {};
export const FromMyCollection: Story = { args: { collection: true } };
