import { travelledCampaign, playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { itineraryOf, mapOf } from '../../../content/campaignMap';
import { placeTitle } from '../../../content/campaignText';
import { LocaleProvider } from '../../../i18n';
import CampaignMap from './CampaignMap';

const props = (arcs = 2) => {
  const { campaign, state } = travelledCampaign(arcs);
  return { map: mapOf(campaign, state), itinerary: itineraryOf(state), state };
};

describe('CampaignMap (spec 019)', () => {
  it('draws every place once, with its name, and marks the current one', () => {
    const { map, itinerary, state } = props();
    const { container } = render(
      <CampaignMap map={map} itinerary={itinerary} />,
    );
    expect(
      screen.getByRole('img', { name: "Map of the company's travels" }),
    ).toBeInTheDocument();
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    expect(container.querySelectorAll('[data-glyph]')).toHaveLength(
      map.places.length,
    );
    expect(
      screen.getByLabelText(
        new RegExp(`${placeTitle(state.place, 'en')}.*The company is here`),
      ),
    ).toHaveAttribute('aria-current', 'location');
    expect(
      screen.getByText(`The company is here: ${placeTitle(state.place, 'en')}`),
    ).toBeInTheDocument();
  });

  it('dashes arc links and tells the arc where a place was reached', async () => {
    const { map, itinerary } = props(3);
    const { container } = render(
      <CampaignMap map={map} itinerary={itinerary} />,
    );
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const arcLinks = container.querySelectorAll('path[data-kind="arc"]');
    for (const link of arcLinks)
      expect(link).toHaveAttribute('stroke-dasharray', '2 6');
    const first = map.places[0];
    await userEvent.hover(
      screen.getAllByLabelText(new RegExp(placeTitle(first.place, 'en')))[0],
    );
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Reached in arc 1',
    );
    expect(screen.getByText('Itinerary')).toBeInTheDocument();
    expect(screen.getByText('Arc 2')).toBeInTheDocument();
  });

  it('speaks French, with the same layout', () => {
    const { campaign, state } = playedCampaign(0);
    const map = mapOf(campaign, state);
    render(
      <LocaleProvider initial="fr">
        <CampaignMap map={map} itinerary={itineraryOf(state)} />
      </LocaleProvider>,
    );
    expect(
      screen.getByRole('img', { name: 'Carte des voyages de la compagnie' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        `La compagnie est ici\u202f: ${placeTitle(state.place, 'fr')}`,
        { normalizer: (text) => text },
      ),
    ).toBeInTheDocument();
  });
});
