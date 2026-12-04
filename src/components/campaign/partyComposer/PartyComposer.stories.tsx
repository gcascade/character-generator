import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import DataDecorator from '../../../../test/decorators/DataDecorator';
import { PartyProvider } from '../../../contexts/PartyContext';
import React from 'react';
import PartyComposer from './PartyComposer';

const meta = {
  title: 'Campaign/PartyComposer',
  component: PartyComposer,
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <PartyProvider>
        <Story />
      </PartyProvider>
    ),
    DataDecorator,
  ],
  args: { onStart: fn() },
} satisfies Meta<typeof PartyComposer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
