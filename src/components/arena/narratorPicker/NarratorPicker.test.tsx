import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import NarratorPicker from './NarratorPicker';

describe('NarratorPicker (maintainer feedback)', () => {
  it('picks the narrator of the match', async () => {
    const onChange = vi.fn();
    render(<NarratorPicker voice="classic" onChange={onChange} />);
    const select = screen.getByRole('combobox', { name: 'Narrator' });
    expect(select).toHaveTextContent('Classic');
    await userEvent.click(select);
    await userEvent.click(screen.getByRole('option', { name: 'Sarcastic' }));
    expect(onChange).toHaveBeenCalledWith('sarcastic');
  });

  it('offers a narrator drawn for each match', () => {
    render(<NarratorPicker voice="random" onChange={vi.fn()} />);
    expect(
      screen.getByRole('combobox', { name: 'Narrator' }),
    ).toHaveTextContent('Random');
  });
});
