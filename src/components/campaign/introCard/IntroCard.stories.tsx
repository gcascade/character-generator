import { introStubs } from '@Test/stubs/Campaign.stubs';
import { Box } from '@mui/material';
import { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';
import IntroCard from './IntroCard';

const intros = introStubs();

const meta = {
  title: 'Campaign/IntroCard',
  component: IntroCard,
  tags: ['autodocs'],
  args: { intro: intros.villain },
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 560 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof IntroCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Adversary: Story = {};
export const Lieutenant: Story = { args: { intro: intros.lieutenant } };
export const SideCharacter: Story = {
  args: { intro: intros.cast, npc: intros.npc },
};
export const Mastermind: Story = { args: { intro: intros.hand } };
export const Dense: Story = {
  args: { intro: intros.cast, npc: intros.npc, dense: true },
};
