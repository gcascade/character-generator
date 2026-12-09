import { korvusBlackiron } from '@Test/stubs/Character.stubs';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import TaleView from './TaleView';

const lines = [
  { text: 'The road climbs.', narrator: true },
  { text: 'A bridge sways over the gorge.' },
];

describe('TaleView (spec 018)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('types each line in turn, then says it is done', () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    render(<TaleView lines={lines} onDone={onDone} step={4} />);
    expect(
      screen.queryByText('A bridge sways over the gorge.'),
    ).not.toBeInTheDocument();
    for (let i = 0; i < 100; i++) act(() => vi.advanceTimersByTime(20));
    expect(screen.getByText('The road climbs.')).toBeInTheDocument();
    expect(
      screen.getByText('A bridge sways over the gorge.'),
    ).toBeInTheDocument();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('shows everything at once on request, and to screen readers', async () => {
    const onDone = vi.fn();
    render(
      <TaleView lines={lines} onDone={onDone} characters={[korvusBlackiron]} />,
    );
    expect(screen.getByRole('region', { name: 'The tale' })).toHaveTextContent(
      'The road climbs. A bridge sways over the gorge.',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Show the whole text' }),
    );
    expect(
      screen.getByText('A bridge sways over the gorge.'),
    ).toBeInTheDocument();
    expect(onDone).toHaveBeenCalled();
    expect(screen.getByRole('img', { name: /Korvus/ })).toBeInTheDocument();
  });

  it('shows the text at once with reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduce'),
    }));
    const onDone = vi.fn();
    render(<TaleView lines={lines} onDone={onDone} />);
    expect(
      screen.getByText('A bridge sways over the gorge.'),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Show the whole text' }),
    ).not.toBeInTheDocument();
    expect(onDone).toHaveBeenCalled();
  });

  it('sets a leaving line apart with a dashed rule (spec 020 stage 3)', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    render(
      <TaleView
        lines={[
          { text: 'The company leaves the mill behind.', leaving: true },
          { text: 'A bridge sways over the gorge.' },
        ]}
      />,
    );
    const leaving = screen
      .getAllByText('The company leaves the mill behind.')
      .at(-1)!;
    expect(getComputedStyle(leaving).borderTopStyle).toBe('dashed');
    expect(
      getComputedStyle(
        screen.getAllByText('A bridge sways over the gorge.').at(-1)!,
      ).borderTopStyle,
    ).not.toBe('dashed');
  });
});
