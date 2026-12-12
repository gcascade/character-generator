import { Meta, StoryObj } from '@storybook/react-vite';
import { Box } from '@mui/material';
import React from 'react';
import { livingTownCampaign } from '../../../../test/stubs/Campaign.stubs';
import { peopleKey } from '../../../content/campaignTowns';
import TownChips from './TownChips';

const meta = {
  title: 'Campaign/TownChips',
  component: TownChips,
  tags: ['autodocs'],
  args: livingTownCampaign(),
  decorators: [
    (Story) => (
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof TownChips>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Harrowgate: Story = {};
export const Esteemed: Story = {
  args: livingTownCampaign(5, { [peopleKey('Dwarf')]: 2 }),
};
export const Hated: Story = {
  args: livingTownCampaign(9, { [peopleKey('Dark elf')]: -2 }),
};
