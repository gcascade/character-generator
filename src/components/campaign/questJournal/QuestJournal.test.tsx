import {
  clueCampaign,
  endedArcCampaign,
  handCampaign,
  marksCampaign,
  personalCampaign,
  playedCampaign,
  relicCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { choose } from '../../../content/campaign';
import { relicsOf } from '../../../content/campaignQuest';
import { CAMPAIGN_TEXTS } from '../../../content/data';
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
    const { unmount } = show(clueCampaign(1));
    const known = screen.getByRole('region', {
      name: 'What the company knows',
    });
    expect(
      within(known).getAllByRole('listitem').length,
    ).toBeGreaterThanOrEqual(1);
    const notebook = screen.getByRole('region', { name: 'The quest notebook' });
    expect(within(notebook).getAllByRole('listitem')[0]).toHaveTextContent(
      /^Day \d+\. /,
    );
    // Only the notebook carries numbers.
    expect(known.textContent).not.toMatch(/\d/);
    unmount();
    // With nothing found, only the fear and the way in are named as unknown: never a right hand or someone who
    // might turn.
    show(clueCampaign('none'));
    const shadow = screen.getByRole('region', { name: 'Still in shadow' });
    expect(
      within(shadow).getAllByRole('listitem').length,
    ).toBeGreaterThanOrEqual(1);
    expect(shadow).not.toHaveTextContent(/right hand|turn/i);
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
    // The arc's quest; personal quests ended meanwhile (spec 023) are rows of their own.
    const arcs = within(done)
      .getAllByRole('listitem')
      .filter((li) => !within(li).queryByRole('button'));
    expect(arcs).toHaveLength(1);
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

describe('QuestJournal: personal quests (spec 023 stage 1)', () => {
  it('lists the personal quests met and opens one on the right page, then goes back', async () => {
    const user = userEvent.setup();
    const played = personalCampaign();
    show(played);
    const section = screen.getByRole('region', { name: 'Personal quests' });
    const rows = within(section).getAllByRole('button', {
      name: /^Open .*, the personal quest of /,
    });
    expect(rows.length).toBeGreaterThanOrEqual(1);
    await user.click(rows[0]);
    expect(rows[0]).toHaveAttribute('aria-pressed', 'true');
    const page = screen.getByRole('region', {
      name: /’s personal quest$/,
    });
    expect(within(page).getByRole('heading', { level: 2 })).toBeInTheDocument();
    const notebook = within(page).getByRole('region', {
      name: 'The quest notebook',
    });
    expect(within(notebook).getAllByRole('listitem')[0]).toHaveTextContent(
      /^Day \d+\. /,
    );
    // Nothing tells how far the quest has gone: only the notebook's days are numbers.
    const known = within(page).getByRole('region', {
      name: 'What the company knows',
    });
    expect(known.textContent).not.toMatch(/\d/);
    await user.click(
      within(page).getByRole('button', {
        name: 'Back to the quest in progress',
      }),
    );
    expect(
      screen.queryByRole('region', { name: /’s personal quest$/ }),
    ).not.toBeInTheDocument();
  });

  it('puts an ended personal quest with the quests accomplished, with how it ended', () => {
    const played = personalCampaign();
    const state = structuredClone(played.state);
    const thread = Object.values(state.threads!).find(
      (t) => t.state !== 'dormant',
    )!;
    thread.state = 'betrayed';
    show({ campaign: played.campaign, state });
    const done = screen.getByRole('region', { name: 'Accomplished' });
    expect(within(done).getByText('Betrayed')).toBeInTheDocument();
  });

  it('lists the traces of the hidden hand, and its name once known, without numbers', () => {
    const { unmount } = show(handCampaign());
    const traces = screen.getByRole('region', { name: 'Someone behind them' });
    expect(within(traces).getAllByRole('listitem')).toHaveLength(2);
    expect(traces).not.toHaveTextContent(/\d/);
    unmount();
    show(handCampaign(true));
    // The name only, never the epithet the company was not told (maintainer feedback).
    const named = screen.getByRole('region', { name: /^Behind them: / });
    expect(named).toBeInTheDocument();
    expect(named.getAttribute('aria-label') ?? named.textContent).not.toMatch(
      /^Behind them: [^,]+,/,
    );
  });
});

describe('QuestJournal: relics (spec 027 stage 3)', () => {
  it('opens a relic on the right page: its look, what is known, where it is, and nothing more', async () => {
    const user = userEvent.setup();
    const played = relicCampaign('told');
    show(played);
    const [relic] = relicsOf(played.campaign, played.state, 'en');
    const section = screen.getByRole('region', { name: 'Relics' });
    await user.click(within(section).getByRole('button'));
    const page = screen.getByRole('region', { name: relic.title });
    expect(page).toHaveTextContent(relic.look);
    expect(
      within(
        within(page).getByRole('region', { name: 'What the company knows' }),
      ).getAllByRole('listitem'),
    ).toHaveLength(1);
    for (const hidden of CAMPAIGN_TEXTS.en.relics[relic.id].pieces.slice(1))
      expect(page).not.toHaveTextContent(hidden);
    expect(page.textContent).not.toMatch(/\d/);
    await user.click(
      within(page).getByRole('button', {
        name: 'Back to the quest in progress',
      }),
    );
    expect(
      screen.queryByRole('region', { name: relic.title }),
    ).not.toBeInTheDocument();
  });

  it('has no such section without a relic', () => {
    show(playedCampaign(0));
    expect(
      screen.queryByRole('region', { name: 'Relics' }),
    ).not.toBeInTheDocument();
  });
});
