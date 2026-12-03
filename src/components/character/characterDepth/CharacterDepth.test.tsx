import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import CharacterDepth from './CharacterDepth';

const depth = {
  trait: 'Ana hums while walking.',
  weakness: 'Ana fears the dark.',
  secret: 'Ana owes money to the guild.',
};

describe('CharacterDepth (spec 017)', () => {
  it('shows the trait and weakness, and hides the secret until revealed', async () => {
    const { rerender } = render(
      <CharacterDepth depth={depth} secretKey="s1" />,
    );
    expect(
      screen.getByRole('heading', { name: 'Personality' }),
    ).toBeInTheDocument();
    expect(screen.getByText(depth.trait)).toBeInTheDocument();
    expect(screen.getByText(depth.weakness)).toBeInTheDocument();
    expect(screen.queryByText(depth.secret)).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Reveal the secret' }),
    );
    expect(screen.getByText(depth.secret)).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Hide the secret' }),
    );
    expect(screen.queryByText(depth.secret)).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Reveal the secret' }),
    );
    // A new secret starts hidden.
    rerender(
      <CharacterDepth
        depth={{ ...depth, secret: 'Another secret.' }}
        secretKey="s2"
      />,
    );
    expect(screen.queryByText('Another secret.')).not.toBeInTheDocument();
  });

  it('rerolls each part on its own', async () => {
    const onReroll = vi.fn();
    render(<CharacterDepth depth={depth} secretKey="s1" onReroll={onReroll} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Reroll the weakness' }),
    );
    expect(onReroll).toHaveBeenCalledWith('weakness');
    await userEvent.click(
      screen.getByRole('button', { name: 'Reroll the secret' }),
    );
    expect(onReroll).toHaveBeenLastCalledWith('secret');
  });
});
