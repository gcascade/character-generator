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

const ways: RenderedDecision = {
  kind: 'crossroads',
  text: 'The road forks at a weathered milestone.',
  options: [
    {
      index: 0,
      id: 'marsh',
      label: 'The Sorrowfen',
      destination: { place: { kind: 'marsh', name: 0 }, known: true },
      cost: { days: 2 },
      danger: 'high',
      modifiers: [],
      available: true,
    },
    {
      index: 1,
      id: 'town',
      label: 'Millbridge',
      destination: { place: { kind: 'town', name: 0 }, known: false },
      cost: { days: 1 },
      danger: 'low',
      modifiers: [],
      available: true,
    },
    {
      index: 2,
      id: 'camp',
      label: 'camp',
      cost: { days: 1 },
      modifiers: [],
      available: true,
    },
  ],
};

describe('DecisionPanel (spec 018)', () => {
  it('offers the ways of a crossroads: where, how long, how dangerous (stage 2)', async () => {
    const onChoose = vi.fn();
    render(<DecisionPanel decision={ways} onChoose={onChoose} />);
    expect(
      screen.getByRole('heading', { name: 'Which way?' }),
    ).toBeInTheDocument();
    const marsh = screen.getByRole('button', { name: /The Sorrowfen/ });
    expect(marsh).toHaveTextContent('Marsh — 2 days on the road');
    expect(
      screen.getByRole('button', { name: /Millbridge/ }),
    ).toHaveTextContent('Town — 1 day on the road');
    expect(screen.getByText('Dangerous')).toBeInTheDocument();
    expect(screen.getByText('Quiet')).toBeInTheDocument();
    expect(screen.getByText('Known place')).toBeInTheDocument();
    expect(screen.queryByLabelText(/why/)).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: /Make camp for a day/ }),
    );
    expect(onChoose).toHaveBeenCalledWith(2);
  });

  it('shows who acts and the chance, and explains it', async () => {
    const onChoose = vi.fn();
    render(<DecisionPanel decision={decision} onChoose={onChoose} />);
    const cross = screen.getByRole('button', { name: /Cross one by one/ });
    expect(cross).toHaveTextContent('Finesse — Mira, Athletics');
    const chance = screen.getByLabelText('50% — why?');
    expect(chance).toHaveTextContent('50%');
    await userEvent.hover(chance);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      "Mira's Athletics",
    );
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
    ).toHaveTextContent(/one by oneMira, Stealth$/);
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
