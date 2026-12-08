import { playedCampaign } from '@Test/stubs/Campaign.stubs';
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
        campaigns={[campaign, { ...campaign, id: 'old', retired: true }]}
        onResume={onResume}
        onDelete={vi.fn()}
      />,
    );
    const [first, second] = screen.getAllByRole('article', { name: company });
    expect(within(first).getByText(title)).toBeInTheDocument();
    expect(within(first).getByText('In progress')).toBeInTheDocument();
    expect(
      within(first).getByText('Last played Nov 3, 2026'),
    ).toBeInTheDocument();
    expect(
      within(first).getByRole('img', { name: /Korvus/ }),
    ).toBeInTheDocument();
    expect(within(second).getByText('Retired')).toBeInTheDocument();
    await userEvent.click(
      within(first).getByRole('button', { name: 'Resume' }),
    );
    expect(onResume).toHaveBeenCalledWith(campaign.id);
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
