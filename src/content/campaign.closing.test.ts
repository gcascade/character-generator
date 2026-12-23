/** Spec 026 stage 1: the last act, played and replayed, and the epilogue it leads to. */
import {
  choose,
  freeMembers,
  isFriendly,
  replay,
  retire,
  situationById,
} from './campaign';
import {
  CLOSE_CHOICE,
  castMet,
  closingAt,
  eveningOf,
  farewellPair,
} from './campaignClosing';
import { epilogueChapters, epilogueOf } from './campaignEpilogue';
import { factsOf, factsTold } from './campaignFacts';
import { exitOf, leavingLine, settingOf } from './campaignText';
import { renderDecision, renderEntry } from './campaignText';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { decodeCampaignArc, encodeCampaignArc } from './share';
import {
  closingCampaign,
  endedArcCampaign,
  finishedCampaign,
  marksCampaign,
  playedCampaign,
  retireThrough,
} from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';

const LOCALES = ['en', 'fr'] as const;

/** A state edited by `change`, never the one it came from. */
const edited = (
  { campaign, state }: { campaign: Campaign; state: CampaignState },
  change: (s: CampaignState) => void,
) => {
  const copy = structuredClone(state);
  change(copy);
  return { campaign, state: copy };
};

describe('the last act (spec 026)', () => {
  it('opens in the middle of an arc with one last evening, then a farewell', () => {
    const { campaign, state } = playedCampaign(8);
    const { campaign: after, state: evening } = retire(campaign, state);
    expect(after.choices[0].at(-1)).toBe(CLOSE_CHOICE);
    expect(evening.closing).toMatchObject({ from: 'road', step: 'farewell' });
    expect(evening.history[closingAt(evening)].announce).toBe(
      'evening-unfinished',
    );
    expect(evening.pending?.kind).toBe('situation');
    expect(situationById(evening.situation!.id)?.camp).toBe('farewell');
    expect(evening.town).toBeUndefined();
    expect(evening.duel).toBeUndefined();
    // Nothing is over yet, and it cannot be opened twice.
    expect(evening.ending).toBeUndefined();
    expect(after.retired).toBeFalsy();
    expect(retire(after, evening).state).toBe(evening);
  });

  it('ends in at most four choices without any roll, and replays exactly at each of them', () => {
    for (let from = 0; from < 24; from += 3) {
      const { campaign, state } = playedCampaign(from);
      let played = retire(campaign, state);
      let choices = 0;
      while (played.state.pending) {
        expect(replay(played.campaign)).toEqual(played.state);
        for (const o of played.state.pending.options) {
          expect(o.available).toBe(true);
          expect(o.modifiers).toEqual([]);
          expect(o.skill).toBeUndefined();
        }
        const { options } = played.state.pending;
        expect(options.length).toBeGreaterThan(1);
        played = choose(
          played.campaign,
          played.state,
          options[choices % options.length].index,
        );
        choices++;
      }
      expect(choices).toBeGreaterThanOrEqual(2);
      expect(choices).toBeLessThanOrEqual(4);
      expect(played.state.ending).toBe('retired');
      expect(played.campaign.retired).toBe(true);
      expect(replay(played.campaign)).toEqual(played.state);
      const act = played.state.history.slice(closingAt(played.state));
      expect(act.every((e) => e.roll === undefined)).toBe(true);
    }
  });

  it('names how the last arc went, and brings back who was away', () => {
    const { campaign, state } = endedArcCampaign('dusk');
    const away = freeMembers(state).at(-1)!;
    const sent = edited({ campaign, state }, (s) => {
      s.members[away].status = 'away';
      s.members[away].awayUntil = 999;
    });
    const evening = retire(sent.campaign, sent.state).state;
    expect(evening.members[away].status).toBe('free');
    expect(evening.closing?.from).toBe('arcEnd');
    expect(evening.history[closingAt(evening)].announce).toBe(
      `evening-${eveningOf(campaign, state, state.endings[0])}`,
    );
    expect(eveningOf(campaign, state, 'bittersweet')).toBe('bitter');
    for (const lost of ['defeat', 'cold', 'escape', 'late'] as const)
      expect(eveningOf(campaign, state, lost)).toBe('lost');
    expect(eveningOf(campaign, state, undefined)).toBe('unfinished');
    // In the middle of an arc, they are still on their road.
    const road = edited(playedCampaign(8), (s) => {
      s.members[s.order[1]].status = 'away';
    });
    const night = retire(road.campaign, road.state).state;
    expect(night.members[night.order[1]].status).toBe('away');
    expect(night.closing?.pair).not.toContain(night.order[1]);
  });

  it('names a captive, and gives someone alone a moment instead of a farewell', () => {
    const alone = edited(playedCampaign(8), (s) => {
      s.members[s.order[0]].status = 'captured';
      s.members[s.order[1]].status = 'dead';
      for (const id of Object.keys(s.attitudes)) s.attitudes[id] = 0;
    });
    const { state } = retire(alone.campaign, alone.state);
    const told = state.history.slice(closingAt(state)).map((e) => e.announce);
    expect(told).toContain('evening-absent');
    expect(told).toContain('evening-alone');
    expect(state.closing?.pair).toBeUndefined();
    expect(state.pending).toMatchObject({ kind: 'closing' });
    const options = state.pending!.options.map((o) => o.id);
    expect(options).not.toContain('share');
    expect(options).not.toContain('scatter');

    const friend = edited(alone, (s) => {
      const c = alone.campaign.arcs[0].cast!.find((x) => x.role === 'ally')!;
      s.lastSeen[c.id] = 1;
      s.attitudes[c.id] = 3;
    });
    const met = retire(friend.campaign, friend.state).state;
    const line = met.history.find((e) => e.announce === 'evening-friend')!;
    for (const locale of LOCALES)
      expect(renderEntry(line, met, friend.campaign, locale)).toMatch(/\w/);
  });

  it('passes what the company holds when it holds nothing', () => {
    const poor = edited(playedCampaign(8), (s) => {
      s.gold = 0;
      for (const id of s.order) s.members[id].items = [];
    });
    let played = retire(poor.campaign, poor.state);
    while (played.state.pending?.kind === 'situation')
      played = choose(played.campaign, played.state, 0);
    expect(played.state.pending).toMatchObject({
      kind: 'closing',
      step: 'future',
    });
  });

  it('empties the purse unless it is kept, and offers to honour the dead', () => {
    const rich = edited(closingCampaign('farewell'), (s) => {
      s.gold = 40;
      const other = s.order.find((id) => !s.closing!.pair!.includes(id))!;
      s.members[other].status = 'dead';
    });
    let played = rich;
    while (played.state.pending?.kind === 'situation')
      played = choose(played.campaign, played.state, 0);
    const gold = played.state.gold;
    const options = played.state.pending!.options;
    expect(options.map((o) => o.id)).toContain('honour');
    const take = (id: string) =>
      choose(
        played.campaign,
        played.state,
        options.find((o) => o.id === id)!.index,
      ).state;
    expect(take('honour').gold).toBe(0);
    expect(take('honour').log.at(-1)!.effects).toEqual([
      { kind: 'gold', value: -gold },
    ]);
    expect(take('keep').gold).toBe(gold);
  });

  it('puts forward the two who lived the most together', () => {
    const { campaign, state } = playedCampaign(8);
    const [a, b, c] = state.order;
    const bound = structuredClone(state);
    bound.bonds = { [[b, c].sort().join('|')]: -3 };
    expect(
      [
        farewellPair(campaign, bound)!.actor,
        farewellPair(campaign, bound)!.other,
      ].sort(),
    ).toEqual([b, c].sort());
    expect(a).toBeTruthy();
  });

  it('leaves older arcs as they were: retiring ends at once', () => {
    const { campaign, state } = playedCampaign(8, 33);
    const done = retire(campaign, state);
    expect(done.state.ending).toBe('retired');
    expect(done.state.closing).toBeUndefined();
    // A closing choice in an older arc is only an unknown choice.
    expect(choose(campaign, state, CLOSE_CHOICE).campaign).toBe(campaign);
    // Its epilogue is told by chapters all the same.
    expect(
      epilogueChapters(done.campaign, done.state, 'en').length,
    ).toBeGreaterThan(2);
  });

  it('tells every step in both languages, without a digit nor a hole', () => {
    for (const locale of LOCALES)
      for (const step of ['farewell', 'holdings', 'future'] as const) {
        const { campaign, state } = closingCampaign(step);
        const view = renderDecision(state, campaign, locale)!;
        expect(view.text).toMatch(/\w/);
        expect(
          JSON.stringify([view.text, view.options.map((o) => o.label)]),
        ).not.toMatch(/[{}\d]/);
        state.history.slice(closingAt(state)).forEach((e, i) => {
          const at = closingAt(state) + i;
          const view = renderEntry(e, state, campaign, locale, state.arc);
          expect(view).toMatch(/\w/);
          expect(view).not.toMatch(/[{}\d]/);
          // The evening ends on its own words: no exit, farewell line nor sky.
          expect(exitOf(state, campaign, at, locale)).toBeUndefined();
          expect(leavingLine(campaign, state, at, locale)).toBeUndefined();
          expect(settingOf(campaign, state, at, locale)).toBeFalsy();
        });
      }
  });

  it('travels in a link: a shared last arc tells its last act', async () => {
    const { campaign, state } = finishedCampaign();
    const shared = await decodeCampaignArc(
      await encodeCampaignArc(campaign, 0),
    );
    expect(typeof shared).toBe('object');
    const again = replay((shared as { campaign: Campaign }).campaign);
    expect(again.ending).toBe('retired');
    expect(again.closing).toEqual(state.closing);
    for (const locale of LOCALES)
      expect(
        epilogueChapters(
          (shared as { campaign: Campaign }).campaign,
          again,
          locale,
        ).map((c) => c.id),
      ).toEqual(epilogueChapters(campaign, state, locale).map((c) => c.id));
  });
});

