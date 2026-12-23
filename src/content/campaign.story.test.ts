/** Spec 028 (rules 41): an arc told by the scenes written for it, in one world that remembers. */
import { retireThrough, storyCampaign } from '../../test/stubs/Campaign.stubs';
import type { CampaignState } from '../types/campaign';
import { choose, replay, situationById, startCampaign } from './campaign';
import { chronicleOf, chronicleText } from './campaignChronicle';
import { questOf } from './campaignQuest';
import {
  holds,
  isWorldPlace,
  lost,
  openLeads,
  roadBack,
  storyFits,
  storyOf,
  townStories,
  placeOf,
  roadGoesOn,
} from './campaignStory';
import { storyShare } from './campaignStoryShare';
import { leadLine, sift } from './campaignTextStory';
import { renderDecision } from './campaignText';
import { CAMPAIGN } from './data';
import { createRandom } from './random';
import { decodeCampaignArc, encodeCampaignArc } from './share';
import { parseStoredCampaigns, saveCampaigns } from './storedCampaigns';

const story = CAMPAIGN.stories[0];
/** What a text never keeps: conditions, placeholders, holes. */
const marks = (text: string) =>
  text.match(/.{0,60}(\[\[|\]\]|::|\{\w+\}|undefined).{0,40}/g) ?? [];
const scenesTold = (state: CampaignState) => [
  ...new Set(
    state.history.flatMap((e) =>
      e.kind === 'situation' && situationById(e.situationId!)?.story
        ? [e.situationId!]
        : [],
    ),
  ),
];
const played = Array.from({ length: 40 }, (_, i) =>
  storyCampaign(undefined, `play:${i}`),
);

describe('conditions', () => {
  const state = {
    world: { a: 3, 'dead:garrick': 5 },
  } as unknown as CampaignState;

  it('reads and, or, not', () => {
    expect(holds(state, undefined)).toBe(true);
    expect(holds(state, 'a')).toBe(true);
    expect(holds(state, 'a & !b')).toBe(true);
    expect(holds(state, 'b | a')).toBe(true);
    expect(holds(state, 'b | !a')).toBe(false);
    expect(lost(state, 'garrick')).toBe(true);
    expect(lost(state, 'marte')).toBe(false);
  });

  it('keeps the words that are true, one condition inside another', () => {
    const read = (text: string, at = 9) => sift(text, state, at);
    expect(read('Un.[[a? Deux.]]')).toBe('Un. Deux.');
    expect(read('Un.[[b? Deux.:: Trois.]]')).toBe('Un. Trois.');
    expect(read('Un.[[a? Deux[[b? et demi:: et quart]].]]')).toBe(
      'Un. Deux et quart.',
    );
    // What had not happened yet is not told.
    expect(read('Un.[[a? Deux.]]', 2)).toBe('Un.');
  });
});

