import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import type { RenderedDecision } from '../../../content/campaignText';
import DecisionPanel from './DecisionPanel';

const decision: RenderedDecision = {
  kind: 'situation',
  text: 'A bridge sways over the gorge.',
  options: [
    {
      index: 0,
      id: 'cross',
      label: 'Cross one by one',
      approach: 'finesse',
      skill: 'athletics',
      actor: 'm1',
      actorName: 'Mira',
      base: 50,
      chance: 50,
      modifiers: [],
      available: true,
    },
    {
      index: 1,
      id: 'pay',
      label: 'Pay the ferryman',
      approach: 'give',
      modifiers: [],
      available: false,
      reason: 'gold',
    },
  ],
};

describe('DecisionPanel (spec 018)', () => {
  it('shows who acts and the chance, and explains it', async () => {
    const onChoose = vi.fn();
    render(<DecisionPanel decision={decision} onChoose={onChoose} />);
    const cross = screen.getByRole('button', { name: /Cross one by one/ });
    expect(cross).toHaveTextContent('Finesse — Mira, Athletics, 50%');
    await userEvent.click(screen.getByRole('button', { name: 'Why 50%?' }));
    expect(screen.getByText("Mira's Athletics")).toBeInTheDocument();
    await userEvent.click(cross);
    expect(onChoose).toHaveBeenCalledWith(0);
  });

  it('does not repeat an approach named like its skill', () => {
    const [cross] = decision.options;
    render(
      <DecisionPanel
        decision={{
          ...decision,
          options: [{ ...cross, approach: 'stealth', skill: 'stealth' }],
        }}
        onChoose={vi.fn()}
      />,
    );
    expect(
      screen.getByRole('button', { name: /Cross one by one/ }),
    ).toHaveTextContent(/one by oneMira, Stealth, 50%/);
  });

  it('disables what the company cannot do, with the reason', () => {
    render(<DecisionPanel decision={decision} onChoose={vi.fn()} />);
    const pay = screen.getByRole('button', { name: /Pay the ferryman/ });
    expect(pay).toBeDisabled();
    expect(pay).toHaveTextContent('Not enough gold');
  });

  it('waits while the scene is told', () => {
    render(<DecisionPanel decision={decision} onChoose={vi.fn()} disabled />);
    expect(
      screen.getByRole('button', { name: /Cross one by one/ }),
    ).toBeDisabled();
  });

  it('offers the next arc or retirement at an arc end', async () => {
    const onChoose = vi.fn();
    render(
      <DecisionPanel
        decision={{
          kind: 'arcEnd',
          text: '',
          options: ['next', 'retire'].map((id, index) => ({
            index,
            id,
            label: id,
            modifiers: [],
            available: true,
          })),
        }}
        onChoose={onChoose}
      />,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire the company' }),
    );
    expect(onChoose).toHaveBeenCalledWith(1);
    expect(
      screen.getByRole('button', { name: 'Set out again' }),
    ).toBeInTheDocument();
  });
});
