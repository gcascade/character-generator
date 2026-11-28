import { arenaSetup } from '@Test/stubs/Arena.stubs';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { simulate } from '../../../content/arena';
import { LocaleProvider } from '../../../i18n';
import { eventParts } from '../../../content/arenaText';
import RoundView from './RoundView';

const match = simulate(arenaSetup);
const [first] = match.rounds;
/** The plain text of an event of the first round. */
const lineOf = (index: number) =>
  eventParts(first.events[index], arenaSetup, 'en')
    .map((part) => (typeof part === 'string' ? part : part.name))
    .join('');

describe('RoundView', () => {
  it('shows the round title, who is standing and one line per event', () => {
    render(<RoundView round={first} setup={arenaSetup} standing={4} />);
    const section = screen.getByRole('region', { name: 'Day 1' });
    expect(within(section).getByText('4 still standing')).toBeInTheDocument();
    expect(within(section).getAllByRole('listitem')).toHaveLength(
      first.events.length,
    );
  });

  it('tells the same round in French', () => {
    render(
      <LocaleProvider initial="fr">
        <RoundView round={first} setup={arenaSetup} standing={4} />
      </LocaleProvider>,
    );
    expect(screen.getByRole('region', { name: 'Jour 1' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(first.events.length);
  });

  it('titles the finale', () => {
    render(<RoundView round={first} setup={arenaSetup} standing={1} finale />);
    expect(
      screen.getByRole('heading', { name: 'The finale' }),
    ).toBeInTheDocument();
  });

  it('opens the card of a contestant when hovering a highlighted name', async () => {
    render(<RoundView round={first} setup={arenaSetup} standing={4} />);
    const [event] = first.events;
    const name = arenaSetup.contestants.find((c) => c.id === event.actors[0])!
      .character.firstName;
    const [highlighted] = screen.getAllByText(name, { selector: 'span' });
    await userEvent.hover(highlighted);
    const tooltip = await screen.findByRole('tooltip');
    expect(
      within(tooltip).getByRole('group', { name: `Skills of ${name}` }),
    ).toBeInTheDocument();
  });

  it('shows the narrator apart, and who is out', () => {
    const round = {
      number: 9,
      phase: 'day' as const,
      after: first.after,
      events: [
        {
          eventId: 'announce-finale',
          outcome: 'only',
          actors: ['aela', 'korvus'],
          defeated: [],
        },
        {
          eventId: 'event-finale-duel',
          outcome: 'defeat',
          actors: ['aela', 'korvus'],
          defeated: ['korvus'],
        },
      ],
    };
    render(<RoundView round={round} setup={arenaSetup} standing={1} finale />);
    expect(screen.getByText(/the finale begins/)).toBeInTheDocument();
    expect(screen.getByText('Korvus is out')).toBeInTheDocument();
  });

  it('types the last line during autoplay, then tells the parent (maintainer feedback)', async () => {
    vi.useFakeTimers();
    const onTyped = vi.fn();
    render(
      <RoundView
        round={first}
        setup={arenaSetup}
        standing={4}
        visible={1}
        typing
        onTyped={onTyped}
      />,
    );
    const line = screen.getByRole('listitem');
    const full = lineOf(0);
    expect(line.textContent!.length).toBeLessThan(full.length);
    // One tick at a time: each tick renders, then schedules the next one.
    for (let tick = 0; tick < full.length; tick++) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(20);
      });
    }
    expect(line).toHaveTextContent(full);
    expect(onTyped).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('shows a typing line at once when clicked', async () => {
    render(
      <RoundView
        round={first}
        setup={arenaSetup}
        standing={4}
        visible={1}
        typing
      />,
    );
    const full = lineOf(0);
    fireEvent.click(screen.getByRole('paragraph', { name: full }));
    expect(screen.getByRole('listitem')).toHaveTextContent(full);
  });
});
