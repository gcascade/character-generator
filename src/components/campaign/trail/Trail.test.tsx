import {
  actCampaign,
  clueCampaign,
  playedCampaign,
} from '@Test/stubs/Campaign.stubs';
import { reduceMotion } from '@Test/media/reducedMotion';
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

  it('sets a seal on the road for each clue found, and says no count (stage 2)', () => {
    const seals = (found: 'all' | 'none' | number) => {
      const { campaign, state } = clueCampaign(found);
      const quest = questOf(campaign, state, 'en');
      const { container, unmount } = render(<Trail quest={quest} />);
      const trail = screen.getByRole('region', { name: 'The quest' });
      expect(trail.textContent).not.toMatch(/\d/);
      // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
      const count = container.querySelectorAll('.trail-seal').length;
      unmount();
      return { count, clues: quest.clues.length };
    };
    expect(seals('none').count).toBe(0);
    expect(seals(1).count).toBe(1);
    const all = seals('all');
    expect(all.count).toBe(all.clues);
  });

  it('names the lair after the adversary (stage 6)', () => {
    const { campaign, state } = actCampaign('hunt');
    const quest = questOf(campaign, state, 'en');
    render(<Trail quest={quest} />);
    expect(screen.getByTitle("The adversary's lair")).toHaveTextContent(
      quest.adversary.name,
    );
  });

  it('drops a seal just found, unless motion is reduced (stage 6)', () => {
    const { campaign, state } = clueCampaign(1);
    const quest = questOf(campaign, state, 'en');
    const kind = quest.clues.find((c) => c.found)!.kind;
    const { container, unmount } = render(
      <Trail quest={quest} fresh={[kind]} />,
    );
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    expect(container.querySelector('.trail-seal-new')).toBeInTheDocument();
    unmount();
    reduceMotion();
    const view = render(<Trail quest={quest} fresh={[kind]} />);
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    expect(view.container.querySelector('.trail-seal-new')).toBeNull();
    vi.unstubAllGlobals();
  });
});
