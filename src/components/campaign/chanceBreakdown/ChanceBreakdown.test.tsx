import { render, screen } from '@testing-library/react';
import React from 'react';
import type { OptionView } from '../../../types/campaign';
import ChanceBreakdown from './ChanceBreakdown';

const option: OptionView = {
  index: 0,
  id: 'climb',
  skill: 'athletics',
  actor: 'm1',
  base: 60,
  chance: 30,
  modifiers: [
    { source: 'difficulty', value: -10 },
    { source: 'wound.leg', value: -10 },
    { source: 'dire.gravelyIll', value: -10 },
    { source: 'item.item-rope', value: 5 },
    { source: 'fatigue', value: -5 },
    { source: 'passive.climber', value: 10 },
    { source: 'bond', value: 5 },
  ],
  available: true,
};

describe('ChanceBreakdown (spec 018, in words)', () => {
  it('tells the odds, the skill and every modifier without a number', () => {
    render(<ChanceBreakdown option={option} actorName="Mira" />);
    expect(screen.getByText('Odds: Risky')).toBeInTheDocument();
    expect(screen.getByText("Mira's Athletics: good")).toBeInTheDocument();
    for (const [label, word] of [
      ['Difficulty', '▼▼ hinders a lot'],
      ['Wounded leg', '▼▼ hinders a lot'],
      ['Gravely ill', '▼▼ hinders a lot'],
      ['A rope', '▲ helps'],
      ['Fatigue', '▼ hinders'],
      ['Climbing gear', '▲▲ helps a lot'],
      ['Bond', '▲ helps'],
    ]) {
      expect(screen.getByRole('region')).toHaveTextContent(`${label}${word}`);
    }
    expect(screen.getByRole('region')).not.toHaveTextContent(/\d/);
    expect(screen.queryByText(/rolled twice/)).not.toBeInTheDocument();
  });

  it("names hunger, the season, the adversary's advance and dangerous ground", () => {
    render(
      <ChanceBreakdown
        option={{
          ...option,
          modifiers: [
            { source: 'hunger', value: -10 },
            { source: 'season', value: -10 },
            { source: 'villain', value: -15 },
            { source: 'danger', value: -5 },
          ],
        }}
        actorName="Mira"
      />,
    );
    for (const label of [
      'Hunger',
      'Season',
      "The adversary's advance",
      'Dangerous ground',
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it('explains clamped chances and the cursed roll', () => {
    render(
      <ChanceBreakdown
        option={{ ...option, base: 5, chance: 10, worseOfTwo: true }}
        actorName="Mira"
      />,
    );
    expect(screen.getByText('Odds: Desperate')).toBeInTheDocument();
    expect(screen.getByText(/Nothing is ever certain/)).toBeInTheDocument();
    expect(
      screen.getByText(/rolled twice and the worse is kept/),
    ).toBeInTheDocument();
  });

  it('shows nothing for an option without a roll', () => {
    const { container } = render(
      <ChanceBreakdown
        option={{ ...option, chance: undefined }}
        actorName="Mira"
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
