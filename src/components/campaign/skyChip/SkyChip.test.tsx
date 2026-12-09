import { render, screen } from '@testing-library/react';
import React from 'react';
import SkyChip from './SkyChip';

describe('SkyChip (spec 020 stage 3)', () => {
  it('names the time of day and the weather, with no number', () => {
    render(<SkyChip sky={{ time: 'night', weather: 'fog' }} />);
    const chip = screen.getByText(/Night/);
    expect(chip).toHaveTextContent('Night, fog');
    expect(chip.closest('[aria-description]')).toHaveAttribute(
      'aria-description',
      expect.stringMatching(/hide.*see far/),
    );
    expect(document.body.textContent).not.toMatch(/\d/);
  });

  it('only names the time under a clear sky', () => {
    render(<SkyChip sky={{ time: 'dawn', weather: 'clear' }} />);
    expect(screen.getByText('Dawn')).toBeInTheDocument();
  });
});
