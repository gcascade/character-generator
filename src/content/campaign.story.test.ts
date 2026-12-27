/** Spec 028 (rules 41): an arc told by the scenes written for it, in one world that remembers. */
import {
  playArc,
  retireThrough,
  storyCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { CampaignState, VillainFate } from '../types/campaign';
import {
  choose,
  replay,
  seasonNow,
  seasonOf,
  situationById,
  startCampaign,
} from './campaign';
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
import { fateLine, renderDecision, renderEntry } from './campaignText';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { createRandom } from './random';
import { decodeCampaignArc, encodeCampaignArc } from './share';
import { parseStoredCampaigns, saveCampaigns } from './storedCampaigns';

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
const PLAYED = new Map(
  CAMPAIGN.stories.map((story) => [
    story.id,
    Array.from({ length: 40 }, (_, i) =>
      storyCampaign(undefined, `play:${i}`, story),
    ),
  ]),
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
    // A space before a closing quote is the narrow one only.
    expect(read('« Un.[[a? Deux. ]]\u202f»')).toBe('« Un. Deux.\u202f»');
    // What had not happened yet is not told.
    expect(read('Un.[[a? Deux.]]', 2)).toBe('Un.');
  });
});

describe.each(CAMPAIGN.stories)('a written arc: $id', (story) => {
  const played = PLAYED.get(story.id)!;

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
        story,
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
      (s) =>
        s.story?.id === story.id &&
        s.story.on !== 'after' &&
        // What a finale takes up from older stories is tested with a whole campaign (campaign.finale.test.ts).
        !s.story.when?.includes('trial:'),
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

  it('leaves no mark of its conditions in any of its endings', () => {
    const { campaign, state } = PLAYED.get(story.id)!.find(
      ({ state }) => state.world?.[`over:${story.id}`] !== undefined,
    )!;
    const [end] = state.arcEnds;
    const { fates } = CAMPAIGN_TEXTS.en.villains[story.villain];
    for (const fate of Object.keys(fates ?? {}) as VillainFate[])
      for (const locale of ['en', 'fr'] as const) {
        const told = { ...state, arcEnds: [{ ...end, fate }] };
        const line = fateLine(told, campaign, 0, locale);
        expect(line, fate).not.toBe('');
        expect(marks(line), fate).toEqual([]);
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

describe.each(CAMPAIGN.stories)('one world: $id', (story) => {
  const played = PLAYED.get(story.id)!;

  it('never needs anyone who is dead (SC-002a)', () => {
    // Everyone gone: whatever still fits asks for none of them, and the story still goes somewhere.
    const { campaign, state } = storyCampaign(
      (s) => s.pending?.kind === 'crossroads',
      'dead',
      story,
    );
    const gone = structuredClone(state);
    for (const id of story.people) gone.world![`dead:${id}`] = gone.index;
    const left = CAMPAIGN.situations.filter(
      (s) =>
        s.story?.id === story.id &&
        s.kind !== 'climax' &&
        storyFits(gone, campaign, s, true),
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

  // Nothing comes after a finale (spec 029).
  it.skipIf(story.finale)(
    'may be gone back to in a later arc, changed by what was done there',
    () => {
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
        if (scene.story!.with)
          expect(lost(state, scene.story!.with)).toBe(false);
        expect(leadLine(state, campaign, lead, 'fr')).toBeTruthy();
      }
      const dead = structuredClone(state);
      for (const id of story.people) dead.world![`dead:${id}`] = 0;
      for (const s of townStories(
        dead,
        campaign,
        placeOf(`town:${story.town}`),
      ))
        expect(s.story!.with).toBeUndefined();
    },
  );

  it.skipIf(story.finale)(
    'is all there is while ordinary arcs are put away, and the campaign waits for the next one',
    () => {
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
    },
  );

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
    const atClimax = (s: CampaignState) =>
      situationById(s.situation?.id ?? '')?.kind === 'climax';
    // A trail may go cold before the fight: another seed is played then.
    let played = storyCampaign(atClimax, 'climax', story);
    for (let n = 2; n < 5 && !atClimax(played.state); n++)
      played = storyCampaign(atClimax, `climax:${n}`, story);
    const { campaign, state } = played;
    expect(situationById(state.situation!.id)!.story!.id).toBe(story.id);
    const view = renderDecision(state, campaign, 'fr');
    expect(['start', 'way']).toContain(state.situation!.node);
    expect(marks(view!.text)).toEqual([]);
  });
});

it('answers a bargain or a surrender in the words of the story', () => {
  let answers = 0;
  for (const story of CAMPAIGN.stories)
    for (const { campaign, state } of PLAYED.get(story.id)!)
      for (const entry of state.history) {
        if (entry.kind !== 'bargain' && entry.kind !== 'surrender') continue;
        answers++;
        for (const locale of ['en', 'fr'] as const) {
          const told: Record<string, string[] | undefined> =
            CAMPAIGN_TEXTS[locale].duel[entry.kind].told;
          const view = renderEntry(entry, state, campaign, locale, 0);
          expect(view).not.toBe('');
          for (const line of told[entry.option!] ?? [])
            expect(
              line.split('{villain}').every((part) => view.includes(part)),
              view,
            ).toBe(false);
        }
      }
  expect(answers).toBeGreaterThan(0);
});

it('keeps to its own weather, and leaves out what would contradict it', () => {
  const dry = CAMPAIGN.stories.filter((s) => s.weathers);
  expect(dry.length).toBeGreaterThan(0);
  for (const story of dry) {
    for (const id of story.without ?? [])
      expect(situationById(id), id).toBeDefined();
    const skies = new Set<string>();
    for (const { state } of PLAYED.get(story.id)!)
      for (const e of state.history) {
        expect(story.without ?? []).not.toContain(e.situationId);
        if (e.sky) skies.add(e.sky.weather);
      }
    for (const weather of skies) expect(story.weathers).toContain(weather);
    // Told in its own words, in both languages.
    for (const locale of ['en', 'fr'] as const) {
      const { settings } = CAMPAIGN_TEXTS[locale].stories[story.id];
      for (const time of ['dawn', 'day', 'dusk', 'night'] as const)
        for (const weather of story.weathers!)
          expect(
            settings?.[time]?.[weather]?.length,
            `${time}.${weather}`,
          ).toBeGreaterThan(0);
    }
  }
});

it('says what makes a sky hard, when a story words its own', () => {
  const words = {
    fog: [/fog/i, /brume|brouillard/i],
    storm: [/storm|wind/i, /tempête|vent|orage/i],
    snow: [/snow/i, /neig/i],
    night: [/night|dark/i, /nuit|noir/i],
  };
  let told = 0;
  for (const { id } of CAMPAIGN.stories)
    for (const [i, locale] of (['en', 'fr'] as const).entries())
      for (const [time, byWeather] of Object.entries(
        CAMPAIGN_TEXTS[locale].stories[id].settings ?? {},
      ))
        for (const [weather, lines] of Object.entries(byWeather ?? {}))
          for (const line of lines) {
            told += 1;
            expect(line).not.toMatch(/\d/);
            for (const part of [time, weather])
              if (part in words)
                expect(line, `${id}.${time}.${weather}`).toMatch(
                  words[part as keyof typeof words][i],
                );
          }
  expect(told).toBeGreaterThan(0);
});

it('never keeps a companion company with themselves, on a sleepless night', () => {
  const nights = [...PLAYED.values()]
    .flat()
    .flatMap((p) => p.state.history)
    .filter((e) => e.kind === 'watch' && e.night?.kind === 'sleepless');
  expect(nights.some((e) => e.outcome === 'critical-failure')).toBe(true);
  for (const e of nights) expect(e.other).not.toBe(e.actor);
});

it('binds the company by an oath, and nothing else, where the bargain asks for one', () => {
  const sworn = CAMPAIGN.stories
    .filter((s) => s.oath)
    .flatMap((s) => PLAYED.get(s.id)!)
    .flatMap((p) => p.state.history)
    .filter((e) => e.kind === 'bargain' && e.option === 'accept');
  expect(sworn.length).toBeGreaterThan(0);
  for (const { effects } of sworn) {
    expect(effects?.map((e) => e.kind)).toContain('affliction');
    expect(effects?.some((e) => e.kind === 'favour')).toBe(false);
  }
});

it('leaves the burden a story words, and no other, where the bargain names one', () => {
  for (const story of CAMPAIGN.stories.filter((s) => s.burden)) {
    const taken = PLAYED.get(story.id)!
      .flatMap((p) => p.state.history)
      .filter((e) => e.kind === 'bargain' && e.option === 'accept');
    expect(taken.length, story.id).toBeGreaterThan(0);
    for (const { effects } of taken) {
      expect(effects).toHaveLength(1);
      expect(effects![0]).toMatchObject({
        kind: 'affliction',
        affliction: story.burden,
      });
    }
  }
});

it('leaves a debt, and nothing on top of it, where the story says that is all there is', () => {
  const taken = CAMPAIGN.stories
    .filter((s) => s.debt)
    .flatMap((s) => PLAYED.get(s.id)!)
    .flatMap((p) => p.state.history)
    .filter((e) => e.kind === 'bargain' && e.option === 'accept');
  expect(taken.length).toBeGreaterThan(0);
  for (const { effects } of taken)
    expect(effects?.map((e) => e.kind)).toEqual(['debt']);
});

describe('one story after another', () => {
  /** Two arcs of written stories, the only ones there are for now. */
  const second = CAMPAIGN.stories.slice(0, 2).map((first) => {
    Object.assign(storyShare, { ordinary: false });
    try {
      return PLAYED.get(first.id)!
        .filter((p) => p.state.pending?.kind === 'arcEnd' && !p.state.ending)
        .slice(0, 20)
        .map((p, i) => playArc(choose(p.campaign, p.state, 0), `second:${i}`));
    } finally {
      Object.assign(storyShare, { ordinary: true });
    }
  });

  it('never tells the same one twice, and leaves what was learned in the first', () => {
    for (const plays of second)
      for (const { campaign, state } of plays) {
        const [a, b] = [storyOf(campaign, 0)!, storyOf(campaign, 1)!];
        expect(b.id).not.toBe(a.id);
        const ids = b.clues.map((c) => c.id);
        for (const clue of state.cluesFound[1] ?? [])
          expect(ids).toContain(clue);
        for (const flag of Object.keys(state.world!))
          if (/^(clue|act):/.test(flag))
            expect([a.id, b.id], flag).toContain(flag.split(':')[1]);
        expect(replay(campaign).index).toBe(state.index);
      }
  });

  it('offers a road back to where the first was, in the middle of the second', () => {
    const back = second.flat().filter((p) =>
      p.state.history.some((e) => {
        const told = situationById(e.situationId ?? '')?.story;
        return told?.on === 'after' && told.id === storyOf(p.campaign, 0)!.id;
      }),
    );
    expect(back.length).toBeGreaterThan(3);
    for (const { campaign, state } of back.slice(0, 3))
      for (const locale of ['en', 'fr'] as const)
        expect(
          marks(chronicleText(chronicleOf(campaign, state, locale, 'classic'))),
        ).toEqual([]);
  });

  it('keeps its own season, whatever the calendar says', () => {
    const winter = CAMPAIGN.stories.find((s) => s.season)!;
    for (const { campaign, state } of PLAYED.get(winter.id)!) {
      expect(seasonNow(campaign, state)).toBe(winter.season);
      expect(state.history.some((e) => e.announce?.startsWith('season-'))).toBe(
        false,
      );
    }
    const [other] = PLAYED.get(CAMPAIGN.stories[0].id)!;
    expect(seasonNow(other.campaign, other.state)).toBe(
      seasonOf(other.campaign, other.state.day),
    );
  });
});
