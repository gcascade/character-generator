import { describe, expect, it } from 'vitest';
import { clueCampaign } from '@Test/stubs/Campaign.stubs';
import type { Entry } from '../types/campaign';
import { beginSituation } from './campaign';
import { shownOptions } from './campaignClues';
import { renderDecision } from './campaignText';

describe('clue tricks played once (maintainer feedback, rules 29)', () => {
  const shown = (rules?: number) => {
    const { campaign, state } = clueCampaign('all');
    campaign.arcs[state.arc].rules = rules ?? 29;
    const before = shownOptions(renderDecision(state, campaign, 'en')!.options);
    const opener = before.find((o) => o.slot !== undefined)!;
    expect(opener, 'a clue opens an option at the start').toBeDefined();
    // The trick was played earlier in this scene (a duel's later ground brings the node back).
    state.log.push({
      ...state.log.at(-1)!,
      kind: 'situation',
      situationId: state.situation!.id,
      node: 'start',
      option: opener.id,
    } as Entry);
    beginSituation(state, campaign, state.situation!.id);
    const after = shownOptions(renderDecision(state, campaign, 'en')!.options);
    return { before, after, opener };
  };

  it('gives a played trick’s slot back to the ordinary option, same count and order', () => {
    const { before, after, opener } = shown();
    expect(after).toHaveLength(before.length);
    expect(after.map((o) => o.id)).not.toContain(opener.id);
    const slot = before.indexOf(opener);
    expect(after[slot].index).toBe(opener.slot);
  });

  it('keeps older arcs as they were', () => {
    const { after, opener } = shown(28);
    expect(after.map((o) => o.id)).toContain(opener.id);
  });
});
