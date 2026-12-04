import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import HintChip from './HintChip';

describe('HintChip', () => {
  it('shows its label and explains itself on focus', async () => {
    render(<HintChip label="Cursed" hint="Rolls twice, keeps the worse" />);
    expect(screen.getByText('Cursed')).toBeInTheDocument();
    await userEvent.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Rolls twice, keeps the worse',
    );
  });
});
