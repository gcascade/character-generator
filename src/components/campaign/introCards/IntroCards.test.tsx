import { playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { meetingsOf } from '../../../content/campaignIntros';
import IntroCards from './IntroCards';

describe('IntroCards (spec 024 stage 2)', () => {
  const { campaign, state } = playedCampaign(12);
  const meetings = meetingsOf(campaign, state);

  it('shows one card per person met, in the order of the tale', () => {
    render(<IntroCards campaign={campaign} state={state} />);
    const regions = screen.getAllByRole('region');
    expect(regions).toHaveLength(meetings.length);
    expect(regions[0]).toHaveAttribute('data-intro', 'villain');
  });

  it('keeps only the meetings told since a point', () => {
    const from = meetings.at(-1)!.at;
    render(<IntroCards campaign={campaign} state={state} from={from} />);
    expect(screen.getAllByRole('region')).toHaveLength(
      meetings.filter((m) => m.at >= from).length,
    );
  });

  it('shows nothing when nobody was met since', () => {
    const { container } = render(
      <IntroCards
        campaign={campaign}
        state={state}
        from={state.history.length + 1}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
