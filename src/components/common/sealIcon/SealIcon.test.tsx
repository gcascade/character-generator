import { render, screen } from '@testing-library/react';
import React from 'react';
import SealIcon from './SealIcon';

describe('SealIcon', () => {
  it('draws a seal, named when given a title', () => {
    render(<SealIcon titleAccess="Seal" />);
    expect(screen.getByRole('img', { name: 'Seal' })).toBeInTheDocument();
  });
});
