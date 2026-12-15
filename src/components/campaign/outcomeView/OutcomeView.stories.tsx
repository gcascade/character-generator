import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { Meta, StoryObj } from '@storybook/react-vite';
import { CAMPAIGN } from '../../../content/data';
import OutcomeView from './OutcomeView';

const { campaign } = playedCampaign(0);

const meta = {
  title: 'Campaign/OutcomeView',
  component: OutcomeView,
  tags: ['autodocs'],
  args: {
    campaign,
    text: 'Korvus reaches the far side as the planks give way behind; the others follow on the rope.',
    entry: {
      kind: 'situation',
      chosen: 0,
      actor: 'm1',
      roll: 7,
      chance: 55,
      outcome: 'critical-success',
      effects: [
        { kind: 'gold', value: 15 },
        { kind: 'item', item: 'item-rope', member: 'm1' },
      ],
      index: 2,
    },
  },
} satisfies Meta<typeof OutcomeView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const CriticalSuccess: Story = {};
export const CriticalFailure: Story = {
  args: {
    text: 'The planks give way. Korvus hangs by one hand above the gorge.',
    entry: {
      ...meta.args.entry,
      roll: 97,
      outcome: 'critical-failure',
      effects: [
        { kind: 'wound', wound: 'arm', member: 'm1' },
        { kind: 'dire', dire: 'deathsDoor', member: 'm1' },
      ],
    },
  },
};
export const Road: Story = {
  args: {
    text: 'The company sets off for the Sorrowfen.',
    entry: {
      kind: 'crossroads',
      chosen: 0,
      option: 'marsh',
      place: { kind: 'marsh', name: 0 },
      outcome: 'auto',
      effects: [
        { kind: 'days', value: 3 },
        { kind: 'hunger', value: 2 },
        { kind: 'fatigue', member: 'm1', value: 1 },
      ],
      index: 5,
    },
  },
};
export const Tensions: Story = {
  args: {
    text: 'Korvus talks the knights out of the toll with a story nobody believes.',
    entry: {
      ...meta.args.entry,
      roll: 30,
      outcome: 'success',
      effects: [
        { kind: 'offended', member: 'm2' },
        { kind: 'bond', member: 'm1', other: 'm2', value: -1 },
        { kind: 'progress', member: 'm1', skill: 'deception', value: 4 },
      ],
    },
  },
};
/** Spec 020 stage 2: a clue found, and what the company knew told after the roll. */
export const Knew: Story = {
  args: {
    text: 'The way in was where the smugglers said, and the tower falls from the inside.',
    entry: {
      ...meta.args.entry,
      roll: 22,
      outcome: 'success',
      knew: [
        `clue-${meta.args.campaign.arcs[0].villainId.replace('villain-', '')}-weakness`,
      ],
      effects: [
        {
          kind: 'clue',
          clue: `clue-${meta.args.campaign.arcs[0].villainId.replace('villain-', '')}-wayIn`,
        },
      ],
    },
  },
};
/** Spec 020 stage 3: the outcome's exit line, and what the sky did, told after the roll. */
export const ExitAndSky: Story = {
  args: {
    text: 'Eryndor peers into the fog and sees nothing but grey.',
    exit: 'The trail is lost; the company turns back before the light goes.',
    entry: {
      ...meta.args.entry,
      roll: 71,
      outcome: 'failure',
      effects: [],
      ...(() => {
        for (const situation of CAMPAIGN.situations) {
          for (const [node, { options }] of Object.entries(situation.nodes)) {
            const option = options.find((o) => o.skill === 'perception');
            if (option)
              return { situationId: situation.id, node, option: option.id };
          }
        }
        return {};
      })(),
      sky: { time: 'night', weather: 'fog' },
    },
  },
};

/** Spec 022 stage 2: a reply in a conversation, said by the company, then how it landed. */
export const Reply: Story = {
  args: {
    entry: {
      kind: 'situation',
      chosen: 1,
      actor: 'm1',
      option: 't-flatter',
      outcome: 'auto',
      effects: [],
      index: 6,
    },
    said: {
      speaker: 'actor',
      member: 'm1',
      name: 'Korvus',
      text: '“Few would have the courage to walk away like you did.”',
    },
    text: 'The old man snorts, but his shoulders loosen. He did not expect kindness.',
  },
};
