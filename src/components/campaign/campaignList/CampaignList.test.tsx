import { finishedCampaign, playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { companyNameOf, goalOf } from '../../../content/campaignText';
import CampaignList from './CampaignList';

const { campaign } = playedCampaign();
const title = goalOf(campaign, 0, 'en').title;
const company = companyNameOf(campaign, 'en');

describe('CampaignList (spec 018)', () => {
  it('shows each campaign with its arc, company, date and status', async () => {
    const onResume = vi.fn();
    render(
      <CampaignList
        campaigns={[{ ...finishedCampaign(8).campaign, id: 'old' }, campaign]}
        onResume={onResume}
        onDelete={vi.fn()}
      />,
    );
    // Spec 026 stage 3: those in progress first, the finished ones apart.
    const first = within(
      screen.getByRole('region', { name: 'Campaigns in progress' }),
    ).getByRole('article', { name: company });
    const second = within(
      screen.getByRole('region', { name: 'Finished campaigns' }),
    ).getByRole('article');
    expect(within(first).getByText(title)).toBeInTheDocument();
    expect(within(first).getByText('In progress')).toBeInTheDocument();
    expect(
      within(first).getByText('Last played Nov 3, 2026'),
    ).toBeInTheDocument();
    expect(
      within(first).getByRole('img', { name: /Korvus/ }),
    ).toBeInTheDocument();
    expect(
      within(second).getByText('The company parted with the quest unfinished.'),
    ).toBeInTheDocument();
    expect(within(second).queryByText('In progress')).not.toBeInTheDocument();
    await userEvent.click(
      within(first).getByRole('button', { name: 'Resume' }),
    );
    expect(onResume).toHaveBeenCalledWith(campaign.id);
    await userEvent.click(
      within(second).getByRole('button', { name: 'Open the book' }),
    );
    expect(onResume).toHaveBeenLastCalledWith('old');
  });

  it('asks before deleting', async () => {
    const onDelete = vi.fn();
    render(
      <CampaignList
        campaigns={[campaign]}
        onResume={vi.fn()}
        onDelete={onDelete}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onDelete).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole('button', { name: 'Confirm deletion' }),
    );
    expect(onDelete).toHaveBeenCalledWith(campaign.id);
  });

  it('says when there is none', () => {
    render(
      <CampaignList campaigns={[]} onResume={vi.fn()} onDelete={vi.fn()} />,
    );
    expect(screen.getByText(/No campaign yet/)).toBeInTheDocument();
  });
});
