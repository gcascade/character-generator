import { finishedCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import EpilogueView from './EpilogueView';

const meta = {
  title: 'Campaign/EpilogueView',
  component: EpilogueView,
  tags: ['autodocs'],
  args: finishedCampaign(90),
} satisfies Meta<typeof EpilogueView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Page: Story = {};
/** As the journal shows it. */
export const Dense: Story = { args: { dense: true } };
