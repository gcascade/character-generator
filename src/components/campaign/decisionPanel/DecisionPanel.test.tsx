import { vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import {
  bossCampaign,
  clueCampaign,
  favourCampaign,
  noReturnCampaign,
  recruitCampaign,
  shopCampaign,
  studyCampaign,
  townCampaign,
  vigilCampaign,
} from '../../../../test/stubs/Campaign.stubs';
import { CAMPAIGN_TEXTS } from '../../../content/data';
import { townDecision, townOf } from '../../../content/campaign';
import {
  renderDecision,
  type RenderedDecision,
} from '../../../content/campaignText';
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
    // Stage 6: days and danger in words, no digit on a card.
    const marsh = screen.getByRole('button', { name: /The Sorrowfen/ });
    expect(marsh).toHaveTextContent('Marsh');
    expect(marsh).toHaveTextContent('two days · a dangerous place');
    expect(marsh).toHaveTextContent('Known place');
    const town = screen.getByRole('button', { name: /Millbridge/ });
    expect(town).toHaveTextContent('one day · calm');
    expect(town).not.toHaveTextContent('Known place');
    expect(screen.getByRole('list')).not.toHaveTextContent(/\d/);
    expect(marsh).toHaveAttribute('aria-keyshortcuts', '1');
    expect(screen.queryByLabelText(/why/)).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: /Make camp for a day/ }),
    );
    expect(onChoose).toHaveBeenCalledWith(2);
  });

  it('shows who acts, and nothing about the odds (maintainer feedback)', async () => {
    const onChoose = vi.fn();
    render(<DecisionPanel decision={decision} onChoose={onChoose} />);
    const cross = screen.getByRole('button', { name: /Cross one by one/ });
    expect(cross).toHaveTextContent('Mira leads');
    expect(cross).toHaveTextContent('Finesse');
    expect(cross).toHaveTextContent('Athletics');
    const list = screen.getByRole('list');
    expect(list).not.toHaveTextContent(/%|\d|Uncertain|Risky/);
    expect(screen.queryByLabelText(/why/)).not.toBeInTheDocument();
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
    ).toHaveTextContent(/^Mira leadsCross one by oneStealth$/);
  });

  it('disables what the company cannot do, with the reason', () => {
    render(<DecisionPanel decision={decision} onChoose={vi.fn()} />);
    const pay = screen.getByRole('button', { name: /Pay the ferryman/ });
    expect(pay).toBeDisabled();
    expect(pay).toHaveTextContent('Not enough gold');
    // A shut card has no key; the open ones are numbered in order.
    expect(pay).not.toHaveAttribute('aria-keyshortcuts');
    expect(
      screen.getByRole('button', { name: /Cross one by one/ }),
    ).toHaveAttribute('aria-keyshortcuts', '1');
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
    // Spec 026: it asks once more, and one can still go back.
    expect(onChoose).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Not yet' }));
    expect(
      screen.getByRole('button', { name: 'Set out again' }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire the company' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire for good' }),
    );
    expect(onChoose).toHaveBeenCalledWith(1);
  });

  it('only offers to end, and says why, when no story is left (spec 028)', async () => {
    const onChoose = vi.fn();
    render(
      <DecisionPanel
        decision={{
          kind: 'arcEnd',
          text: '',
          options: ['retire'].map((id) => ({
            index: 1,
            id,
            label: id,
            modifiers: [],
            available: true,
          })),
        }}
        onChoose={onChoose}
      />,
    );
    expect(screen.getByText(/More stories are being written/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Set out again' })).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire the company' }),
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Retire for good' }),
    );
    expect(onChoose).toHaveBeenCalledWith(1);
  });

  it('offers the last road apart, and asks before taking it (spec 029)', async () => {
    const onChoose = vi.fn();
    render(
      <DecisionPanel
        decision={{
          kind: 'arcEnd',
          text: '',
          options: ['next', 'retire', 'last'].map((id, index) => ({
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
    const last = 'Go and see who writes the letters';
    await userEvent.click(screen.getByRole('button', { name: last }));
    expect(onChoose).not.toHaveBeenCalled();
    expect(screen.getByText(/the campaign is over/)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Not yet' }));
    expect(
      screen.getByRole('button', { name: 'Set out again' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: last }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Take the last road' }),
    );
    expect(onChoose).toHaveBeenCalledWith(2);
  });

  it("lists the town's own buildings, then the way out (stage 3)", async () => {
    const { campaign, state } = townCampaign(3);
    const onChoose = vi.fn();
    render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={onChoose}
      />,
    );
    expect(
      screen.getByRole('heading', { name: 'Where does the company go?' }),
    ).toBeInTheDocument();
    // Oakhaven is a village with a tavern and a shrine: no merchant, no temple.
    expect(townOf(state.place).buildings).toEqual(['tavern', 'shrine']);
    expect(screen.getByRole('button', { name: /Tavern/ })).toHaveTextContent(
      "A night's rest and rumours",
    );
    expect(screen.getByRole('button', { name: /Shrine/ })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Merchant/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Temple/ }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Leave the town' }),
    );
    // After the buildings, one errand per member (stage 4), then the way out.
    expect(onChoose).toHaveBeenCalledWith(state.pending!.options.length - 1);
  });

  it('marks a building where something waits with a "!" (maintainer feedback)', () => {
    const { campaign, state } = townCampaign(3);
    render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={vi.fn()}
        waiting={new Set(['shrine'])}
      />,
    );
    expect(screen.getByRole('button', { name: /Shrine/ })).toHaveTextContent(
      /!\s*Something is happening here/,
    );
    expect(
      screen.getByRole('button', { name: /Tavern/ }),
    ).not.toHaveTextContent('Something is happening here');
  });

  it('asks a capital’s visitors which district to walk to, then lists its buildings (spec 021 stage 6)', async () => {
    const { campaign, state } = townCampaign(17, true);
    const onChoose = vi.fn();
    const { rerender } = render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={onChoose}
      />,
    );
    expect(screen.getByText('Choose a district')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Tavern/ }),
    ).not.toBeInTheDocument();
    const market = state.pending!.options.find((o) => o.district === 'market')!;
    await userEvent.click(
      screen.getByRole('button', { name: 'Walk to Market quarter' }),
    );
    expect(onChoose).toHaveBeenCalledWith(market.index);
    // Inside a district: its buildings, then the other districts under their own heading.
    state.town!.district = 'market';
    state.pending = townDecision(state, campaign);
    rerender(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={onChoose}
      />,
    );
    expect(screen.getByText('Districts')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Walk to Market quarter' }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Walk to Harbour' }),
    ).toBeInTheDocument();
  });

  it('lists the services of a building with their prices and reasons', async () => {
    const { campaign, state } = shopCampaign('merchant');
    const onChoose = vi.fn();
    const rendered = renderDecision(state, campaign, 'en')!;
    render(<DecisionPanel decision={rendered} onChoose={onChoose} />);
    expect(
      screen.getByRole('heading', { name: 'What does the company do here?' }),
    ).toBeInTheDocument();
    const food = screen.getByRole('button', { name: /Food for the road/ });
    expect(food).toHaveTextContent('5 rations');
    const supplies = rendered.options.find((o) => o.service === 'supplies')!;
    expect(
      screen.getAllByText(`${supplies.price} gold`).length,
    ).toBeGreaterThan(0);
    const buy = rendered.options.find((o) => o.service === 'buy')!;
    if (buy.available) {
      expect(
        screen.getAllByText(new RegExp(`${buy.memberName} will carry it`))
          .length,
      ).toBeGreaterThan(0);
    }
    expect(
      screen.getByRole('button', { name: /Sell a sword/i }),
    ).toHaveTextContent(/From /);
    await userEvent.click(
      screen.getByRole('button', { name: 'Back to the town' }),
    );
    expect(onChoose).toHaveBeenCalledWith(rendered.options.at(-1)!.index);
  });

  it('turns an outlawed company away from the temple, and names the cure', () => {
    const { campaign, state } = shopCampaign('temple');
    render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={vi.fn()}
      />,
    );
    const cures = screen.getAllByRole('button', { name: /Treat:/ });
    expect(cures.length).toBeGreaterThan(0);
    for (const cure of cures) {
      expect(cure).toBeDisabled();
      expect(cure).toHaveTextContent('The temple turns outlaws away');
    }
  });

  it('tells how shaken a boss is, in words (stage 4)', () => {
    const { campaign, state } = bossCampaign('boss-troll');
    render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={() => {}}
      />,
    );
    expect(screen.getByText('The enemy stands firm')).toBeInTheDocument();
  });

  it('asks whether to welcome a newcomer (stage 4)', async () => {
    const { campaign, state } = recruitCampaign();
    const onChoose = vi.fn();
    const name = campaign.arcs[0].recruits![0].character.firstName;
    render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={onChoose}
      />,
    );
    await userEvent.click(
      screen.getByRole('button', { name: `Welcome ${name}` }),
    );
    expect(onChoose).toHaveBeenCalledWith(0);
  });

  it('offers an errand to each member in town (stage 4)', async () => {
    const { campaign, state } = townCampaign();
    const onChoose = vi.fn();
    render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={onChoose}
      />,
    );
    await userEvent.click(
      screen.getByRole('button', { name: /Korvus goes off alone/ }),
    );
    const errand = state.pending!.options.find(
      (o) => o.service === 'errand' && o.member === 'm1',
    )!;
    expect(onChoose).toHaveBeenCalledWith(errand.index);
  });

  it('shows a clashing option like any other (no warning before choosing)', () => {
    const shown = (clashes?: ('lawful' | 'good')[]) => {
      const { container, unmount } = render(
        <DecisionPanel
          decision={{
            ...decision,
            options: decision.options.map((o) => ({
              ...o,
              ...(clashes && { clashes }),
            })),
          }}
          onChoose={() => {}}
        />,
      );
      const html = container.innerHTML;
      unmount();
      return html;
    };
    expect(shown(['lawful', 'good'])).toBe(shown());
  });

  it('offers the watch to each free member, with no odds (spec 020)', () => {
    const { campaign, state } = vigilCampaign('watch');
    render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={() => {}}
      />,
    );
    expect(
      screen.getByRole('heading', { name: 'The watch' }),
    ).toBeInTheDocument();
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(state.pending!.options.length);
    for (const button of buttons) {
      expect(button).toHaveTextContent('Perception');
      expect(button.textContent).not.toMatch(/\d|%/);
    }
  });

  it('offers the camp actions before dawn (spec 020)', async () => {
    const onChoose = vi.fn();
    const { campaign, state } = vigilCampaign('camp');
    render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={onChoose}
      />,
    );
    expect(
      screen.getByRole('heading', { name: 'Before dawn' }),
    ).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: /Mend the gear/ }),
    );
    expect(onChoose).toHaveBeenCalledWith(1);
  });

  it('asks at the point of no return: strike or prepare, the cost in words (spec 020 stage 2)', async () => {
    const onChoose = vi.fn();
    const { campaign, state } = noReturnCampaign();
    render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={onChoose}
      />,
    );
    expect(
      screen.getByRole('heading', { name: 'The point of no return' }),
    ).toBeInTheDocument();
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
    for (const button of buttons)
      expect(button.textContent).not.toMatch(/\d|%/);
    await userEvent.click(screen.getByRole('button', { name: /Take time/ }));
    expect(onChoose).toHaveBeenCalledWith(1);
  });

  it('closes the preparation once the company has waited enough', () => {
    // A drawn arc (rules before spec 021) caps the preparation; paced arcs leave it to the scheme.
    const { campaign, state } = noReturnCampaign(2, 5);
    render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: /Take time/ })).toBeDisabled();
    expect(
      screen.getByText('The company has waited long enough'),
    ).toBeInTheDocument();
  });

  it('shows a confrontation the same way, whatever the company knows (FR-012)', () => {
    const shape = (found: 'all' | 'none') => {
      const { campaign, state } = clueCampaign(found);
      const { container, unmount } = render(
        <DecisionPanel
          decision={renderDecision(state, campaign, 'en')!}
          onChoose={() => {}}
        />,
      );
      const buttons = screen.getAllByRole('button');
      const result = {
        count: buttons.length,
        classes: buttons.map((b) => b.className),
        styles: buttons.map((b) => b.getAttribute('style')),
        labels: buttons.map((b) => b.textContent),
        html: container.innerHTML,
        campaign,
      };
      unmount();
      return result;
    };
    const blind = shape('none');
    const wise = shape('all');
    expect(wise.count).toBe(blind.count);
    expect(wise.classes).toEqual(blind.classes);
    expect(wise.styles).toEqual(blind.styles);
    // No fact learned ever shows on a card.
    for (const clue of Object.values(CAMPAIGN_TEXTS.en.clues)) {
      const fact = clue.found.split(/[,:;.]/)[0];
      expect(wise.html).not.toContain(fact);
    }
  });

  it('shows a hard scene the same way, whether a favour can be called in or not (spec 020 stage 5)', () => {
    const shape = (owed: boolean) => {
      const { campaign, state } = favourCampaign(owed);
      const decision = renderDecision(state, campaign, 'en')!;
      const { unmount } = render(
        <DecisionPanel decision={decision} onChoose={() => {}} />,
      );
      const buttons = screen.getAllByRole('button');
      const result = {
        count: buttons.length,
        classes: buttons.map((b) => b.className),
        styles: buttons.map((b) => b.getAttribute('style')),
        labels: decision.options.map((o) => o.label),
      };
      unmount();
      return result;
    };
    const alone = shape(false);
    const helped = shape(true);
    expect(helped.count).toBe(alone.count);
    expect(helped.classes).toEqual(alone.classes);
    expect(helped.styles).toEqual(alone.styles);
    // The favour takes an ordinary option's place: one label differs, nothing else.
    expect(
      helped.labels.filter((label, i) => label !== alone.labels[i]),
    ).toHaveLength(1);
  });

  it('offers to study a clue at the camp (spec 020 stage 2)', async () => {
    const onChoose = vi.fn();
    const { campaign, state } = studyCampaign();
    render(
      <DecisionPanel
        decision={renderDecision(state, campaign, 'en')!}
        onChoose={onChoose}
      />,
    );
    await userEvent.click(
      screen.getByRole('button', { name: /Go over what has been learned/ }),
    );
    expect(onChoose).toHaveBeenCalledWith(2);
  });
});
