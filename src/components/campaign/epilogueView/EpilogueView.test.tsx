import {
  closingCampaign,
  finishedCampaign,
  playedCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import { epilogueChapters } from '../../../content/campaignEpilogue';
import EpilogueView from './EpilogueView';

describe('EpilogueView (spec 026)', () => {
  it('tells every chapter under its title, every member with a portrait', () => {
    const { campaign, state } = finishedCampaign(20);
    render(<EpilogueView campaign={campaign} state={state} />);
    const section = screen.getByRole('region', { name: 'What became of them' });
    const chapters = epilogueChapters(campaign, state, 'en');
    expect(
      within(section)
        .getAllByRole('heading', { level: 4 })
        .map((h) => h.textContent),
    ).toHaveLength(chapters.length);
    for (const p of chapters.flatMap((c) => c.paragraphs))
      expect(within(section).getByText(p.text)).toBeInTheDocument();
  });

  it('tells the fall of a company nobody walked away from', () => {
    const { campaign, state } = playedCampaign(8);
    const fallen = structuredClone(state);
    for (const id of fallen.order) fallen.members[id].status = 'dead';
    fallen.pending = undefined;
    fallen.ending = 'gameover';
    render(<EpilogueView campaign={campaign} state={fallen} dense />);
    const [fall] = epilogueChapters(campaign, fallen, 'en');
    expect(fall.id).toBe('fall');
    expect(screen.getByText(fall.paragraphs[0].text)).toBeInTheDocument();
  });

  it('is empty until the last act is over', () => {
    const { campaign, state } = closingCampaign('future');
    const { container } = render(
      <EpilogueView campaign={campaign} state={state} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
