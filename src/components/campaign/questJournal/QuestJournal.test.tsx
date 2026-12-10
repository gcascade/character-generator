import {
  clueCampaign,
  endedArcCampaign,
  marksCampaign,
  playedCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { choose } from '../../../content/campaign';
import type { Campaign, CampaignState } from '../../../types/campaign';
import QuestJournal from './QuestJournal';

const show = (
  { campaign, state }: { campaign: Campaign; state: CampaignState },
  onClose = vi.fn(),
) =>
  render(
    <QuestJournal campaign={campaign} state={state} open onClose={onClose} />,
  );

describe('QuestJournal (spec 020 stage 6)', () => {
  it('opens on the quests: what is known, what is in shadow, the notebook', () => {
    show(clueCampaign(1));
    const known = screen.getByRole('region', {
      name: 'What the company knows',
    });
    expect(
      within(known).getAllByRole('listitem').length,
    ).toBeGreaterThanOrEqual(1);
    const shadow = screen.getByRole('region', { name: 'Still in shadow' });
    expect(
      within(shadow).getAllByRole('listitem').length,
    ).toBeGreaterThanOrEqual(2);
    const notebook = screen.getByRole('region', { name: 'The quest notebook' });
    expect(within(notebook).getAllByRole('listitem')[0]).toHaveTextContent(
      /^Day \d+\. /,
    );
    // Only the notebook carries numbers.
    expect(known.textContent).not.toMatch(/\d/);
    expect(shadow.textContent).not.toMatch(/\d/);
  });

  it('lists the side leads still open, without numbers', () => {
    show(marksCampaign('all'));
    const side = screen.getByRole('region', { name: 'Side leads' });
    expect(side).toHaveTextContent('A heavy debt to Hesper Quill');
    expect(side).toHaveTextContent('owes the company a favour');
    expect(side).toHaveTextContent(
      'The Lantern Wolves are ahead on the trail.',
    );
    expect(side).toHaveTextContent('A sign not yet come true.');
    expect(side.textContent).not.toMatch(/stag/i);
    expect(side.textContent).not.toMatch(/\d/);
  });

  it('lists the quests accomplished with how they ended', () => {
    const ended = endedArcCampaign();
    const next = choose(ended.campaign, ended.state, 0);
    show(next);
    const done = screen.getByRole('region', { name: 'Accomplished' });
    expect(within(done).getAllByRole('listitem')).toHaveLength(1);
    expect(done.textContent).not.toMatch(/\d/);
  });

  it('turns to the tale, the people met and the company', async () => {
    show(playedCampaign(3));
    await userEvent.click(screen.getByRole('tab', { name: 'Tale' }));
    expect(
      screen.getByRole('list', { name: 'What happened' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Encounters' }));
    expect(
      screen.getByRole('region', { name: 'People met' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Company' }));
    expect(
      screen.getByRole('region', { name: 'The company' }),
    ).toBeInTheDocument();
  });

  it('closes with Escape', async () => {
    const onClose = vi.fn();
    show(playedCampaign(3), onClose);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('renders nothing while closed', () => {
    const { campaign, state } = playedCampaign(1);
    render(
      <QuestJournal
        campaign={campaign}
        state={state}
        open={false}
        onClose={vi.fn()}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
