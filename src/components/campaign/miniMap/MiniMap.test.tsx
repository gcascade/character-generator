import { playedCampaign, travelledCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { placeTitle } from '../../../content/campaignText';
import MiniMap, { MapDialog } from './MiniMap';

describe('MiniMap (spec 020 stage 6)', () => {
  it('shows where the company is and expands', async () => {
    const { campaign, state } = playedCampaign(3);
    const onExpand = vi.fn();
    render(<MiniMap campaign={campaign} state={state} onExpand={onExpand} />);
    const mini = screen.getByRole('region', { name: 'Around the company' });
    expect(mini).toHaveTextContent(placeTitle(state.place, 'en'));
    const expand = within(mini).getByRole('button', { name: 'Expand' });
    expect(expand).toHaveAttribute('aria-keyshortcuts', 'M');
    await userEvent.click(expand);
    expect(onExpand).toHaveBeenCalled();
  });

  it('is a medallion on phone', async () => {
    const { campaign, state } = playedCampaign(3);
    const onExpand = vi.fn();
    render(
      <MiniMap
        campaign={campaign}
        state={state}
        onExpand={onExpand}
        medallion
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /Expand/ }));
    expect(onExpand).toHaveBeenCalled();
  });
});

describe('MapDialog (spec 020 stage 6)', () => {
  it('draws every place reached, the itinerary per arc and a legend', async () => {
    const { campaign, state } = travelledCampaign(2);
    const onClose = vi.fn();
    render(
      <MapDialog campaign={campaign} state={state} open onClose={onClose} />,
    );
    const dialog = screen.getByRole('dialog', { name: 'Map' });
    expect(within(dialog).getByText('Current arc')).toBeInTheDocument();
    expect(within(dialog).getByText('Legend')).toBeInTheDocument();
    expect(
      within(dialog).getByRole('img', { name: "Map of the company's travels" }),
    ).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
