import {
  clueCampaign,
  marksCampaign,
  omenCampaign,
  personalCampaign,
  relicCampaign,
} from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import QuestJournal from './QuestJournal';

const meta = {
  title: 'Campaign/QuestJournal',
  component: QuestJournal,
  args: { ...clueCampaign(1), open: true, onClose: fn() },
} satisfies Meta<typeof QuestJournal>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One clue found, the others in shadow. */
export const Quest: Story = {};
export const SideLeads: Story = { args: marksCampaign('all') };
export const OmenFulfilled: Story = { args: omenCampaign(true) };
/** Spec 023 stage 1: personal quests met, listed under the quest in progress (click one to open its page). */
export const PersonalQuests: Story = { args: personalCampaign() };
/** Spec 027 stage 3: a relic whose story is only half known (click it to open its page). */
export const Relic: Story = { args: relicCampaign('told') };
