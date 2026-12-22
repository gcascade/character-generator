import {
  leavingCampaign,
  hungryCampaign,
  playedCampaign,
  retireThrough,
  shopCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import { step } from '../../../content/campaign';
import { epilogueOf } from '../../../content/campaignEpilogue';
import {
  exitOf,
  leavingLine,
  renderEntry,
  settingOf,
} from '../../../content/campaignText';
import Journal from './Journal';

describe('Journal (spec 018)', () => {
  it("keeps the arc's entries, newest last", () => {
    const { campaign, state } = playedCampaign(3);
    render(<Journal campaign={campaign} state={state} />);
    const items = within(
      screen.getByRole('list', { name: 'What happened' }),
    ).getAllByRole('listitem');
    expect(items).toHaveLength(state.log.length);
    expect(items.at(-1)).toHaveTextContent(
      renderEntry(state.log.at(-1)!, state, campaign, 'en'),
    );
  });

  it('tells the roads taken and what the narrator said (stage 2)', () => {
    const { campaign, state } = hungryCampaign();
    state.log.push({
      kind: 'crossroads',
      chosen: 0,
      option: 'marsh',
      place: { kind: 'marsh', name: 0 },
      outcome: 'auto',
      effects: [],
      index: state.index,
    });
    render(<Journal campaign={campaign} state={state} />);
    expect(
      screen.getByText('The company sets off for the Sorrowfen.'),
    ).toBeInTheDocument();
    const hungry = state.log.find((e) => e.announce === 'hungry')!;
    expect(
      screen.getByText(renderEntry(hungry, state, campaign, 'en')),
    ).toBeInTheDocument();
  });

  it('tells what became of everyone once the campaign is over (stage 5)', () => {
    const played = playedCampaign(3);
    const { campaign, state } = retireThrough(played.campaign, played.state);
    render(<Journal campaign={campaign} state={state} />);
    const section = screen.getByRole('region', { name: 'What became of them' });
    for (const epilogue of epilogueOf(campaign, state, 'en')) {
      expect(section).toHaveTextContent(epilogue.parts.join(' '));
    }
    expect(epilogueOf(campaign, state, 'en')).toHaveLength(state.order.length);
  });

  it('says when nothing happened yet', () => {
    const { campaign, state } = playedCampaign(0);
    render(<Journal campaign={campaign} state={state} />);
    expect(
      screen.getByText('Nothing written yet in this arc.'),
    ).toBeInTheDocument();
  });

  it('tells what the company bought in town (stage 3)', () => {
    const { campaign, state } = shopCampaign('merchant');
    const food = state.pending!.options.find((o) => o.service === 'supplies')!;
    const after = step(state, campaign, food.index);
    const bought = after.log.at(-1)!;
    expect(bought.kind).toBe('service');
    render(<Journal campaign={campaign} state={after} />);
    expect(
      screen.getByText(renderEntry(bought, after, campaign, 'en')),
    ).toHaveTextContent(/\w/);
  });

  it('tells each scene’s setting, exit and leaving (spec 020 stage 3)', () => {
    const { campaign, state } = leavingCampaign('failure');
    render(<Journal campaign={campaign} state={state} />);
    const list = screen.getByRole('list', { name: 'What happened' });
    const at = state.history.findLastIndex((e) => e.kind !== 'announcement');
    expect(list).toHaveTextContent(exitOf(state, campaign, at, 'en')!);
    expect(list).toHaveTextContent(leavingLine(campaign, state, at, 'en')!);
    const settings = state.history
      .map((_, i) => settingOf(campaign, state, i, 'en'))
      .filter((line, i) => line && state.log.includes(state.history[i]));
    for (const line of settings) expect(list).toHaveTextContent(line!);
  });
});
