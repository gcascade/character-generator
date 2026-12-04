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

describe('ChanceBreakdown (spec 018)', () => {
  it('lists the skill and every modifier', () => {
    render(<ChanceBreakdown option={option} actorName="Mira" />);
    expect(
      screen.getByText('Chance of success or better: 30%'),
    ).toBeInTheDocument();
    expect(screen.getByText("Mira's Athletics")).toBeInTheDocument();
    for (const [label, value] of [
      ['Difficulty', '-10'],
      ['Wounded leg', '-10'],
      ['Gravely ill', '-10'],
      ['A rope', '+5'],
      ['Fatigue', '-5'],
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.getByRole('region')).toHaveTextContent(`${label}${value}`);
    }
    expect(screen.queryByText(/rolled twice/)).not.toBeInTheDocument();
  });

  it("lists hunger, the season and the adversary's advance (stage 2)", () => {
    render(
      <ChanceBreakdown
        option={{
          ...option,
          modifiers: [
            { source: 'hunger', value: -10 },
            { source: 'season', value: -10 },
            { source: 'villain', value: -15 },
          ],
        }}
        actorName="Mira"
      />,
    );
    for (const [label, value] of [
      ['Hunger', '-10'],
      ['Season', '-10'],
      ["The adversary's advance", '-15'],
    ]) {
      expect(screen.getByRole('region')).toHaveTextContent(`${label}${value}`);
    }
  });

  it('explains clamped chances and the cursed roll', () => {
    render(
      <ChanceBreakdown
        option={{ ...option, base: 5, chance: 10, worseOfTwo: true }}
        actorName="Mira"
      />,
    );
    expect(screen.getByText(/Always between 10% and 90%/)).toBeInTheDocument();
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

  it('names passives and bonds (stage 4)', () => {
    render(<ChanceBreakdown option={option} actorName="Mira" />);
    expect(screen.getByText('Climbing gear')).toBeInTheDocument();
    expect(screen.getByText('Bond')).toBeInTheDocument();
  });
});
