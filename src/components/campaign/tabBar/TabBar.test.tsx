import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import TabBar from './TabBar';

describe('TabBar (spec 020 stage 6)', () => {
  it('highlights the active tab and switches', async () => {
    const onTab = vi.fn();
    render(<TabBar tab="tale" onTab={onTab} />);
    expect(screen.getByRole('button', { name: 'Tale' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Map' }));
    expect(onTab).toHaveBeenCalledWith('map');
  });

  it('marks a tab with news until it is opened', () => {
    const { rerender } = render(
      <TabBar tab="tale" onTab={vi.fn()} news={{ journal: true }} />,
    );
    expect(
      screen.getByRole('button', { name: 'Journal — Something new' }),
    ).toBeInTheDocument();
    rerender(<TabBar tab="journal" onTab={vi.fn()} news={{ journal: true }} />);
    expect(screen.getByRole('button', { name: 'Journal' })).toBeInTheDocument();
  });
});
