import {
  finishedCampaign,
  relicCampaign,
  retireThrough,
} from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { chronicleOf } from '../../../content/campaignChronicle';
import { epilogueChapters } from '../../../content/campaignEpilogue';
import { companyNameOf, goalOf } from '../../../content/campaignText';
import { relicsOf } from '../../../content/campaignQuest';
import ClosedBook from './ClosedBook';

const { campaign, state } = finishedCampaign(90);
const name = companyNameOf(campaign, 'en');
const book = (props: Partial<React.ComponentProps<typeof ClosedBook>> = {}) =>
  render(
    <ClosedBook
      campaign={campaign}
      state={state}
      onBack={vi.fn()}
      {...props}
    />,
  );

describe('ClosedBook (spec 026 stage 3)', () => {
  it('opens on its cover and its whole epilogue: who, how it ended, through which quests', () => {
    book();
    expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    expect(
      screen.getByText('The company parted with the quest unfinished.'),
    ).toBeInTheDocument();
    const quests = screen.getByRole('list', { name: 'The quests, one by one' });
    expect(within(quests).getAllByRole('listitem')).toHaveLength(
      campaign.arcs.length,
    );
    for (let arc = 0; arc < campaign.arcs.length; arc++)
      expect(
        within(quests).getByText(goalOf(campaign, arc, 'en').title),
      ).toBeInTheDocument();
    const panel = screen.getByRole('tabpanel', { name: 'Epilogue' });
    for (const chapter of epilogueChapters(campaign, state, 'en'))
      for (const p of chapter.paragraphs)
        expect(within(panel).getByText(p.text)).toBeInTheDocument();
  });

  it('keeps every arc, the last act and the personal quests in the tale, reached with the keyboard', async () => {
    book();
    await userEvent.click(screen.getByRole('tab', { name: 'Epilogue' }));
    await userEvent.keyboard('{ArrowRight}{Enter}');
    const panel = screen.getByRole('tabpanel', { name: 'Tale' });
    const told = chronicleOf(campaign, state, 'en');
    expect(told.arcs.length).toBeGreaterThan(1);
    const chapters = within(panel).getAllByRole('button');
    expect(chapters).toHaveLength(
      told.arcs.length +
        1 +
        (told.personal.length ? 1 : 0) +
        (told.relics.length ? 1 : 0),
    );
    const line = told.arcs[0].lines[0].text;
    expect(within(panel).queryByText(line)).not.toBeInTheDocument();
    await userEvent.click(chapters[0]);
    expect(within(panel).getAllByText(line).length).toBeGreaterThan(0);
    await userEvent.click(
      within(panel).getByRole('button', { name: told.lastAct!.title }),
    );
    expect(
      within(panel).getAllByText(told.lastAct!.lines[0].text).length,
    ).toBeGreaterThan(0);
  });

  it('keeps the relics in the tale, with where they ended (spec 027 stage 3)', async () => {
    const played = relicCampaign('returned');
    const over = retireThrough(played.campaign, played.state);
    book({ campaign: over.campaign, state: over.state });
    await userEvent.click(screen.getByRole('tab', { name: 'Tale' }));
    await userEvent.click(screen.getByRole('button', { name: 'Relics' }));
    for (const relic of relicsOf(over.campaign, over.state, 'en'))
      expect(
        screen.getByRole('heading', { name: relic.title }),
      ).toBeInTheDocument();
  });

  it('has the map, the people and the company one tab away', async () => {
    book();
    await userEvent.click(screen.getByRole('tab', { name: 'Map' }));
    expect(
      screen.getByRole('img', { name: "Map of the company's travels" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'People' }));
    expect(screen.getAllByText('The adversary').length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole('tab', { name: 'Company' }));
    expect(
      within(screen.getByRole('tabpanel', { name: 'Company' })).getByText(
        'Korvus',
      ),
    ).toBeInTheDocument();
  });

  it('goes back, is renamed and shared, and shows the export', async () => {
    const onBack = vi.fn();
    const onRename = vi.fn();
    const onShare = vi.fn();
    book({ onBack, onRename, onShare, exportMenu: <span>Export</span> });
    expect(screen.getByText('Export')).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'All campaigns' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Share the last arc' }),
    );
    expect(onBack).toHaveBeenCalled();
    expect(onShare).toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole('button', { name: 'Rename the company' }),
    );
    const field = screen.getByRole('textbox', { name: 'Name' });
    await userEvent.clear(field);
    await userEvent.type(field, 'The Late Ones{Enter}');
    expect(onRename).toHaveBeenCalledWith('The Late Ones');
  });

  it('takes the reader to its cover when it has just been closed', () => {
    book({ focused: true });
    expect(screen.getByRole('heading', { name })).toHaveFocus();
  });
});
