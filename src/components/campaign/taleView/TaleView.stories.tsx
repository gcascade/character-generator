import { eryndorThorne } from '@Test/stubs/Character.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import TaleView from './TaleView';

const meta = {
  title: 'Campaign/TaleView',
  component: TaleView,
  tags: ['autodocs'],
  args: {
    lines: [
      {
        text: 'And so the company sets out, with the road ahead and no idea what waits on it.',
        narrator: true,
      },
      {
        text: 'A rope bridge sways over the gorge. Half its planks are gone, and the wind sings through the rest. On the far side, a lantern burns in a ruined toll house.',
      },
    ],
    characters: [eryndorThorne],
  },
} satisfies Meta<typeof TaleView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Typing: Story = {};
export const Fast: Story = { args: { step: 8 } };