describe('a written arc', () => {
  it('is played with its own scenes, roads and people, to an end', () => {
    for (const { campaign, state } of played) {
      expect(storyOf(campaign, 0)?.id).toBe(story.id);
      expect(state.arcEnds.length + (state.ending ? 1 : 0)).toBeGreaterThan(0);
      const own = scenesTold(state);
      const others = state.history.filter(
        (e) => e.kind === 'situation' && !situationById(e.situationId!)?.story,
      );
      expect(own.length).toBeGreaterThanOrEqual(2);
      // What is not of the story is the company's own: talks by the fire, quests, relics, errands, remedies.
      for (const e of others) {
        const s = situationById(e.situationId!)!;
        const { thread, relic, trace, dire, captive } = s.when ?? {};
        expect(
          !!(
            s.camp ||
            thread ||
            relic ||
            trace ||
            dire ||
            captive ||
            e.inTown ||
            s.id.startsWith('errand-')
          ),
          s.id,
        ).toBe(true);
      }
    }
  });

  it('opens each road with its reason, and finds there what the reason spoke of', () => {
    let roads = 0;
    for (const { campaign, state } of played.slice(0, 12)) {
      state.history.forEach((e, i) => {
        if (e.kind !== 'crossroads' || !e.place) return;
        roads += 1;
        expect(isWorldPlace(e.place) || e.place.kind === 'town').toBe(true);
        void i;
      });
      expect(campaign.arcs[0].goalId).toBe(story.goal);
    }
    expect(roads).toBeGreaterThan(30);
    for (let i = 0; i < 6; i++) {
      const { campaign, state } = storyCampaign(
        (s) => s.pending?.kind === 'crossroads',
        `road:${i}`,
      );
      if (state.pending?.kind !== 'crossroads') continue;
      for (const option of state.pending.options.filter((o) => o.lead)) {
        for (const locale of ['en', 'fr'] as const) {
          const line = leadLine(state, campaign, option.lead!, locale);
          expect(line, option.lead).toBeTruthy();
          expect(line).not.toMatch(/\[\[|::|\]\]|\{/);
        }
        const scene = situationById(option.lead!);
        if (!scene || option.destination!.place.kind === 'town') continue;
        // Something of life and death, or of the road, may come first; then the scene the road was taken for.
        let next = choose(campaign, state, option.index);
        for (
          let n = 0;
          n < 30 &&
          next.state.told[scene.id] === undefined &&
          next.state.situation?.id !== scene.id;
          n++
        ) {
          expect(next.state.pending?.kind).not.toBe('crossroads');
          const open = next.state.pending!.options.find((o) => o.available)!;
          next = choose(next.campaign, next.state, open.index);
        }
        expect(next.state.situation?.id).toBe(scene.id);
      }
    }
  });

  it('is not the same story twice (SC-002)', () => {
    let shared = 0;
    let pairs = 0;
    for (let i = 1; i < played.length; i++) {
      const one = new Set(scenesTold(played[i - 1].state));
      const two = scenesTold(played[i].state);
      const size = Math.min(one.size, two.length);
      if (size < 6) continue;
      pairs += 1;
      shared += two.filter((id) => one.has(id)).length / size;
    }
    expect(pairs).toBeGreaterThan(10);
    expect(shared / pairs).toBeLessThan(2 / 3);
    const told = new Set(played.flatMap((p) => scenesTold(p.state)));
    const all = CAMPAIGN.situations.filter(
      (s) => s.story && s.story.on !== 'after',
    );
    // Nearly everything written is met by somebody in forty plays.
    expect(told.size).toBeGreaterThan(all.length * 0.85);
  });

  it('ends as other arcs do: won and lost, on clues found', () => {
    const ends = played.flatMap((p) => p.state.arcEnds.map((e) => e.ending));
    const won = ends.filter((e) => e === 'victory' || e === 'bittersweet');
    expect(won.length).toBeGreaterThan(played.length * 0.2);
    expect(won.length).toBeLessThan(played.length * 0.75);
    const clues =
      played.reduce((n, p) => n + (p.state.cluesFound[0]?.length ?? 0), 0) /
      played.length;
    expect(clues).toBeGreaterThan(1.4);
    expect(clues).toBeLessThan(3.2);
  });

  it('says where each clue comes from, and leaves no mark of its conditions', () => {
    for (const { campaign, state } of played.slice(0, 10)) {
      for (const locale of ['en', 'fr'] as const) {
        for (const clue of questOf(campaign, state, locale).clues)
          if (clue.found) expect(clue.source, clue.kind).toBeTruthy();
        const text = chronicleText(
          chronicleOf(campaign, state, locale, 'classic'),
        );
        expect(marks(text)).toEqual([]);
      }
    }
  });

  it('is replayed exactly, stored and shared', async () => {
    const { campaign, state } = played[3];
    expect(replay(campaign)).toEqual(state);
    saveCampaigns({ campaigns: [campaign], npcUse: {} });
    const [stored] = parseStoredCampaigns(
      localStorage.getItem('campaigns'),
    ).campaigns;
    expect(replay(stored)).toEqual(state);
    localStorage.clear();
    const shared = await decodeCampaignArc(
      await encodeCampaignArc(campaign, 0),
    );
    expect(shared).toBeDefined();
    const again = replay(shared!.campaign);
    expect(again.arcEnds[0].ending).toBe(state.arcEnds[0].ending);
    expect(scenesTold(again)).toEqual(scenesTold(state));
  });
});

describe('one world', () => {
  it('never needs anyone who is dead (SC-002a)', () => {
    // Everyone gone: whatever still fits asks for none of them, and the story still goes somewhere.
    const { campaign, state } = storyCampaign(
      (s) => s.pending?.kind === 'crossroads',
      'dead',
    );
    const gone = structuredClone(state);
    for (const id of story.people) gone.world![`dead:${id}`] = gone.index;
    const left = CAMPAIGN.situations.filter(
      (s) =>
        s.story && s.kind !== 'climax' && storyFits(gone, campaign, s, true),
    );
    for (const s of left) {
      expect(s.story!.with, s.id).toBeUndefined();
      expect(s.story!.people ?? [], s.id).toEqual([]);
    }
    let next = { campaign, state: gone };
    const random = createRandom('dead');
    for (let i = 0; i < 300 && next.state.pending; i++) {
      if (next.state.pending.kind === 'arcEnd' || next.state.ending) break;
      expect(next.state.pending.options.some((o) => o.available)).toBe(true);
      const at = next.state.situation?.id;
      const { with: met, people = [] } = situationById(at ?? '')?.story ?? {};
      expect([met, ...people].filter(Boolean), at).toEqual([]);
      const open = next.state.pending.options.filter((o) => o.available);
      const out = open.find((o) => o.service === 'leave');
      next = choose(
        next.campaign,
        next.state,
        (out ?? random.pick(open)).index,
      );
    }
    expect(next.state.arcEnds.length + (next.state.ending ? 1 : 0)).toBe(1);
  });

  it('may be gone back to in a later arc, changed by what was done there', () => {
    const over = played.find(
      (p) => p.state.arcEnds[0]?.ending === 'victory' && !p.state.ending,
    )!;
    const { campaign, state } = choose(over.campaign, over.state, 0);
    expect(storyOf(campaign, 1)).toBeUndefined();
    const roads = Array.from({ length: 30 }, (_, i) =>
      roadBack(state, campaign, createRandom(`back:${i}`)),
    ).filter((r) => r !== undefined);
    expect(roads.length).toBeGreaterThan(5);
    for (const { lead } of roads) {
      const scene = situationById(lead)!;
      expect(scene.story!.on).toBe('after');
      if (scene.story!.with) expect(lost(state, scene.story!.with)).toBe(false);
      expect(leadLine(state, campaign, lead, 'fr')).toBeTruthy();
    }
    const dead = structuredClone(state);
    for (const id of story.people) dead.world![`dead:${id}`] = 0;
    for (const s of townStories(dead, campaign, placeOf('town:0')))
      expect(s.story!.with).toBeUndefined();
  });

  it('is all there is while ordinary arcs are put away, and the campaign waits for the next one', () => {
    Object.assign(storyShare, { ordinary: false });
    try {
      const company = played[0].campaign.company.map((m) => m.character);
      const goals = Array.from(
        { length: 20 },
        (_, i) => startCampaign(company, `only:${i}`).arcs[0].goalId,
      );
      const written = CAMPAIGN.stories.map((s) => s.goal);
      for (const goal of goals) expect(written).toContain(goal);

      const over = played.find((p) => p.state.pending?.kind === 'arcEnd')!;
      const state = structuredClone(over.state);
      for (const s of CAMPAIGN.stories) state.foes[s.villain] = 'beaten';
      expect(roadGoesOn(over.campaign, state)).toBe(false);
      // Nothing begins, and the company may still end there.
      expect(choose(over.campaign, state, 0).state).toBe(state);
      const end = retireThrough(over.campaign, state);
      expect(end.state.ending).toBe('retired');
    } finally {
      Object.assign(storyShare, { ordinary: true });
    }
  });

  it('is drawn for new arcs only, and seldom again', () => {
    expect(storyShare).toEqual({ first: 0, later: 0, ordinary: true });
    const { campaign, state } = played[0];
    expect(state.ending ? [] : openLeads(state, campaign)).toBeDefined();
    const old = { ...campaign, arcs: [{ ...campaign.arcs[0], rules: 40 }] };
    expect(storyOf(old, 0)).toBeUndefined();
  });

  it('tells its last evening and epilogue like any other', () => {
    const over = played.find((p) => p.state.arcEnds.length && !p.state.ending)!;
    const end = retireThrough(over.campaign, over.state);
    for (const locale of ['en', 'fr'] as const) {
      const text = chronicleText(
        chronicleOf(end.campaign, end.state, locale, 'epic'),
      );
      expect(marks(text)).toEqual([]);
    }
  });

  it('shows a confrontation of its own', () => {
    const { campaign, state } = storyCampaign(
      (s) => situationById(s.situation?.id ?? '')?.kind === 'climax',
      'climax',
    );
    expect(state.situation?.id).toBe('own-bog-office');
    const view = renderDecision(state, campaign, 'fr');
    expect(['start', 'way']).toContain(state.situation!.node);
    expect(view!.text).toMatch(/abbaye|crypte/);
  });
});