describe('the epilogue by chapters (spec 026)', () => {
  it('says nothing while the campaign goes on', () => {
    const { campaign, state } = closingCampaign('future');
    expect(epilogueChapters(campaign, state, 'en')).toEqual([]);
  });

  it('tells the same facts in both languages, in order, every member last', () => {
    const { campaign, state } = finishedCampaign(20);
    const [en, fr] = LOCALES.map((l) => epilogueChapters(campaign, state, l));
    const kinds = (c: typeof en) =>
      c.map((x) => [x.id, x.paragraphs.map((p) => p.fact ?? p.member)]);
    expect(kinds(en)).toEqual(kinds(fr));
    expect(en[0].id).toBe('company');
    expect(en.at(-1)!.id).toBe('members');
    expect(en.at(-1)!.paragraphs.map((p) => p.member)).toEqual(state.order);
    const texts = [...en, ...fr].flatMap((c) =>
      c.paragraphs.map((p) => p.text),
    );
    for (const text of texts) expect(text).not.toMatch(/[{}\d]|undefined/);
    expect(new Set(texts).size).toBe(texts.length);
  });

  it('keeps to its budget and never cuts the last choices', () => {
    const { campaign, state } = edited(finishedCampaign(20), (s) => {
      for (const c of castMet(campaignOf(), s)) s.attitudes[c.id] = 3;
      for (let n = 0; n < 8; n++) s.marks.standing[`town:${n}`] = n - 4;
    });
    const { budget } = CAMPAIGN.tuning.closing!;
    for (const { chapter, facts } of factsTold(campaign, state))
      // Spec 027 stage 3: the relics' ends are told in the same chapter.
      if (chapter === 'company')
        expect(facts.filter((f) => !f.relic)).toHaveLength(3);
      else expect(facts.length).toBeLessThanOrEqual(budget[chapter]);
  });

  it('never unmasks a traitor nor a hidden rival, and leaves the gone alone', () => {
    const { campaign, state } = finishedCampaign(20);
    const member = campaign.arcs[0].cast![0];
    const about = (
      role: typeof member.role,
      change: (s: CampaignState) => void,
    ) => {
      const arcs = campaign.arcs.map((a) => ({
        ...a,
        cast: a.cast!.map((c) => (c.id === member.id ? { ...c, role } : c)),
      }));
      const changed = edited(
        { campaign: { ...campaign, arcs }, state },
        (s) => {
          s.lastSeen[member.id] = 1;
          s.closing!.holdings = { id: 'keep' };
          s.hostage = undefined;
          change(s);
        },
      );
      return factsOf(changed.campaign, changed.state).find(
        (f) => f.cast === member.id,
      )?.kind;
    };
    expect(about('traitor', () => {})).toBe('cast.doubt');
    expect(about('traitor', (s) => s.revealed.push(`cast:${member.id}`))).toBe(
      'traitor',
    );
    expect(about('ally', (s) => (s.attitudes[member.id] = 0))).toBe('cast.met');
    expect(about('ally', (s) => (s.attitudes[member.id] = 3))).toMatch(
      /^cast\.(friend|doubt)$/,
    );
    expect(isFriendly(3)).toBe(true);
    for (const [fate, kind] of [
      ['dead', 'cast.dead'],
      ['gone', undefined],
      ['spared', 'rival.spared'],
    ] as const)
      expect(
        about('rival', (s) => {
          s.revealed.push(`cast:${member.id}`);
          s.rivals = {
            ...(s.rivals ?? { grievances: {}, rivalries: {} }),
            fates: { [member.id]: fate },
          } as CampaignState['rivals'];
        }),
      ).toBe(kind);
    // Nobody the company never met.
    expect(
      about('ally', (s) => {
        delete s.lastSeen[member.id];
      }),
    ).toBeUndefined();
  });

  it('tells the fall when nobody was left', () => {
    const { campaign, state } = edited(playedCampaign(8), (s) => {
      for (const id of s.order) s.members[id].status = 'dead';
      s.pending = undefined;
      s.ending = 'gameover';
    });
    for (const locale of LOCALES) {
      const [fall, next] = epilogueChapters(campaign, state, locale);
      expect(fall.id).toBe('fall');
      expect(fall.paragraphs[0].text).toMatch(/\w/);
      expect(next.id).not.toBe('company');
    }
  });

  it('gives a shared title to one member only, and never fills a chapter with one kind of fact', () => {
    const { campaign, state } = finishedCampaign(130, 'river');
    expect(state.endings.filter((e) => e === 'victory').length).toBeGreaterThan(
      0,
    );
    const text = epilogueOf(campaign, state, 'en')
      .flatMap((e) => e.parts)
      .join(' ');
    // The title comes from the quest, not from the adversary's name.
    expect(text).not.toContain('Bane of');
    const honours = state.arcEnds
      .filter((e) => e.ending === 'victory')
      .map((e) => CAMPAIGN_TEXTS.en.goals[campaign.arcs[e.arc].goalId].honour);
    const told = honours.map((h) => text.split(h).length - 1);
    expect(told.some((n) => n === 1)).toBe(true);
    expect(told.every((n) => n <= 1)).toBe(true);
    const people = factsTold(campaign, state).find(
      (c) => c.chapter === 'people',
    )!.facts;
    const all = factsOf(campaign, state).filter((f) => f.chapter === 'people');
    expect(new Set(all.map((f) => f.kind)).size).toBeGreaterThan(1);
    expect(new Set(people.map((f) => f.kind)).size).toBeGreaterThan(1);
  });

  it('tells a bond once per pair', () => {
    const { campaign, state } = edited(finishedCampaign(8), (s) => {
      const [a, b] = s.order;
      s.bonds = { [[a, b].sort().join('|')]: 3 };
    });
    const [first, second] = epilogueOf(campaign, state, 'en');
    const without = epilogueOf(
      campaign,
      edited({ campaign, state }, (s) => (s.bonds = {})).state,
      'en',
    );
    expect(first.parts.length).toBe(without[0].parts.length + 1);
    expect(second.parts.length).toBe(without[1].parts.length);
  });

  it('tells what was promised', () => {
    const marked = marksCampaign('all');
    const { campaign, state } = retireThrough(marked.campaign, marked.state);
    const kinds = factsOf(campaign, state).map((f) => f.kind);
    expect(kinds.some((k) => /^(debt|favour|rivals\.)/.test(k))).toBe(true);
  });
});

const campaignOf = () => finishedCampaign(20).campaign;
