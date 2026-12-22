import RouterDecorator from '@Test/decorators/RouterDecorator';
import { legacyTrace } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import React from 'react';
import {
  CampaignContext,
  type CampaignContextType,
} from '../../../contexts/CampaignContext';
import TraceChip from './TraceChip';

const meta = {
  title: 'Campaign/TraceChip',
  component: TraceChip,
  tags: ['autodocs'],
  args: { trace: legacyTrace() },
  decorators: [RouterDecorator],
} satisfies Meta<typeof TraceChip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The finished campaign is still kept: the chip opens it. */
export const Kept: Story = {
  decorators: [
    (Story) => (
      <CampaignContext.Provider
        value={{ campaigns: [{ id: 'earlier' }] } as CampaignContextType}
      >
        <Story />
      </CampaignContext.Provider>
    ),
  ],
};

/** Deleted since, or read in a shared arc. */
export const Gone: Story = {};
