import { lieutenantCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import React from 'react';
import CastList from './CastList';

// Painted lieutenant faces (maintainer feedback): here every face exists.
vi.mock('../../../content/campaignArt', async (original) => ({
  ...(await original<typeof import('../../../content/campaignArt')>()),
  lieutenantArt: (id: string) => `/images/lieutenants/${id}.webp`,
}));

describe('CastList lieutenant faces', () => {
  it('shows a met lieutenant’s face beside the name, as decoration', () => {
    const { campaign, state } = lieutenantCampaign('met');
    render(<CastList campaign={campaign} state={state} />);
    // Decorative pictures (alt="") have the presentation role.
    const faces = screen
      .getAllByRole('presentation')
      .filter((img) => img.hasAttribute('data-lieutenant-art'));
    expect(faces.length).toBeGreaterThan(0);
    for (const face of faces) expect(face).toHaveAttribute('alt', '');
  }, 60_000);
});
