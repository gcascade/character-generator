import { Meta, StoryObj } from '@storybook/react-vite';
import {
  eiraKragnir,
  korvusBlackiron,
} from '../../../../test/stubs/Character.stubs';
import { brennaThistledown } from '../../../../test/stubs/Npc.stubs';
import DialogueView from './DialogueView';

const meta = {
  title: 'Campaign/DialogueView',
  component: DialogueView,
  tags: ['autodocs'],
  args: {
    lines: [
      {
        speaker: 'npc',
        name: brennaThistledown.firstName,
        text: '“Eat first. Then listen: riders in grey have been asking about you, and they pay in silver.”',
        npc: brennaThistledown,
      },
      {
        speaker: 'actor',
        name: eiraKragnir.firstName,
        text: '“Asking where we sleep?”',
        member: 'm1',
        character: eiraKragnir,
      },
      {
        speaker: 'npc',
        name: brennaThistledown.firstName,
        text: '“Asking everything. I said nothing. Not yet.”',
        npc: brennaThistledown,
      },
    ],
  },
} satisfies Meta<typeof DialogueView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Dialogue: Story = {};
export const WithoutPortrait: Story = {
  args: {
    lines: [
      {
        speaker: 'lieutenant',
        name: 'Pell Ashgrove',
        text: '“Sit. I came unarmed, and I am tired.”',
      },
      {
        speaker: 'lieutenant',
        name: 'Pell Ashgrove',
        text: '“I did not choose this master. Maybe we can help each other.”',
      },
    ],
  },
};

/** Spec 023 stage 2: by the fire, the member spoken to sits across, on the left. */
export const ByTheFire: Story = {
  args: {
    lines: [
      {
        speaker: 'other',
        name: korvusBlackiron.firstName,
        text: '“You know what this is about. Back there, you did not even ask.”',
        member: 'm2',
        character: korvusBlackiron,
        side: 'left',
      },
      {
        speaker: 'other',
        name: korvusBlackiron.firstName,
        text: '“I went along with it. I still doubt it was right.”',
        member: 'm2',
        character: korvusBlackiron,
        side: 'left',
      },
    ],
  },
};
