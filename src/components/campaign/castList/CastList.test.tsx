import {
  castCampaign,
  castFatesCampaign,
  marksCampaign,
  rivalsCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { NPCS_KEY } from '../../../content/storedNpc';
import { NpcProvider } from '../../../contexts/NpcContext';
import CastList from './CastList';

describe('CastList (spec 018 stage 5)', () => {
  afterEach(() => localStorage.clear());

  it('lists the people met, their attitude, and a traitor only once revealed', () => {
    const { campaign, state } = castCampaign();
    const cast = campaign.arcs[0].cast!;
    render(<CastList campaign={campaign} state={state} />);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(4);
    const [revealed, hidden, saved] = items;
    expect(within(revealed).getByText('Traitor')).toBeInTheDocument();
    expect(within(revealed).getByText('Hostile')).toBeInTheDocument();
    expect(within(hidden).getByText('Ally')).toBeInTheDocument();
    expect(within(hidden).queryByText('Traitor')).not.toBeInTheDocument();
    expect(within(hidden).getByText('Loyal')).toBeInTheDocument();
    expect(within(saved).getByText('From My collection')).toBeInTheDocument();
    expect(within(saved).getByText('Friendly')).toBeInTheDocument();
    // The one not met yet is not named; without NPC storage, nothing to save.
    expect(screen.queryByText(new RegExp(cast[4].npc.lastName))).toBeNull();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('saves a newly met side character to My collection', async () => {
    const { campaign, state } = castCampaign();
    const npc = campaign.arcs[0].cast![0].npc;
    render(
      <NpcProvider>
        <CastList campaign={campaign} state={state} />
      </NpcProvider>,
    );
    await userEvent.click(
      screen.getByRole('button', {
        name: `Save to My collection: ${npc.firstName} ${npc.lastName}`,
      }),
    );
    expect(screen.getByText('Saved to My collection')).toBeInTheDocument();
    // Re-rendered and saved by the provider's effect.
    expect(localStorage.getItem(NPCS_KEY)).toContain(npc.firstName);
  });

  it('shows nobody as a rival before the story makes one (spec 024)', async () => {
    const { campaign, state } = rivalsCampaign();
    render(<CastList campaign={campaign} state={state} />);
    const [stranger, hidden, turned, informant] =
      screen.getAllByRole('listitem');
    expect(within(stranger).getByText('Stranger')).toBeInTheDocument();
    expect(within(hidden).getByText('Stranger')).toBeInTheDocument();
    expect(within(hidden).queryByText('Rival')).not.toBeInTheDocument();
    expect(within(informant).getByText('Informant')).toBeInTheDocument();
    // Turned rival over an affront: the hint says why, in words.
    const chip = within(turned).getByText('Rival');
    await userEvent.hover(chip);
    expect(
      await screen.findByText('They have not forgotten an affront.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/\d/)).toBeNull();
  });

  it('says how a showdown ended: a turned traitor is an ally and a double agent (spec 024)', () => {
    const { campaign, state } = castFatesCampaign();
    render(<CastList campaign={campaign} state={state} />);
    const [turned, , dead] = screen.getAllByRole('listitem');
    expect(within(turned).getByText('Ally')).toBeInTheDocument();
    expect(within(turned).getByText('Double agent')).toBeInTheDocument();
    expect(within(turned).queryByText('Traitor')).not.toBeInTheDocument();
    expect(within(dead).getByText('Dead')).toBeInTheDocument();
  });

  it('says when nobody has been met', () => {
    const { campaign, state } = castCampaign();
    render(<CastList campaign={campaign} state={{ ...state, lastSeen: {} }} />);
    expect(
      screen.getByText('Nobody met yet on this road.'),
    ).toBeInTheDocument();
  });

  it('lists creditors and rivals met, their state in words (spec 020 stage 5)', () => {
    const { campaign, state } = marksCampaign('all');
    render(<CastList campaign={campaign} state={state} />);
    const section = screen.getByRole('region', {
      name: 'Debts, favours and rivals',
    });
    expect(within(section).getByText('Hesper Quill')).toBeInTheDocument();
    expect(within(section).getByText('Unpaid debt')).toBeInTheDocument();
    expect(within(section).getByText('Owes a favour')).toBeInTheDocument();
    expect(within(section).getByText('The Lantern Wolves')).toBeInTheDocument();
    expect(within(section).getByText('Ahead')).toBeInTheDocument();
    expect(within(section).queryByText(/\d/)).toBeNull();
  });

  it('says when rivals owe the company their lives, or were left in chains (rules 30)', () => {
    for (const [mark, word] of [
      [{ freed: 0 }, 'Owe the company'],
      [{ freed: 0, repaid: true as const }, 'Broken'],
      [{ lost: true as const }, 'In chains'],
    ] as const) {
      const { campaign, state } = marksCampaign('all');
      state.marks.rivals = [
        { id: 'lantern-wolves', fortune: 'fallen', arc: 0, ...mark },
      ];
      const { unmount } = render(
        <CastList campaign={campaign} state={state} />,
      );
      expect(screen.getByText(word)).toBeInTheDocument();
      unmount();
    }
  });

  it('shows no marks section without debts, favours or rivals', () => {
    const { campaign, state } = marksCampaign('injury');
    render(<CastList campaign={campaign} state={state} />);
    expect(
      screen.queryByRole('region', { name: 'Debts, favours and rivals' }),
    ).toBeNull();
  });
});
