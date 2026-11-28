import { render, screen } from '@testing-library/react';
import React from 'react';
import ArenaRecord from './ArenaRecord';

describe('ArenaRecord', () => {
  it('shows matches, wins and foes defeated', () => {
    render(<ArenaRecord record={{ matches: 5, wins: 2, defeats: 7 }} />);
    expect(
      screen.getByRole('region', { name: 'Arena record' }),
    ).toHaveTextContent('Matches: 5, wins: 2, foes defeated: 7');
  });

  it('shows nothing before a first match', () => {
    render(<ArenaRecord />);
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
