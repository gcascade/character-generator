import {
  bossCampaign,
  hungryCampaign,
  livingTownCampaign,
  marksCampaign,
  splitCampaign,
  townCampaign,
  troubledCampaign,
} from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import DecisionPanel from '../decisionPanel/DecisionPanel';
import { companyNameOf, renderDecision } from '../../../content/campaignText';
import CompanySheet from './CompanySheet';

describe('CompanySheet (spec 018)', () => {
  it("shows each member's state, items, and the company's means", () => {
    const { campaign, state } = troubledCampaign();
    render(<CompanySheet campaign={campaign} state={state} />);
    const sheet = screen.getByRole('region', { name: 'The company' });
    expect(within(sheet).getByText(`${state.gold} gold`)).toBeInTheDocument();
    expect(within(sheet).getByText('Outlawed')).toBeInTheDocument();
    const korvus = within(sheet).getByRole('listitem', { name: 'Korvus' });
    for (const chip of ['Gravely ill', 'Wounded arm', 'Tired (1)']) {
      expect(within(korvus).getByText(chip)).toBeInTheDocument();
    }
    expect(within(korvus).getByText(/Ready/)).toBeInTheDocument();
    expect(
      within(sheet).getByRole('listitem', { name: 'Eira' }),
    ).toBeInTheDocument();
  });

  it('shows rations as days of food, and who is hungry', () => {
    const { campaign, state } = hungryCampaign();
    render(<CompanySheet campaign={campaign} state={state} />);
    const sheet = screen.getByRole('region', { name: 'The company' });
    expect(within(sheet).getByText('0 rations (0 days)')).toBeInTheDocument();
    const korvus = within(sheet).getByRole('listitem', { name: 'Korvus' });
    expect(within(korvus).getByText('Hunger (3)')).toBeInTheDocument();
    expect(within(korvus).getByText('Tired (2)')).toBeInTheDocument();
  });

  it('shows a revealed secret and the fallen', () => {
    const { campaign, state } = troubledCampaign();
    state.revealed = ['m2'];
    state.members.m3.status = 'dead';
    render(<CompanySheet campaign={campaign} state={state} />);
    const eryndor = screen.getByRole('listitem', { name: 'Eryndor' });
    expect(within(eryndor).getByText('Secret revealed')).toBeInTheDocument();
    expect(
      within(screen.getByRole('listitem', { name: 'Eira' })).getByText(/Dead/),
    ).toBeInTheDocument();
  });

  it('folds and unfolds', async () => {
    const { campaign, state } = troubledCampaign();
    render(<CompanySheet campaign={campaign} state={state} />);
    const toggle = screen.getByRole('button', {
      name: companyNameOf(campaign, 'en'),
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows reworked items and what the company bought in town (stage 3)', () => {
    const { campaign, state } = townCampaign();
    render(<CompanySheet campaign={campaign} state={state} />);
    const sheet = screen.getByRole('region', { name: 'The company' });
    expect(within(sheet).getByText('Blessed')).toBeInTheDocument();
    const korvus = within(sheet).getByRole('listitem', { name: 'Korvus' });
    expect(within(korvus).getAllByText('A sword +1').length).toBeGreaterThan(0);
  });

  it('shows grown skills, passives, bonds and who is away (stage 4)', () => {
    const { campaign, state } = splitCampaign();
    render(<CompanySheet campaign={campaign} state={state} />);
    const korvus = screen.getByRole('listitem', { name: 'Korvus' });
    expect(within(korvus).getByText('Light in the dark')).toBeInTheDocument();
    expect(within(korvus).getByText('Close to Eryndor')).toBeInTheDocument();
    expect(within(korvus).getByText('At odds with Eira')).toBeInTheDocument();
    const eira = screen.getByRole('listitem', { name: 'Eira' });
    expect(within(eira).getByText(/Away/)).toBeInTheDocument();
  });

  it("opens a member's exact skills, as in the arena (maintainer feedback)", async () => {
    const { campaign, state } = splitCampaign();
    render(<CompanySheet campaign={campaign} state={state} />);
    await userEvent.click(
      screen.getByRole('button', { name: "See Korvus's skills" }),
    );
    const dialog = screen.getByRole('dialog', { name: "Korvus's skills" });
    const korvus = state.members[state.order[0]];
    const grid = within(dialog).getByRole('group', { name: /Korvus/ });
    expect(within(grid).getByText('Stealth')).toBeInTheDocument();
    expect(grid).toHaveTextContent(`Stealth${korvus.skills.values.stealth}`);
  });

  it('explains reputation and items in hints (maintainer feedback)', () => {
    const { campaign, state } = townCampaign();
    render(<CompanySheet campaign={campaign} state={state} />);
    // A hint chip is labelled by its hint (tooltip), its text is the label.
    expect(screen.getByLabelText(/lowers prices/)).toHaveTextContent(
      /^Reputation/,
    );
    const [sword] = screen.getAllByLabelText(
      /trusty blade.*Helps with: Melee.*forge/,
    );
    expect(sword).toHaveTextContent('A sword +1');
    expect(sword).not.toHaveAccessibleName(/damage/);
  });

  it('leaves the people met to the journal when plain', () => {
    const { campaign, state } = troubledCampaign();
    render(<CompanySheet campaign={campaign} state={state} plain />);
    expect(
      screen.getByRole('region', { name: 'The company' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'People met' }),
    ).not.toBeInTheDocument();
  });

  it('never shows the hidden gauges (stage 4)', () => {
    const { campaign, state } = bossCampaign('boss-troll');
    const other = structuredClone(state);
    for (const id of other.order) {
      other.members[id].discontent = 7;
      other.members[id].tolerance = 2;
    }
    const html = (s: typeof state) => {
      const { container, unmount } = render(
        <>
          <CompanySheet campaign={campaign} state={s} />
          <DecisionPanel
            decision={renderDecision(s, campaign, 'en')!}
            onChoose={() => {}}
          />
        </>,
      );
      const out = container.innerHTML;
      unmount();
      return out;
    };
    expect(html(other)).toBe(html(state));
  });

  it('shows a lasting injury with its hint (spec 020 stage 5)', () => {
    const { campaign, state } = marksCampaign('injury');
    render(<CompanySheet campaign={campaign} state={state} />);
    expect(screen.getByText('Limp')).toBeInTheDocument();
  });

  it('says how peoples, factions and rulers see the company, in words (spec 021 stage 5)', () => {
    const { campaign, state } = livingTownCampaign(1, {
      'people:Dwarf': 2,
      'faction:knife-ring': -1,
    });
    render(<CompanySheet campaign={campaign} state={state} />);
    const regard = screen.getByLabelText('Standing');
    expect(within(regard).getByText('Dwarves: honour')).toBeInTheDocument();
    expect(
      within(regard).getByText('The Knife Ring: mistrust'),
    ).toBeInTheDocument();
    expect(regard.textContent).not.toMatch(/\d/);
  });
});
