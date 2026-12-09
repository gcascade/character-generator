import { actCampaign, playedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { questOf } from '../../../content/campaignQuest';
import Trail from './Trail';

describe('Trail (spec 020)', () => {
  it('names the act and tells the quest, with no number', () => {
    const { campaign, state } = actCampaign('hunt');
    const quest = questOf(campaign, state, 'en');
    render(<Trail quest={quest} />);
    const trail = screen.getByRole('region', { name: 'The quest' });
    expect(trail).toHaveTextContent(quest.actName!);
    expect(trail).toHaveTextContent(quest.sentence);
    expect(trail.textContent).not.toMatch(/\d/);
  });

  it('moves the banner further on later acts', () => {
    const at = (act: 'lead' | 'confrontation') => {
      const { campaign, state } = actCampaign(act);
      const { container } = render(
        <Trail quest={questOf(campaign, state, 'en')} />,
      );
      // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
      const road = container.querySelector<HTMLElement>('.trail-road')!;
      return Number(road.style.getPropertyValue('--progress'));
    };
    expect(at('lead')).toBeLessThan(at('confrontation'));
  });

  it('shows nothing for an arc begun before the plot', () => {
    const { campaign, state } = playedCampaign(2);
    delete state.act;
    const { container } = render(
      <Trail quest={questOf(campaign, state, 'en')} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
