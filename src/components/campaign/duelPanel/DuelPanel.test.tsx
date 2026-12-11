import { render, screen } from '@testing-library/react';
import React from 'react';
import DuelPanel from './DuelPanel';

describe('DuelPanel (spec 021 stage 2)', () => {
  it('tells the fight in words, with no number', () => {
    render(
      <DuelPanel
        words={{ foe: 'falters', company: 'strained' }}
        action="reinforce"
      />,
    );
    expect(screen.getByText('The adversary falters')).toBeInTheDocument();
    expect(screen.getByText('The company is strained')).toBeInTheDocument();
    expect(
      screen.getByText(/Reinforcements join the fight/),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\d/);
  });

  it('shows a chase instead of the last move', () => {
    render(
      <DuelPanel
        words={{ foe: 'wavers', company: 'holds' }}
        action="flee"
        chase
      />,
    );
    expect(screen.getByText(/A chase/)).toBeInTheDocument();
    expect(screen.queryByText(/tries to flee/)).not.toBeInTheDocument();
  });

  it('announces changes politely', () => {
    const { container } = render(
      <DuelPanel words={{ foe: 'holds', company: 'holds' }} />,
    );
    expect(container.querySelector('[aria-live="polite"]')).not.toBeNull();
  });
});
