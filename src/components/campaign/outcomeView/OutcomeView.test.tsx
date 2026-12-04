import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import React from 'react';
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
});
