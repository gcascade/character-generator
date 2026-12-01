import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import StatsPanel from './StatsPanel';

const stats = {
  matches: 4,
  plays: { 'class.Warrior': 4, 'class.Mage': 2, 'race.Orc': 3 },
  wins: { 'class.Warrior': 1, 'class.Mage': 2, 'race.Orc': 1 },
  kills: { fights: 6, magic: 2 },
};

describe('StatsPanel (maintainer feedback)', () => {
  it('shows win rates by class and race, and what puts contestants out', async () => {
    render(<StatsPanel stats={stats} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Your arena statistics' }),
    );
    expect(screen.getByText('4 matches played')).toBeInTheDocument();
    const classes = screen.getByRole('region', { name: 'Win rate by class' });
    expect(within(classes).getAllByText(/wins in/)[0]).toHaveTextContent(
      '2 wins in 2 (100%)',
    );
    const kills = screen.getByRole('region', {
      name: 'What puts contestants out',
    });
    expect(within(kills).getByText('75%')).toBeInTheDocument();
  });

  it('invites to play when there is nothing yet', async () => {
    render(
      <StatsPanel stats={{ matches: 0, plays: {}, wins: {}, kills: {} }} />,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Your arena statistics' }),
    );
    expect(
      screen.getByText('Finish a match to see statistics here.'),
    ).toBeInTheDocument();
  });
});
