import { Meta, StoryObj } from '@storybook/react-vite';
import ChronicleLines from './ChronicleLines';

const meta = {
  title: 'Campaign/ChronicleLines',
  component: ChronicleLines,
  tags: ['autodocs'],
  args: {
    lines: [
      { kind: 'act', text: 'The lead' },
      { kind: 'narrator', text: 'The road begins, as roads do.' },
      { kind: 'scene', text: 'A bridge, half gone, over a loud river.' },
      { kind: 'choice', text: 'Cross it' },
      { kind: 'plain', text: 'The planks hold, one after the other.' },
    ],
  },
} satisfies Meta<typeof ChronicleLines>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
