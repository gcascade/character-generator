import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card, CardContent } from '@mui/material';
import React from 'react';
import CardGrid from './CardGrid';

const meta: Meta<typeof CardGrid> = {
  title: 'Common/CardGrid',
  component: CardGrid,
};

export default meta;
type Story = StoryObj<typeof CardGrid>;

export const Default: Story = {
  args: {
    label: 'Cards',
    children: Array.from({ length: 5 }, (_, i) => (
      <Card key={i}>
        <CardContent>Card {i + 1}</CardContent>
      </Card>
    )),
  },
};
