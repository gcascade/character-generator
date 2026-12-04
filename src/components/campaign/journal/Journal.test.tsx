import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { renderEntry } from '../../../content/campaignText';
import Journal from './Journal';

describe('Journal (spec 018)', () => {
  it("keeps the arc's entries, folded, newest last", async () => {
    const { campaign, state } = playedCampaign(3);
    render(<Journal campaign={campaign} state={state} />);
    const toggle = screen.getByRole('button', { name: 'Journal' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(state.log.length);
    expect(items.at(-1)).toHaveTextContent(
      renderEntry(state.log.at(-1)!, state, campaign, 'en'),
    );
  });

  it('says when nothing happened yet', async () => {
    const { campaign, state } = playedCampaign(0);
    render(<Journal campaign={campaign} state={state} />);
    await userEvent.click(screen.getByRole('button', { name: 'Journal' }));
    expect(
      screen.getByText('Nothing written yet in this arc.'),
    ).toBeInTheDocument();
  });
});
