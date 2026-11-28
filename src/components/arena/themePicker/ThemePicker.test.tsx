import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import ThemePicker from './ThemePicker';

describe('ThemePicker (spec 016)', () => {
  it('picks a themed arena, and goes back to the classic one', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<ThemePicker onChange={onChange} />);
    expect(screen.getByRole('combobox', { name: 'Arena' })).toHaveTextContent(
      'Classic arena',
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Arena' }));
    await userEvent.click(
      screen.getByRole('option', { name: /^Frozen arena/ }),
    );
    expect(onChange).toHaveBeenCalledWith('frozen');
    rerender(<ThemePicker theme="frozen" onChange={onChange} />);
    expect(screen.getByText(/the cold is the first enemy/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Arena' }));
    await userEvent.click(
      screen.getByRole('option', { name: /^Classic arena/ }),
    );
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });
});
