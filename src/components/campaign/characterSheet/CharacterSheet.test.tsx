import {
  marksCampaign,
  relicCampaign,
  splitCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { CAMPAIGN_TEXTS } from '../../../content/data';
import CharacterSheet from './CharacterSheet';

describe('CharacterSheet (spec 020 stage 6)', () => {
  it('shows exact skills, the bag as slots and marks in words', () => {
    const { campaign, state } = marksCampaign('injury');
    const [first] = state.order;
    render(
      <CharacterSheet
        campaign={campaign}
        state={state}
        member={first}
        onClose={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );
    const sheet = screen.getByRole('dialog');
    expect(
      within(sheet).getByRole('region', { name: 'Skills' }),
    ).toHaveTextContent(String(state.members[first].skills.values.melee));
    const bag = within(sheet).getByRole('region', { name: 'Bag' });
    expect(within(bag).getAllByRole('listitem').length).toBeGreaterThanOrEqual(
      state.members[first].items.length,
    );
    expect(
      within(sheet).getByRole('region', { name: 'Bonds and marks' }),
    ).toHaveTextContent(CAMPAIGN_TEXTS.en.injuries.limp!.name);
  });

  it('tells in the bag what is known of a relic, and only that (spec 027 stage 3)', async () => {
    const { campaign, state } = relicCampaign('told');
    const [id] = Object.keys(state.relics!);
    const who = state.order.find((m) => state.members[m].items.includes(id))!;
    render(
      <CharacterSheet
        campaign={campaign}
        state={state}
        member={who}
        onClose={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );
    const texts = CAMPAIGN_TEXTS.en.relics[id];
    const bag = screen.getByRole('region', { name: 'Bag' });
    await userEvent.hover(within(bag).getByText(new RegExp(texts.a, 'i')));
    const hint = await screen.findByRole('tooltip');
    expect(hint).toHaveTextContent(texts.look);
    expect(hint).toHaveTextContent(texts.pieces[0]);
    expect(hint).not.toHaveTextContent(texts.pieces[1]);
    expect(hint.textContent).not.toMatch(/\d/);
  });

  it('never tells discontent nor tolerance', () => {
    const { campaign, state } = splitCampaign();
    const [first] = state.order;
    const sheet = (discontent: number, tolerance: number) => {
      const copy = structuredClone(state);
      copy.members[first].discontent = discontent;
      copy.members[first].tolerance = tolerance;
      const view = render(
        <CharacterSheet
          campaign={campaign}
          state={copy}
          member={first}
          onClose={vi.fn()}
          onSwitch={vi.fn()}
        />,
      );
      const html = screen.getByRole('dialog').innerHTML;
      view.unmount();
      return html;
    };
    expect(sheet(0, 9)).toBe(sheet(8, 4));
  });

  it('switches members and closes with Escape', async () => {
    const { campaign, state } = marksCampaign('injury');
    const [first, second] = state.order;
    const onSwitch = vi.fn();
    const onClose = vi.fn();
    render(
      <CharacterSheet
        campaign={campaign}
        state={state}
        member={first}
        onClose={onClose}
        onSwitch={onSwitch}
      />,
    );
    const name = campaign.company.find((c) => c.id === second)!.character
      .firstName;
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name,
        pressed: false,
      }),
    );
    expect(onSwitch).toHaveBeenCalledWith(second);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('is closed without a member', () => {
    const { campaign, state } = marksCampaign('injury');
    render(
      <CharacterSheet
        campaign={campaign}
        state={state}
        onClose={vi.fn()}
        onSwitch={vi.fn()}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
