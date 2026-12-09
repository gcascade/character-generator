import { actCampaign, playedCampaign } from '../../test/stubs/Campaign.stubs';
import { replay } from './campaign';
import { questOf, type QuestView } from './campaignQuest';
import { CAMPAIGN_TEXTS } from './data';

/** Every string of a quest view, the notebook's days left out. */
const words = (quest: QuestView) =>
  JSON.stringify({
    ...quest,
    progress: undefined,
    notebook: quest.notebook.map((n) => n.text),
  });

describe('the quest in words (spec 020)', () => {
  it.each(['en', 'fr'] as const)(
    'follows the acts with no number in %s',
    (locale) => {
      const acts = CAMPAIGN_TEXTS[locale].acts;
      const lead = questOf(
        playedCampaign(0).campaign,
        playedCampaign(0).state,
        locale,
      );
      expect(lead.act).toBe('lead');
      expect(lead.actName).toBe(acts.lead.name);
      for (const act of ['hunt', 'confrontation'] as const) {
        const { campaign, state } = actCampaign(act);
        const quest = questOf(campaign, state, locale);
        expect(quest.actName).toBe(acts[act].name);
        expect(quest.sentence).toContain(quest.adversary.name);
        expect(quest.sentence).not.toMatch(/\{/);
        expect(words(quest)).not.toMatch(/\d/);
        expect(quest.notebook.map((n) => n.text)).toContain(acts[act].name);
        expect(quest.progress).toBeGreaterThan(lead.progress);
      }
      expect(words(lead)).not.toMatch(/\d/);
    },
  );

  it('shows only the goal for an arc begun before the plot', () => {
    const { campaign } = playedCampaign(3);
    const old = {
      ...campaign,
      arcs: campaign.arcs.map((arc) => {
        const copy = { ...arc };
        delete copy.rules;
        return copy;
      }),
    };
    const quest = questOf(old, replay(old), 'en');
    expect(quest.act).toBeUndefined();
    expect(quest.actName).toBeUndefined();
    expect(quest.sentence).toContain(quest.adversary.name);
    expect(words(quest)).not.toMatch(/\d/);
  });
});
