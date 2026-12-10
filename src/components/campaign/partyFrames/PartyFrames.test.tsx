import { reduceMotion } from '@Test/media/reducedMotion';
import { marksCampaign, troubledCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import PartyFrames from './PartyFrames';

describe('PartyFrames (spec 020 stage 6)', () => {
  it('frames each member in company order, with no digit', () => {
    const { campaign, state } = troubledCampaign();
    render(<PartyFrames campaign={campaign} state={state} onOpen={vi.fn()} />);
    const frames = screen.getByRole('region', { name: 'The company' });
    const buttons = within(frames).getAllByRole('button');
    expect(buttons).toHaveLength(state.order.length);
    expect(frames.textContent).not.toMatch(/\d/);
  });

  it('shows conditions as pictograms named in words', () => {
    const { campaign, state } = marksCampaign('injury');
    render(<PartyFrames campaign={campaign} state={state} onOpen={vi.fn()} />);
    expect(
      screen.getAllByRole('img', { name: 'A lasting injury' }).length,
    ).toBeGreaterThan(0);
  });

  it('opens a member', async () => {
    const { campaign, state } = troubledCampaign();
    const onOpen = vi.fn();
    render(<PartyFrames campaign={campaign} state={state} onOpen={onOpen} />);
    await userEvent.click(screen.getAllByRole('button')[1]);
    expect(onOpen).toHaveBeenCalledWith(state.order[1]);
  });

  it('shakes a member just hurt, unless motion is reduced', () => {
    const { campaign, state } = troubledCampaign();
    const [first] = state.order;
    const { container, unmount } = render(
      <PartyFrames
        campaign={campaign}
        state={state}
        onOpen={vi.fn()}
        shaking={[first]}
      />,
    );
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    expect(container.querySelectorAll('.party-frame-shake')).toHaveLength(1);
    unmount();
    reduceMotion();
    const view = render(
      <PartyFrames
        campaign={campaign}
        state={state}
        onOpen={vi.fn()}
        shaking={[first]}
      />,
    );
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    expect(view.container.querySelector('.party-frame-shake')).toBeNull();
    vi.unstubAllGlobals();
  });
});
