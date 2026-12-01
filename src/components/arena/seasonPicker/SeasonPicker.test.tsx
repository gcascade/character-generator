import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import SeasonPicker from './SeasonPicker';

describe('SeasonPicker (maintainer feedback)', () => {
  it('picks a season, and goes back to an ordinary one', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<SeasonPicker onChange={onChange} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Season' }));
    await userEvent.click(screen.getByRole('option', { name: /^Full moon/ }));
    expect(onChange).toHaveBeenCalledWith('fullmoon');
    rerender(<SeasonPicker season="fullmoon" onChange={onChange} />);
    expect(screen.getByText(/something howls/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Season' }));
    await userEvent.click(
      screen.getByRole('option', { name: /^No special season/ }),
    );
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });
});
