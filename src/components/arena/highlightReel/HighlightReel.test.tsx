import { arenaSetup } from '@Test/stubs/Arena.stubs';
import { render, screen, waitFor, within } from '@testing-library/react';
import React from 'react';
import { matchSetup, simulate, summarize } from '../../../content/arena';
import HighlightReel from './HighlightReel';

const match = simulate(arenaSetup);
const { moments } = summarize(arenaSetup, match);
const setup = matchSetup(arenaSetup, match);

describe('HighlightReel (maintainer feedback)', () => {
  it('replays the best moments one after another', async () => {
    render(
      <HighlightReel
        setup={setup}
        moments={moments}
        typeStep={200}
        pauseMs={5}
      />,
    );
    const reel = screen.getByRole('region', { name: 'Highlights' });
    expect(within(reel).getAllByRole('listitem')).toHaveLength(1);
    await waitFor(
      () =>
        expect(within(reel).getAllByRole('listitem')).toHaveLength(
          moments.length,
        ),
      { timeout: 4000 },
    );
    expect(
      await screen.findByRole('button', { name: 'Watch again' }),
    ).toBeInTheDocument();
  });
});
