import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import CharacterDepth from './CharacterDepth';

const meta = {
  title: 'Character/CharacterDepth',
  component: CharacterDepth,
  tags: ['autodocs'],
  args: {
    depth: {
      trait: 'Korvus meets every danger with a dry joke.',
      weakness:
        'Korvus cannot resist a good meal, even with enemies at the door.',
      secret:
        'Korvus owes a great deal of money to dangerous people, and the deadline is near.',
    },
    secretKey: 'secret-debt',
  },
} satisfies Meta<typeof CharacterDepth>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ReadOnly: Story = {};
export const WithRerolls: Story = { args: { onReroll: fn() } };
