import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { CAMPAIGN } from '../../../content/data';
import type { Entry } from '../../../types/campaign';
import OutcomeView from './OutcomeView';

const { campaign } = playedCampaign(0);

const entry: Entry = {
  kind: 'situation',
  chosen: 0,
  actor: 'm1',
  roll: 96,
  chance: 40,
  outcome: 'critical-failure',
  effects: [
    { kind: 'gold', value: -10 },
    { kind: 'wound', wound: 'leg', member: 'm1' },
    { kind: 'dire', dire: 'deathsDoor', member: 'm2' },
    { kind: 'dire', dire: 'outlawed' },
    { kind: 'saved', member: 'm3', item: 'item-healing-potion' },
  ],
  index: 4,
};

describe('OutcomeView (spec 018)', () => {
  it('tells a road taken without a roll, with the days, food and fatigue (stage 2)', () => {
    render(
      <OutcomeView
        entry={{
          kind: 'crossroads',
          chosen: 0,
          option: 'marsh',
          place: { kind: 'marsh', name: 0 },
          outcome: 'auto',
          effects: [
            { kind: 'days', value: 3 },
            { kind: 'hunger', value: 2 },
            { kind: 'fatigue', member: 'm1', value: 1 },
            { kind: 'supplies', value: 6 },
            { kind: 'ate' },
          ],
          index: 5,
        }}
        text="The company sets off for the Sorrowfen."
        campaign={campaign}
      />,
    );
    expect(screen.getByRole('region', { name: 'On the road' })).toBeVisible();
    expect(screen.queryByText(/without a roll/)).not.toBeVisible();
    for (const chip of [
      'Days +3',
      'Hunger: 2',
      'Korvus: fatigue +1',
      '+6 rations',
      'The company eats',
    ]) {
      expect(screen.getByText(chip)).toBeInTheDocument();
    }
  });

  it('tells the roll, the outcome and its consequences, politely announced', () => {
    render(
      <OutcomeView entry={entry} text="The rope snaps." campaign={campaign} />,
    );
    const region = screen.getByRole('region', { name: 'Critical failure' });
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('Korvus rolls 96 against 40')).toBeInTheDocument();
    expect(screen.getByText('The rope snaps.')).toBeInTheDocument();
    for (const chip of [
      '-10 gold',
      'Korvus: Wounded leg',
      "Eryndor: At death's door",
      'Company: Outlawed',
      'Eira is saved by a healing potion',
    ]) {
      expect(screen.getByText(chip)).toBeInTheDocument();
    }
  });

  it('shows both dice of a cursed roll, and actions without a roll', () => {
    const { rerender } = render(
      <OutcomeView
        entry={{
          ...entry,
          outcome: 'success',
          rolls: [12, 30],
          roll: 30,
          effects: [],
        }}
        text="Done."
        campaign={campaign}
      />,
    );
    expect(
      screen.getByText('Korvus rolls 12 and 30, keeps 30, against 40'),
    ).toBeInTheDocument();
    rerender(
      <OutcomeView
        entry={{
          ...entry,
          outcome: 'auto',
          roll: undefined,
          chance: undefined,
          effects: [],
        }}
        text="Done."
        campaign={campaign}
      />,
    );
    expect(screen.getByText('Korvus acts without a roll')).toBeInTheDocument();
  });

  it('tells protests, departures, newcomers and growth (stage 4)', () => {
    render(
      <OutcomeView
        entry={{
          ...entry,
          outcome: 'success',
          roll: 20,
          effects: [
            { kind: 'offended', member: 'm2' },
            { kind: 'bond', member: 'm1', other: 'm2', value: -1 },
            { kind: 'left', member: 'm3' },
            { kind: 'progress', member: 'm1', skill: 'stealth', value: 3 },
            { kind: 'outOfFight', member: 'm1' },
            { kind: 'resisted', member: 'm2', ailment: 'poisoned' },
          ],
        }}
        text="Done."
        campaign={campaign}
      />,
    );
    for (const label of [
      'Eryndor protests',
      'Korvus and Eryndor drift apart',
      'Eira leaves the company',
      'Korvus has learned for good: Stealth improves.',
      'Korvus is out of the fight',
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByText(/Eryndor resists/)).toBeInTheDocument();
  });

  it('tells what the company knew after the roll (spec 020 stage 2)', () => {
    const villain = campaign.arcs[0].villainId.replace('villain-', '');
    render(
      <OutcomeView
        entry={{
          ...entry,
          roll: 12,
          outcome: 'success',
          effects: [],
          knew: [`clue-${villain}-weakness`],
        }}
        text="The plan works."
        campaign={campaign}
      />,
    );
    expect(
      // Maintainer feedback: the line says how the clue helped, by its kind.
      screen.getByText(/^The company knew where the enemy was weak: .+\./),
    ).toBeVisible();
  });

  it('tells the exit line and what the sky did, after the roll (spec 020 stage 3)', () => {
    const at = (skill: string) => {
      for (const situation of CAMPAIGN.situations) {
        for (const [node, { options }] of Object.entries(situation.nodes)) {
          const option = options.find((o) => o.skill === skill);
          if (option)
            return { situationId: situation.id, node, option: option.id };
        }
      }
      throw new Error(skill);
    };
    const { unmount } = render(
      <OutcomeView
        entry={{
          ...entry,
          ...at('perception'),
          roll: 70,
          outcome: 'failure',
          effects: [],
          sky: { time: 'night', weather: 'fog' },
        }}
        text="Nothing is seen."
        exit="The company gives up the search."
        campaign={campaign}
      />,
    );
    expect(screen.getByText('The company gives up the search.')).toBeVisible();
    expect(screen.getByText('The fog counted against them.')).toBeVisible();
    expect(screen.getByText('The dark counted against them.')).toBeVisible();
    unmount();
    render(
      <OutcomeView
        entry={{
          ...entry,
          ...at('stealth'),
          roll: 20,
          outcome: 'success',
          effects: [],
          sky: { time: 'night', weather: 'clear' },
        }}
        text="Unseen."
        campaign={campaign}
      />,
    );
    expect(screen.getByText('The dark hid them.')).toBeVisible();
    expect(screen.queryByText(/counted against/)).toBeNull();
  });

  it('shows a reply as the company’s bubble, with no roll and no seal (spec 022 stage 2)', () => {
    render(
      <OutcomeView
        entry={{
          kind: 'situation',
          chosen: 0,
          option: 't-flatter',
          outcome: 'auto',
          effects: [],
          index: 6,
        }}
        text="The old man snorts, but his shoulders loosen."
        campaign={campaign}
        said={{ speaker: 'actor', name: 'Korvus', text: '“You are brave.”' }}
      />,
    );
    expect(screen.getByText('“You are brave.”')).toBeVisible();
    expect(screen.getByText('Korvus')).toBeVisible();
    expect(
      screen.getByText('The old man snorts, but his shoulders loosen.'),
    ).toBeVisible();
    expect(
      screen.getByRole('img', { name: 'Done', hidden: true }),
    ).not.toBeVisible();
  });
});
