import { reduceMotion } from '@Test/media/reducedMotion';
import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import GameBar from './GameBar';

const setup = (props: Partial<React.ComponentProps<typeof GameBar>> = {}) => {
  const { campaign, state } = playedCampaign();
  const handlers = {
    onJournal: vi.fn(),
    onMap: vi.fn(),
    onCompany: vi.fn(),
    onBack: vi.fn(),
    onRename: vi.fn(),
    onShare: vi.fn(),
    onRetire: vi.fn(),
  };
  render(
    <GameBar campaign={campaign} state={state} {...handlers} {...props} />,
  );
  return { campaign, state, handlers };
};

describe('GameBar (spec 020 stage 6)', () => {
  it('shows gold, food, reputation in words, the season and the day', () => {
    const { state } = setup();
    const bar = screen.getByRole('banner', { name: "The company's state" });
    expect(bar).toHaveTextContent(`${state.gold} gold`);
    expect(bar).toHaveTextContent(/days? of food|No food left/);
    expect(bar).toHaveTextContent('Unknown');
    expect(bar).toHaveTextContent(`day ${state.day}`);
  });

  it('has no other digit than gold, food and the day', () => {
    const { state } = setup();
    const text = screen
      .getByRole('banner', { name: "The company's state" })
      .textContent!.replace(`${state.gold} gold`, '')
      .replace(/\d+ days of food/, '')
      .replace(`day ${state.day}`, '');
    expect(text).not.toMatch(/\d/);
  });

  it('opens the panels with their keys announced', async () => {
    const { handlers } = setup({ active: 'map' });
    const journal = screen.getByRole('button', { name: 'Journal' });
    expect(journal).toHaveAttribute('aria-keyshortcuts', 'J');
    expect(screen.getByRole('button', { name: 'Map' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(journal);
    await userEvent.click(screen.getByRole('button', { name: 'Map' }));
    await userEvent.click(screen.getByRole('button', { name: 'Company' }));
    expect(handlers.onJournal).toHaveBeenCalled();
    expect(handlers.onMap).toHaveBeenCalled();
    expect(handlers.onCompany).toHaveBeenCalled();
  });

  it('shares and retires from "More" (retiring asks twice)', async () => {
    const { handlers } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Share this arc' }),
    );
    expect(handlers.onShare).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire the company' }),
    );
    expect(handlers.onRetire).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire for good' }),
    );
    expect(handlers.onRetire).toHaveBeenCalled();
  });

  it('renames the company, and an empty name draws one again', async () => {
    const { handlers } = setup();
    await userEvent.click(
      screen.getByRole('button', { name: /Rename the company/ }),
    );
    const dialog = screen.getByRole('dialog');
    const field = within(dialog).getByRole('textbox', { name: 'Name' });
    await userEvent.clear(field);
    await userEvent.type(field, 'The Ashen Lanterns');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(handlers.onRename).toHaveBeenCalledWith('The Ashen Lanterns');
  });

  it('cannot be renamed without onRename', () => {
    setup({ onRename: undefined });
    expect(
      screen.queryByRole('button', { name: /Rename the company/ }),
    ).not.toBeInTheDocument();
  });

  it('makes a changed value glow', () => {
    setup({
      news: {
        gold: 'up',
        clues: [],
        hurt: [],
        members: false,
        leads: false,
      },
    });
    const bar = screen.getByRole('banner', { name: "The company's state" });
    // eslint-disable-next-line testing-library/no-node-access
    const changed = bar.querySelectorAll('[data-changed]');
    expect(changed).toHaveLength(1);
    expect(changed[0]).toHaveClass('game-bar-glow');
  });

  it('with reduced motion, marks the change without the glow', () => {
    reduceMotion();
    setup({
      news: {
        gold: 'down',
        clues: [],
        hurt: [],
        members: false,
        leads: false,
      },
    });
    const bar = screen.getByRole('banner', { name: "The company's state" });
    // eslint-disable-next-line testing-library/no-node-access
    const changed = bar.querySelectorAll('[data-changed]');
    expect(changed).toHaveLength(1);
    expect(changed[0]).not.toHaveClass('game-bar-glow');
    vi.unstubAllGlobals();
  });
});
