import {
  hungryCampaign,
  playedCampaign,
  shopCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { retire, step } from '../../../content/campaign';
import { epilogueOf } from '../../../content/campaignEpilogue';
import { renderEntry } from '../../../content/campaignText';
import Journal from './Journal';

describe('Journal (spec 018)', () => {
  it("keeps the arc's entries, folded, newest last", async () => {
    const { campaign, state } = playedCampaign(3);
    render(<Journal campaign={campaign} state={state} />);
    const toggle = screen.getByRole('button', { name: 'Journal' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(state.log.length);
    expect(items.at(-1)).toHaveTextContent(
      renderEntry(state.log.at(-1)!, state, campaign, 'en'),
    );
  });

  it('tells the roads taken and what the narrator said (stage 2)', async () => {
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
    await userEvent.click(screen.getByRole('button', { name: 'Journal' }));
    expect(
      screen.getByText('The company sets off for the Sorrowfen.'),
    ).toBeInTheDocument();
    const hungry = state.log.find((e) => e.announce === 'hungry')!;
    expect(
      screen.getByText(renderEntry(hungry, state, campaign, 'en')),
    ).toBeInTheDocument();
  });

  it('tells what became of everyone once the campaign is over (stage 5)', async () => {
    const played = playedCampaign(3);
    const { campaign, state } = retire(played.campaign, played.state);
    render(<Journal campaign={campaign} state={state} />);
    await userEvent.click(screen.getByRole('button', { name: 'Journal' }));
    const section = screen.getByRole('region', { name: 'What became of them' });
    for (const epilogue of epilogueOf(campaign, state, 'en')) {
      expect(section).toHaveTextContent(epilogue.parts.join(' '));
    }
    expect(epilogueOf(campaign, state, 'en')).toHaveLength(state.order.length);
  });

  it('says when nothing happened yet', async () => {
    const { campaign, state } = playedCampaign(0);
    render(<Journal campaign={campaign} state={state} />);
    await userEvent.click(screen.getByRole('button', { name: 'Journal' }));
    expect(
      screen.getByText('Nothing written yet in this arc.'),
    ).toBeInTheDocument();
  });

  it('tells what the company bought in town (stage 3)', async () => {
    const { campaign, state } = shopCampaign('merchant');
    const food = state.pending!.options.find((o) => o.service === 'supplies')!;
    const after = step(state, campaign, food.index);
    const bought = after.log.at(-1)!;
    expect(bought.kind).toBe('service');
    render(<Journal campaign={campaign} state={after} />);
    await userEvent.click(screen.getByRole('button', { name: 'Journal' }));
    expect(
      screen.getByText(renderEntry(bought, after, campaign, 'en')),
    ).toHaveTextContent(/\w/);
  });
});
