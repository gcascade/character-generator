import {
  actCampaign,
  clueCampaign,
  playedCampaign,
} from '../../test/stubs/Campaign.stubs';
import { replay } from './campaign';
import { questOf, type QuestView } from './campaignQuest';
import { CAMPAIGN_TEXTS } from './data';

/** Every string of a quest view, the notebook's days left out. */
const words = (quest: QuestView) =>
  JSON.stringify({
    ...quest,
    progress: undefined,
    notebook: quest.notebook.map((n) => n.text),
    // The arc a side lead began in is an index, never shown.
    sideQuests: quest.sideQuests.map((q) => ({ ...q, arc: undefined })),
    // Spec 023: a personal quest's notebook is dated like the quest's; its member is an id, never shown.
    personal: quest.personal.map((p) => ({
      ...p,
      member: undefined,
      notebook: p.notebook.map((n) => n.text),
    })),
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
    expect(quest.clues).toEqual([]);
    expect(quest.knowledge).toEqual([]);
  });

  it.each(['en', 'fr'] as const)(
    'tells clues as facts once found, as shadows until then, in %s (stage 2)',
    (locale) => {
      const texts = CAMPAIGN_TEXTS[locale];
      const progress: number[] = [];
      for (const found of ['none', 1, 'all'] as const) {
        const { campaign, state } = clueCampaign(found);
        const quest = questOf(campaign, state, locale);
        expect(words(quest)).not.toMatch(/\d/);
        for (const text of [
          ...quest.clues.map((c) => c.text),
          ...quest.knowledge,
        ])
          expect(text).not.toMatch(/\{/);
        const count =
          found === 'none' ? 0 : found === 'all' ? quest.clues.length : 1;
        expect(quest.clues.filter((c) => c.found)).toHaveLength(count);
        for (const clue of quest.clues) {
          const id = state.clues.find((c) => c.endsWith(`-${clue.kind}`));
          if (clue.found) {
            expect(clue.text).not.toBe('');
            expect(
              Object.values(texts.clues).some(
                (c) => c.found && clue.text.startsWith(c.found.slice(0, 12)),
              ),
            ).toBe(true);
            expect(id).toBeTruthy();
          } else {
            expect(id).toBeUndefined();
          }
        }
        progress.push(quest.progress);
      }
      expect(progress[0]).toBeLessThanOrEqual(progress[1]);
      expect(progress[1]).toBeLessThanOrEqual(progress[2]);
    },
  );

  it('lists what the company knows besides the clues: studies, rumours, what the watch saw', () => {
    const { campaign, state } = clueCampaign('all');
    const copy = structuredClone(state);
    copy.studied = [copy.clues[0]];
    copy.rumours = ['rumour-hermit'];
    copy.seen = [`${copy.arc}:0`, `${copy.arc + 1}:1`];
    const texts = CAMPAIGN_TEXTS.en;
    const quest = questOf(campaign, copy, 'en');
    expect(quest.knowledge).toContain(texts.towns.rumours['rumour-hermit']);
    expect(quest.knowledge).toContain(texts.vigil.seen[0]);
    expect(quest.knowledge).not.toContain(texts.vigil.seen[1]);
    expect(quest.knowledge.length).toBeGreaterThanOrEqual(3);
  });
});

describe('the banner of a paced arc (spec 021 stage 1)', () => {
  it('moves with knowledge and the scheme, never with the scenes played', () => {
    const { campaign, state } = actCampaign('hunt');
    expect(state.pace).toBeDefined();
    const at = (change: (s: typeof state) => void) => {
      const copy = structuredClone(state);
      change(copy);
      return questOf(campaign, copy, 'en').progress;
    };
    const base = at((s) => {
      s.clues = [];
      s.pace!.scheme = 0;
    });
    expect(
      at((s) => {
        s.clues = [];
        s.pace!.scheme = 0;
        s.pace!.scenes += 5;
        s.pace!.stale += 5;
      }),
    ).toBe(base);
    expect(
      at((s) => {
        s.clues = [];
        s.pace!.scheme = 2;
      }),
    ).toBeGreaterThan(base);
  });

  it('lists as still in shadow only the fear and the way in, never a right hand or someone who might turn', () => {
    const { campaign, state } = clueCampaign('none');
    for (const locale of ['en', 'fr'] as const) {
      const quest = questOf(campaign, state, locale);
      const expected = quest.clues
        .filter((c) => c.kind === 'weakness' || c.kind === 'wayIn')
        .map((c) => c.text);
      expect(quest.shadow).toEqual(expected);
      const hidden = quest.clues.filter(
        (c) => c.kind !== 'weakness' && c.kind !== 'wayIn',
      );
      for (const c of hidden) expect(quest.shadow).not.toContain(c.text);
    }
  });
});
