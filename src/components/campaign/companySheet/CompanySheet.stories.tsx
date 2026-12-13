import {
  hungryCampaign,
  marksCampaign,
  playedCampaign,
  splitCampaign,
  townCampaign,
  troubledCampaign,
  livingTownCampaign,
} from '@Test/stubs/Campaign.stubs';
import { Box } from '@mui/material';
import { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';
import CompanySheet from './CompanySheet';

const meta = {
  title: 'Campaign/CompanySheet',
  component: CompanySheet,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: 420 }}>
        <Story />
      </Box>
    ),
  ],
  args: playedCampaign(),
} satisfies Meta<typeof CompanySheet>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const InTrouble: Story = { args: troubledCampaign() };
export const Hungry: Story = { args: hungryCampaign() };
export const InTown: Story = { args: townCampaign() };
export const Bonds: Story = { args: splitCampaign() };
/** Spec 020 stage 6: inside the journal's Company tab. */
export const Plain: Story = { args: { ...playedCampaign(), plain: true } };
export const WithInjury: Story = { args: marksCampaign('injury') };
export const Remembered: Story = {
  args: livingTownCampaign(1, {
    'people:Dwarf': 2,
    'people:Human': -1,
    'faction:knife-ring': -2,
  }),
};
