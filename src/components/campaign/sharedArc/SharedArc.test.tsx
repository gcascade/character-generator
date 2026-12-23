import {
  endedArcCampaign,
  playedCampaign,
  relicCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { characterOf, replay } from '../../../content/campaign';
import { chronicleOf } from '../../../content/campaignChronicle';
import { questOf } from '../../../content/campaignQuest';
import { placeTitle, settingOf } from '../../../content/campaignText';
import { beatsAt } from '../../../content/campaignBeats';
import { decodeCampaignArc, encodeCampaignArc } from '../../../content/share';
import { CAMPAIGN_TEXTS } from '../../../content/data';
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
    const known = screen.queryByRole('region', {
      name: 'What the company knows',
    });
    const facts = known ? within(known).getAllByRole('listitem').length : 0;
    // Spec 020 stage 4: the adversary's people met are listed too.
    const people = screen.queryByRole('region', {
      name: 'The adversary’s people',
    });
    const met = people ? within(people).getAllByRole('listitem').length : 0;
    // Spec 020 stage 5: and the side leads still open.
    const side = screen.queryByRole('region', { name: 'Side leads' });
    const leads = side ? within(side).getAllByRole('listitem').length : 0;
    // Spec 023 stage 1: and the personal quests met.
    const personal = screen.queryByRole('region', { name: 'Personal quests' });
    const quests = personal
      ? within(personal).getAllByRole('listitem').length
      : 0;
    expect(screen.getAllByRole('listitem')).toHaveLength(
      state.trail.length + facts + met + leads + quests,
    );
  });

  it('lists what the company had learned by the end of the arc (spec 020)', () => {
    const { campaign } = endedArcCampaign();
    const state = replay(campaign);
    render(<SharedArc campaign={campaign} arc={0} onStart={() => {}} />);
    const found = state.cluesFound[0] ?? [];
    const known = screen.queryByRole('region', {
      name: 'What the company knows',
    });
    if (found.length === 0) {
      expect(known).toBeNull();
      return;
    }
    expect(within(known!).getAllByRole('listitem')).toHaveLength(found.length);
  });

  it('tells the relics met, as much as was known of them (spec 027 stage 3)', () => {
    const { campaign, state } = relicCampaign('told');
    render(
      <SharedArc campaign={campaign} arc={state.arc} onStart={() => {}} />,
    );
    const [id] = Object.keys(state.relics!);
    const { pieces } = CAMPAIGN_TEXTS.en.relics[id];
    const relics = screen.getByRole('region', { name: 'Relics' });
    expect(relics).toHaveTextContent(pieces[0]);
    expect(relics).not.toHaveTextContent(pieces[1]);
  });

  it('says when the arc is not over yet', () => {
    const { campaign } = playedCampaign(3);
    render(<SharedArc campaign={campaign} arc={0} onStart={() => {}} />);
    expect(
      screen.getByText('The tale stops here for now.'),
    ).toBeInTheDocument();
  });

  it('tells the settings of a rules-3 arc received through a link (spec 020 stage 3)', async () => {
    const { campaign: played } = endedArcCampaign('shared-sky');
    expect(played.arcs[0].rules).toBeGreaterThanOrEqual(3);
    const { campaign } = (await decodeCampaignArc(
      await encodeCampaignArc(played, 0),
    ))!;
    const state = replay(campaign);
    const settings = state.history
      .map((_, i) => settingOf(campaign, state, i, 'en'))
      .filter((line): line is string => !!line);
    expect(settings.length).toBeGreaterThan(0);
    render(<SharedArc campaign={campaign} arc={0} onStart={() => {}} />);
    // Spec 024 stage 3: a member's reaction may follow the setting in the same paragraph.
    for (const line of settings) {
      expect(
        screen.getAllByText(line, { exact: false }).length,
      ).toBeGreaterThan(0);
    }
    const reactions = state.history
      .map((_, i) => beatsAt(campaign, state, i, 'en').reaction)
      .filter((line): line is string => !!line);
    expect(reactions.length).toBeGreaterThan(0);
    for (const line of reactions)
      expect(
        screen.getAllByText(line, { exact: false }).length,
      ).toBeGreaterThan(0);
  });

  it('lists the side leads of an arc (spec 020 stage 5)', () => {
    // These seeded choices leave side leads open at the end of the arc.
    const { campaign } = endedArcCampaign('side:4');
    const quest = questOf(campaign, replay(campaign), 'en');
    render(<SharedArc campaign={campaign} arc={0} onStart={() => {}} />);
    const side = screen.getByRole('region', { name: 'Side leads' });
    expect(within(side).getAllByRole('listitem')).toHaveLength(
      quest.sideQuests.length,
    );
    expect(side.textContent).not.toMatch(/\d/);
  });
});
