import { render, screen } from '@testing-library/react';
import React from 'react';
import {
  livingTownCampaign,
  playedCampaign,
} from '../../../../test/stubs/Campaign.stubs';
import { peopleKey } from '../../../content/campaignTowns';
import TownChips from './TownChips';

describe('TownChips (spec 021 stage 5)', () => {
  it('names the people, who rules and the mood, with no number', () => {
    const { campaign, state } = livingTownCampaign(1, {
      [peopleKey('Human')]: 1,
    });
    render(<TownChips campaign={campaign} state={state} />);
    expect(screen.getByText('Humans')).toBeInTheDocument();
    expect(screen.getByText('Humans: esteem')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\d/);
  });

  it('shows nothing outside a town or in older arcs', () => {
    const { campaign, state } = playedCampaign(0);
    const { container } = render(
      <TownChips campaign={campaign} state={state} />,
    );
    expect(container).toBeEmptyDOMElement();
    const town = livingTownCampaign();
    const older = {
      ...town.campaign,
      arcs: town.campaign.arcs.map((a) => ({ ...a, rules: 10 })),
    };
    const view = render(<TownChips campaign={older} state={town.state} />);
    expect(view.container).toBeEmptyDOMElement();
  });
});
