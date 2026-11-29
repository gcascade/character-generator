import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import FormatPicker from './FormatPicker';

describe('FormatPicker (spec 016)', () => {
  it('switches between a single match and tournaments', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<FormatPicker onChange={onChange} />);
    expect(
      screen.getByRole('button', { name: 'Single match' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(
      screen.getByRole('button', { name: 'Tournament of 5' }),
    );
    expect(onChange).toHaveBeenCalledWith(5);
    rerender(<FormatPicker matches={5} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Single match' }));
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });
});
