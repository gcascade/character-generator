import { personalCampaign, playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import React from 'react';
import ThreadChip from './ThreadChip';

describe('ThreadChip (spec 023 stage 1)', () => {
  it('names a surfaced personal quest in words, never how far it has gone', () => {
    const { campaign, state } = personalCampaign();
    const [member, thread] = Object.entries(state.threads!).find(
      ([, t]) => t.state !== 'dormant',
    )!;
    render(<ThreadChip campaign={campaign} state={state} member={member} />);
    expect(screen.getByText(/^Personal quest: /)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\d/);
    expect(document.body.textContent).not.toContain(String(thread.progress));
  });

  it('shows nothing while the quest sleeps', () => {
    const { campaign, state } = playedCampaign(0);
    const asleep = Object.entries(state.threads ?? {}).find(
      ([, t]) => t.state === 'dormant',
    );
    const { container } = render(
      <ThreadChip
        campaign={campaign}
        state={state}
        member={asleep?.[0] ?? 'nobody'}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('says how an ended quest ended', () => {
    const { campaign, state } = personalCampaign();
    const copy = structuredClone(state);
    const [member, thread] = Object.entries(copy.threads!).find(
      ([, t]) => t.state !== 'dormant',
    )!;
    thread.state = 'resolved';
    render(<ThreadChip campaign={campaign} state={copy} member={member} />);
    expect(screen.getByText(/· Seen through$/)).toBeInTheDocument();
  });
});
