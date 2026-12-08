import { act, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import DiceRoll, { DICE_TIMING } from './DiceRoll';

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('DiceRoll (maintainer feedback)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('stops the tens die first, then the units die, then tells the result', () => {
    const onDone = vi.fn();
    render(
      <DiceRoll
        name="Ilari"
        roll={31}
        chance={36}
        outcome="success"
        onDone={onDone}
      />,
    );
    expect(screen.getByText('Ilari rolls the dice…')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Tens die' })).toBeInTheDocument();
    advance(DICE_TIMING.tens + 50);
    expect(
      screen.getByRole('img', { name: 'Tens die: 30' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Units die' })).toBeInTheDocument();
    expect(
      screen.getByText('Tens: 30… 36 or less to succeed'),
    ).toBeInTheDocument();
    advance(DICE_TIMING.units - DICE_TIMING.tens);
    expect(
      screen.getByRole('img', { name: 'Units die: 1' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Ilari: 31, Success')).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    advance(DICE_TIMING.hold + 50);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('reads 100 as "00" and "0"', () => {
    render(
      <DiceRoll
        name="Ilari"
        roll={100}
        chance={36}
        outcome="critical-failure"
        onDone={() => {}}
      />,
    );
    advance(DICE_TIMING.units + 50);
    expect(
      screen.getByRole('img', { name: 'Tens die: 00' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Units die: 0' }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Ilari: 100, Critical failure'),
    ).toBeInTheDocument();
  });

  it('can be skipped with the button or a key', () => {
    const onDone = vi.fn();
    const { unmount } = render(
      <DiceRoll
        name="Ilari"
        roll={5}
        chance={36}
        outcome="critical-success"
        onDone={onDone}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(
      screen.getByLabelText('Ilari: 5, Critical success'),
    ).toBeInTheDocument();
    advance(5000);
    expect(onDone).toHaveBeenCalledTimes(1);
    unmount();
    const other = vi.fn();
    render(
      <DiceRoll
        name="Ilari"
        roll={50}
        chance={36}
        outcome="failure"
        onDone={other}
      />,
    );
    fireEvent.keyDown(screen.getByRole('status'), { key: 'Enter' });
    expect(other).toHaveBeenCalledTimes(1);
  });

  it('rolls two pairs for a cursed member, the worse one kept', () => {
    render(
      <DiceRoll
        name="Ilari"
        roll={64}
        rolls={[12, 64]}
        chance={36}
        outcome="failure"
        onDone={() => {}}
      />,
    );
    expect(screen.getAllByRole('img')).toHaveLength(4);
    expect(
      screen.getByText('Cursed: the worse roll counts'),
    ).toBeInTheDocument();
    advance(DICE_TIMING.units + 50);
    expect(screen.getByLabelText('Ilari: 64, Failure')).toBeInTheDocument();
  });

  it('lasts longer when the tale is told slowly', () => {
    const onDone = vi.fn();
    render(
      <DiceRoll
        name="Ilari"
        roll={31}
        chance={36}
        outcome="success"
        pace={1.3}
        onDone={onDone}
      />,
    );
    advance(DICE_TIMING.units + DICE_TIMING.hold + 50);
    expect(onDone).not.toHaveBeenCalled();
    advance(1000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
