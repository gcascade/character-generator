import {
  clueCampaign,
  favourCampaign,
  playedCampaign,
  talkCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { characterOf } from '../../../content/campaign';
import { renderDecision } from '../../../content/campaignText';
import type { Campaign, CampaignState } from '../../../types/campaign';
import ChoiceCards from './ChoiceCards';

const cards = (campaign: Campaign, state: CampaignState) => {
  const decision = renderDecision(state, campaign, 'en')!;
  const view = render(
    <ChoiceCards
      kind="situation"
      options={decision.options}
      onChoose={vi.fn()}
      characterOf={(m) => characterOf(campaign, m)}
    />,
  );
  const buttons = screen.getAllByRole('button');
  const shape = {
    count: buttons.length,
    classes: buttons.map((b) => b.className),
    styles: buttons.map((b) => b.getAttribute('style')),
    keys: buttons.map((b) => b.getAttribute('aria-keyshortcuts')),
    text: screen.getByRole('list').textContent ?? '',
  };
  view.unmount();
  return shape;
};

describe('ChoiceCards (spec 020 stage 6)', () => {
  it('shows who leads, and nothing about the odds', () => {
    const { campaign, state } = playedCampaign(0);
    const { text, count } = cards(campaign, state);
    expect(count).toBe(state.pending!.options.length);
    expect(text).toMatch(/leads/);
    expect(text).not.toMatch(/\d|%|chance|risk/i);
  });

  it('looks the same whatever the company knows (FR-012)', () => {
    const blind = clueCampaign('none');
    const wise = clueCampaign('all');
    const a = cards(blind.campaign, blind.state);
    const b = cards(wise.campaign, wise.state);
    expect(b.count).toBe(a.count);
    expect(b.classes).toEqual(a.classes);
    expect(b.styles).toEqual(a.styles);
    expect(b.keys).toEqual(a.keys);
  });

  it('looks the same with a favour owed or not', () => {
    const alone = favourCampaign(false);
    const helped = favourCampaign(true);
    const a = cards(alone.campaign, alone.state);
    const b = cards(helped.campaign, helped.state);
    expect(b.count).toBe(a.count);
    expect(b.classes).toEqual(a.classes);
    expect(b.styles).toEqual(a.styles);
  });

  it('chooses a card', async () => {
    const { campaign, state } = playedCampaign(0);
    const decision = renderDecision(state, campaign, 'en')!;
    const onChoose = vi.fn();
    render(
      <ChoiceCards
        kind="situation"
        options={decision.options}
        onChoose={onChoose}
      />,
    );
    const open = decision.options.filter((o) => o.available);
    await userEvent.click(
      screen.getByRole('button', { name: new RegExp(open[0].label) }),
    );
    expect(onChoose).toHaveBeenCalledWith(open[0].index);
  });

  it('shows a conversation’s replies with the kind of reply, quoted (spec 022 stage 2)', () => {
    const { campaign, state } = talkCampaign('talk-hermit', 'open', 0);
    const decision = renderDecision(state, campaign, 'en')!;
    render(
      <ChoiceCards
        kind="situation"
        options={decision.options}
        onChoose={vi.fn()}
        characterOf={(m) => characterOf(campaign, m)}
      />,
    );
    expect(screen.getByText('Flatter')).toBeVisible();
    expect(screen.getByText('Threaten')).toBeVisible();
    expect(screen.getByText('Leave')).toBeVisible();
    expect(screen.getAllByRole('button')).toHaveLength(4);
    expect(screen.getByRole('list').textContent).not.toMatch(/\d+ ?%/);
  });
});
