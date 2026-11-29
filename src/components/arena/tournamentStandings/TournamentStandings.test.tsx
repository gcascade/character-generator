import { arenaSetup } from '@Test/stubs/Arena.stubs';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import TournamentStandings from './TournamentStandings';

const standings = [
  { id: 'korvus', points: 12, wins: 2, defeats: 3 },
  { id: 'aela', points: 4, wins: 0, defeats: 3 },
];

describe('TournamentStandings (spec 016)', () => {
  it('ranks the contestants by points', () => {
    render(
      <TournamentStandings
        setup={arenaSetup}
        standings={standings}
        played={2}
        total={3}
      />,
    );
    const section = screen.getByRole('region', {
      name: 'Tournament standings',
    });
    expect(within(section).getByText('After match 2 of 3')).toBeInTheDocument();
    const rows = within(section).getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Korvus Blackiron');
    expect(rows[1]).toHaveTextContent('12');
    expect(
      within(section).queryByText(/tournament goes to/),
    ).not.toBeInTheDocument();
  });

  it('names the winner of the tournament after the last match', () => {
    render(
      <TournamentStandings
        setup={arenaSetup}
        standings={standings}
        played={3}
        total={3}
      />,
    );
    expect(
      screen.getByText('The tournament goes to Korvus Blackiron'),
    ).toBeInTheDocument();
  });
});
