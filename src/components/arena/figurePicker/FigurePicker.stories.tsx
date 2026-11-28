import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import FigurePicker from './FigurePicker';

const meta = {
  title: 'Arena/FigurePicker',
  component: FigurePicker,
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
  args: {
    figures: [
      { firstName: 'Mara', gender: 'Female', occupation: 'Innkeeper' },
      { firstName: 'Oswin', gender: 'Male', occupation: 'Priest' },
    ],
    saved: [],
    onAdd: fn(),
    onRemove: fn(),
    onRandom: fn(),
  },
} satisfies Meta<typeof FigurePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TwoFigures: Story = {};
export const Empty: Story = { args: { figures: [] } };
