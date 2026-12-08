import { Meta, StoryObj } from '@storybook/react-vite';
import ExportMenu from './ExportMenu';

const meta = {
  title: 'Common/ExportMenu',
  component: ExportMenu,
  tags: ['autodocs'],
  args: {
    labels: {
      button: 'Export the chronicle',
      page: 'Illustrated chronicle (to print or save as PDF)',
      text: 'Text (Markdown)',
    },
    file: 'chronicle',
    text: () => '# A chronicle',
    page: () => '<!doctype html><title>A chronicle</title>',
  },
} satisfies Meta<typeof ExportMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
