import {
  playedCampaign,
  shopCampaign,
  skyCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { placeTitle } from '../../../content/campaignText';
import ScenePage from './ScenePage';

describe('ScenePage (spec 020 stage 6)', () => {
  it('heads the page with the place and wraps the tale', () => {
    const { campaign, state } = playedCampaign(2);
    render(
      <ScenePage campaign={campaign} state={state}>
        <p>The tale goes on.</p>
      </ScenePage>,
    );
    expect(
      screen.getByRole('heading', { name: placeTitle(state.place, 'en') }),
    ).toBeInTheDocument();
    expect(screen.getByText('The tale goes on.')).toBeInTheDocument();
  });

  it('folds the scene before to one line that unfolds', async () => {
    const { campaign, state } = playedCampaign(2);
    render(
      <ScenePage campaign={campaign} state={state}>
        <p />
      </ScenePage>,
    );
    const previous = screen.getByRole('button', { name: /The scene before/ });
    expect(previous).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(previous);
    expect(previous).toHaveAttribute('aria-expanded', 'true');
  });

  it('shows the sky in words', () => {
    const { campaign, state } = skyCampaign('fog');
    render(
      <ScenePage campaign={campaign} state={state}>
        <p />
      </ScenePage>,
    );
    expect(screen.getByText(/fog/i)).toBeInTheDocument();
  });

  it('names the building in town, with no digit in the header', () => {
    const { campaign, state } = shopCampaign('merchant');
    render(
      <ScenePage campaign={campaign} state={state}>
        <p />
      </ScenePage>,
    );
    const header = screen.getByRole('banner');
    expect(header).toHaveTextContent('Merchant');
    expect(header.textContent).not.toMatch(/\d/);
  });
});
