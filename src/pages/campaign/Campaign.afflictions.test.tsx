/**
 * Spec 021 stage 4: afflictions on the page. A card whose best-suited member is kept from leading names someone else
 * and says why, in words, keeping the same shape; the sheet lists afflictions as words; the epilogue tells them.
 */
import { afflictedCampaign, blockedCampaign } from '@Test/stubs/Campaign.stubs';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import CharacterSheet from '../../components/campaign/characterSheet/CharacterSheet';
import DecisionPanel from '../../components/campaign/decisionPanel/DecisionPanel';
import { epilogueOf } from '../../content/campaignEpilogue';
import { renderDecision } from '../../content/campaignText';
import { LocaleProvider } from '../../i18n';

describe('Campaign page, afflictions (spec 021 stage 4)', () => {
  it('says on the card why the best-suited member does not lead, without numbers', () => {
    const { campaign, state } = blockedCampaign();
    const decision = renderDecision(state, campaign, 'en')!;
    render(
      <LocaleProvider initial="en">
        <DecisionPanel decision={decision} onChoose={() => {}} />
      </LocaleProvider>,
    );
    const cards = screen.getAllByRole('button');
    const fire = cards.find((c) =>
      c.textContent?.includes('cannot go near the flames'),
    );
    expect(fire).toBeDefined();
    for (const card of cards) expect(card.textContent).not.toMatch(/\d|%/);
  });

  it('lists afflictions on the sheet in words: deep, carried, overcome', () => {
    const { campaign, state } = afflictedCampaign();
    const [member] = state.order;
    render(
      <LocaleProvider initial="en">
        <CharacterSheet
          campaign={campaign}
          state={state}
          member={member}
          onClose={() => {}}
          onSwitch={() => {}}
        />
      </LocaleProvider>,
    );
    const marks = screen.getByRole('region', { name: 'Bonds and marks' });
    expect(within(marks).getByText('Fear of fire')).toBeInTheDocument();
    expect(within(marks).getByText('Vow of truth')).toBeInTheDocument();
    expect(within(marks).getByText('Overcome: Nightmares')).toBeInTheDocument();
    expect(marks.textContent).not.toMatch(/\d|%/);
  });

  it('tells afflictions in the epilogue and gives a title for one overcome', () => {
    const { campaign, state } = afflictedCampaign();
    const [member] = state.order;
    const own = epilogueOf(campaign, state, 'en').find(
      (e) => e.member === member,
    )!;
    const text = own.parts.join(' ');
    expect(text).toMatch(/fire|forge/i);
    expect(text).toMatch(/lie|promise/i);
    expect(text).not.toMatch(/\d/);
  });
});
