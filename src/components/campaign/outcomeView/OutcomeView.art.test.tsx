import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { act, render, screen } from '@testing-library/react';
import React from 'react';
import type { Entry } from '../../../types/campaign';
import DiceRoll, { DICE_TIMING } from '../diceRoll/DiceRoll';
import OutcomeView from './OutcomeView';

// Painted seals (maintainer feedback): shown once all four exist; here they do.
vi.mock('../../../content/campaignArt', async (original) => ({
  ...(await original<typeof import('../../../content/campaignArt')>()),
  sealArt: (outcome: string) =>
    outcome === 'auto' ? undefined : `/images/seals/${outcome}.webp`,
}));

const { campaign } = playedCampaign(0);

const entry: Entry = {
  kind: 'situation',
  chosen: 0,
  actor: 'm1',
  roll: 30,
  chance: 40,
  outcome: 'success',
  effects: [],
  index: 4,
};

describe('painted seals', () => {
  it('shows the painted seal with the outcome in words beside it', () => {
    render(<OutcomeView entry={entry} text="It holds." campaign={campaign} />);
    const seal = screen.getByRole('img', { name: 'Success' });
    expect(seal.getAttribute('data-seal')).toBe('success');
    expect(
      screen
        .getAllByText('Success')
        .some((word) => word.hasAttribute('data-seal-word')),
    ).toBe(true);
  });

  it('shows it under the dice too, once they settle', () => {
    vi.useFakeTimers();
    render(
      <DiceRoll
        name="Korvus"
        roll={30}
        chance={40}
        outcome="success"
        onDone={() => {}}
      />,
    );
    act(() => vi.advanceTimersByTime(DICE_TIMING.units + 50));
    vi.useRealTimers();
    expect(
      screen
        .getAllByText('Success')
        .some((word) => word.hasAttribute('data-seal-word')),
    ).toBe(true);
  });
});
