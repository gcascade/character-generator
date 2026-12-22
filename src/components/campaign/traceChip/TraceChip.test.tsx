import { earlierCampaign, legacyTrace } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router';
import { saveCampaigns } from '../../../content/storedCampaigns';
import { CampaignProvider } from '../../../contexts/CampaignContext';
import type { Trace } from '../../../types/campaign';
import TraceChip from './TraceChip';

const show = (trace: Trace) =>
  render(
    <MemoryRouter>
      <CampaignProvider>
        <TraceChip trace={trace} />
      </CampaignProvider>
    </MemoryRouter>,
  );

describe('TraceChip (spec 026 stage 2)', () => {
  afterEach(() => localStorage.clear());

  it('leads to the finished campaign while it is kept', () => {
    saveCampaigns({ campaigns: [earlierCampaign()], npcUse: {} });
    show(legacyTrace());
    expect(
      screen.getByRole('link', {
        name: 'An earlier company: The Amber Lanterns. Read its story',
      }),
    ).toHaveAttribute('href', '/campaign/earlier');
  });

  it('only names the company once the campaign is deleted, or in a shared arc', () => {
    show(legacyTrace());
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(
      screen.getByText('An earlier company: The Amber Lanterns'),
    ).toBeInTheDocument();
  });

  it('needs neither a router nor the campaigns', () => {
    const shared = { ...legacyTrace('tale'), campaign: undefined };
    render(<TraceChip trace={{ ...shared, company: { index: 0 } }} />);
    expect(
      screen.getByText('An earlier company: The Ashen Lanterns'),
    ).toBeInTheDocument();
  });
});
