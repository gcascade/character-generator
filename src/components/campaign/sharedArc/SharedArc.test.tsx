import { endedArcCampaign, playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { characterOf, replay } from '../../../content/campaign';
import { chronicleOf } from '../../../content/campaignChronicle';
import { placeTitle } from '../../../content/campaignText';
import SharedArc from './SharedArc';

describe('SharedArc (spec 018 stage 5)', () => {
  it('tells a finished arc read-only, and starts a campaign with its company', async () => {
    const { campaign } = endedArcCampaign();
    const onStart = vi.fn();
    render(<SharedArc campaign={campaign} arc={0} onStart={onStart} />);
    const chronicle = chronicleOf(campaign, replay(campaign), 'en');
    expect(
      screen.getByRole('heading', { name: chronicle.arcs[0].title }),
    ).toBeInTheDocument();
    expect(screen.getByText(chronicle.arcs[0].ending!)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /retire/i })).toBeNull();
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Start my own campaign with this company',
      }),
    );
    const company = onStart.mock.calls[0][0];
    const state = replay(campaign);
    expect(company.map((c: { firstName: string }) => c.firstName)).toEqual(
      state.order.map((id) => characterOf(campaign, id)!.firstName),
    );
    expect(company.every((c: { id?: string }) => c.id === undefined)).toBe(
      true,
    );
  });

  it('shows the map as it stood at the end of the arc (spec 019)', () => {
    const { campaign } = endedArcCampaign();
    const state = replay(campaign);
    render(<SharedArc campaign={campaign} arc={0} onStart={() => {}} />);
    const map = screen.getByRole('img', {
      name: "Map of the company's travels",
    });
    expect(
      within(map).getByLabelText(
        new RegExp(`^${placeTitle(state.place, 'en')} .*here`),
      ),
    ).toHaveAttribute('aria-current', 'location');
    expect(screen.getAllByRole('listitem')).toHaveLength(state.trail.length);
  });

  it('says when the arc is not over yet', () => {
    const { campaign } = playedCampaign(3);
    render(<SharedArc campaign={campaign} arc={0} onStart={() => {}} />);
    expect(
      screen.getByText('The tale stops here for now.'),
    ).toBeInTheDocument();
  });
});
