import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import TabBar from './TabBar';

const meta = {
  title: 'Campaign/TabBar',
  component: TabBar,
  args: { tab: 'tale', onTab: fn() },
  parameters: { viewport: { defaultViewport: 'mobile1' } },
} satisfies Meta<typeof TabBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Tale: Story = {};
/** US9: something new in the company. */
export const News: Story = { args: { news: { company: true } } };
