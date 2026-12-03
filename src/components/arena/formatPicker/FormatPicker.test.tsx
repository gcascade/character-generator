import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { MAX_TOURNAMENT } from '../../../types/arena';
import FormatPicker from './FormatPicker';

describe('FormatPicker (spec 016)', () => {
  it('adds and removes matches, one match being a single match', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<FormatPicker onChange={onChange} />);
    expect(screen.getByRole('textbox', { name: 'Matches' })).toHaveValue(
      'Single match',
    );
    expect(
      screen.getByRole('button', { name: 'One match less' }),
    ).toBeDisabled();
    await userEvent.click(
      screen.getByRole('button', { name: 'One match more' }),
    );
    expect(onChange).toHaveBeenCalledWith(2);
    rerender(<FormatPicker matches={2} onChange={onChange} />);
    expect(screen.getByRole('textbox', { name: 'Matches' })).toHaveValue(
      'Tournament of 2',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'One match less' }),
    );
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });

  it('stops at the largest tournament', () => {
    render(<FormatPicker matches={MAX_TOURNAMENT} onChange={vi.fn()} />);
    expect(
      screen.getByRole('button', { name: 'One match more' }),
    ).toBeDisabled();
  });
});
