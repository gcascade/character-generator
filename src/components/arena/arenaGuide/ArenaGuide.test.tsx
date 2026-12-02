import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import ArenaGuide from './ArenaGuide';

describe('ArenaGuide (maintainer feedback)', () => {
  it('explains each mechanic once unfolded', async () => {
    render(<ArenaGuide />);
    await userEvent.click(
      screen.getByRole('button', { name: 'How does the arena work?' }),
    );
    const topics = screen
      .getAllByRole('heading', { level: 3 })
      .filter((heading) => heading.id.startsWith('guide-'));
    expect(topics).toHaveLength(7);
    expect(
      screen.getByRole('region', { name: 'Skills and dice' }),
    ).toHaveTextContent(/d100/);
    expect(
      screen.getByRole('region', { name: 'The arena masters' }),
    ).toHaveTextContent(/monster/);
  });
});
