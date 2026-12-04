import { korvusBlackiron, eryndorThorne } from '@Test/stubs/Character.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { PARTIES_KEY } from '../../../content/storedParty';
import { DataProvider } from '../../../contexts/DataContext';
import { PartyProvider } from '../../../contexts/PartyContext';
import PartyComposer from './PartyComposer';

const renderComposer = (onStart = vi.fn()) =>
  render(
    <DataProvider>
      <PartyProvider>
        <PartyComposer onStart={onStart} />
      </PartyProvider>
    </DataProvider>,
  );

describe('PartyComposer (spec 018)', () => {
  beforeEach(() =>
    localStorage.setItem(
      'characters',
      JSON.stringify([
        { ...korvusBlackiron, id: 'korvus' },
        { ...eryndorThorne, id: 'eryndor' },
      ]),
    ),
  );
  afterEach(() => localStorage.clear());

  it('picks saved characters and draws others, then sets out', async () => {
    const onStart = vi.fn();
    renderComposer(onStart);
    const start = screen.getByRole('button', { name: 'Start the campaign' });
    expect(start).toBeDisabled();
    await userEvent.click(
      screen.getByRole('combobox', { name: 'From My collection (1)' }),
    );
    await userEvent.click(
      screen.getByRole('option', { name: 'Korvus Blackiron' }),
    );
    const place1 = screen.getByRole('listitem', { name: 'Place 1' });
    expect(within(place1).getByText('Korvus Blackiron')).toBeInTheDocument();
    // A character already placed is not offered again.
    await userEvent.click(
      screen.getByRole('combobox', { name: 'From My collection (2)' }),
    );
    expect(
      screen.queryByRole('option', { name: 'Korvus Blackiron' }),
    ).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Draw (3)' }));
    expect(
      screen.getByRole('heading', { name: 'Balance' }),
    ).toBeInTheDocument();
    await userEvent.click(start);
    expect(onStart).toHaveBeenCalledWith(
      [expect.objectContaining({ firstName: 'Korvus' }), expect.anything()],
      undefined,
    );
  });

  it('fills at random, removes and replaces members', async () => {
    renderComposer();
    await userEvent.click(
      screen.getByRole('button', { name: 'Fill at random' }),
    );
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(6);
    expect(
      screen.getByRole('button', { name: 'Fill at random' }),
    ).toBeDisabled();
    const place2 = screen.getByRole('listitem', { name: 'Place 2' });
    const before = place2.textContent;
    await userEvent.click(
      within(place2).getByRole('button', { name: /^Replace / }),
    );
    expect(place2.textContent).not.toBe(before);
    await userEvent.click(
      within(place2).getByRole('button', { name: /^Remove / }),
    );
    expect(
      within(place2).getByRole('button', { name: 'Draw (2)' }),
    ).toBeInTheDocument();
    const names = screen
      .getAllByRole('button', { name: /^Remove / })
      .map((b) => b.getAttribute('aria-label'));
    expect(new Set(names).size).toBe(names.length);
  });

  it('saves the company as a party and loads it back', async () => {
    renderComposer();
    expect(
      screen.getByRole('button', { name: 'Save as a party' }),
    ).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Draw (1)' }));
    expect(
      screen.getByText('A party needs at least two members.'),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Draw (2)' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Save as a party' }),
    );
    expect(
      screen.getByText('Party saved in My collection.'),
    ).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem(PARTIES_KEY) ?? '{}');
    expect(saved.parties).toHaveLength(1);
    const names = saved.parties[0].members.map(
      (m: { character: { firstName: string } }) => m.character.firstName,
    );

    for (const button of screen.getAllByRole('button', { name: /^Remove / })) {
      await userEvent.click(button);
    }
    await userEvent.click(
      screen.getByRole('combobox', { name: 'Load a party' }),
    );
    await userEvent.click(
      screen.getByRole('option', { name: names.join(', ') }),
    );
    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(2);
  });
});
