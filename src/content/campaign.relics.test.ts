/** Spec 027 stage 3: storied relics, found, told, chosen for, lost, remembered and handed on. */
import type { Campaign, CampaignState, Trace } from '../types/campaign';
import {
  legacyTrace,
  relicCampaign,
  retireThrough,
} from '../../test/stubs/Campaign.stubs';
import {
  choose,
  replay,
  situationById,
  startCampaign,
  startState,
} from './campaign';
import { epilogueChapters } from './campaignEpilogue';
import { tracesOf } from './campaignLegacy';
import { chronicleHtml, chronicleOf, chronicleText } from './campaignChronicle';
import { itemToLose } from './campaignCosts';
import { questOf, relicsOf } from './campaignQuest';
import {
  canInherit,
  relicStatus,
  relicsAtHand,
  syncRelics,
} from './campaignRelics';
import { renderEntry } from './campaignText';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';
import { decodeCampaignArc, encodeCampaignArc } from './share';
import { parseStoredCampaigns } from './storedCampaigns';

const ENDS = ['kept', 'returned', 'destroyed', 'passed'] as const;

const theRelic = (state: CampaignState) => {
  const [[id, relic]] = Object.entries(state.relics!);
  return { id, relic };
};
const holder = (state: CampaignState, id: string) =>
  state.order.find((m) => state.members[m].items.includes(id));

/** The same state, to be changed freely. */
const copy = (state: CampaignState) => structuredClone(state);

describe('storied relics (spec 027 stage 3)', () => {
  it('starts without one, and gives older arcs none', () => {
    const { campaign, state } = relicCampaign('carried');
    expect(startState(campaign).relics).toBeUndefined();
    const older = {
      ...campaign,
      arcs: campaign.arcs.map((a) => ({ ...a, rules: 38 })),
      choices: campaign.choices.map(() => []),
    };
    expect(Object.keys(state.relics!)).toHaveLength(1);
    let played = { campaign: older as Campaign, state: startState(older) };
    const random = createRandom('older');
    for (let i = 0; i < 60 && played.state.pending?.kind !== 'arcEnd'; i++) {
      if (!played.state.pending) break;
      const open = played.state.pending.options.filter((o) => o.available);
      played = choose(played.campaign, played.state, random.pick(open).index);
      expect(played.state.relics).toBeUndefined();
    }
  });

  it('tells what it looks like when it is found, and serves like any other item', () => {
    const { campaign, state } = relicCampaign('carried');
    const { id } = theRelic(state);
    expect(holder(state, id)).toBeTruthy();
    const entry = state.history.find((e) =>
      e.effects.some((x) => x.kind === 'relic' && x.change === 'found'),
    )!;
    for (const locale of ['en', 'fr'] as const)
      expect(renderEntry(entry, state, campaign, locale, state.arc)).toContain(
        CAMPAIGN_TEXTS[locale].relics[id].look,
      );
    const data = CAMPAIGN.relics.find((r) => r.id === id)!;
    expect(data.bonus).toBeGreaterThan(0);
  });

  it('tells its scenes beside the hunt, never right after another aside', () => {
    const { state } = relicCampaign('choice');
    const scenes = state.history.filter((e) => e.kind === 'situation');
    let last: string | undefined;
    let aside = false;
    for (const e of scenes) {
      if (e.situationId === last) continue;
      const now = !!(e.relic || e.quest || e.trace);
      expect(now && aside && !!e.relic, e.situationId).toBe(false);
      last = e.situationId;
      aside = now;
    }
  });

  it('replays exactly, relics and all', () => {
    for (const end of ENDS) {
      const { campaign, state } = relicCampaign(end);
      expect(replay(campaign)).toEqual(state);
    }
  });

  it.each(ENDS)('does what was chosen: %s', (end) => {
    const { campaign, state } = relicCampaign(end);
    const [id] = Object.entries(state.relics!).find(([, r]) =>
      end === 'kept' ? r.kept : r.state === end,
    )!;
    expect(relicStatus(state, id)).toBe(end);
    expect(!!holder(state, id)).toBe(end === 'kept');
    expect(state.relics![id].told).toBe(3);
    // The next campaign may only meet what was passed on.
    const over = retireThrough(campaign, state);
    const left = tracesOf(over.campaign, over.state).filter(
      (t) => t.kind === 'relic',
    );
    expect(left.map((t) => t.relic)).toEqual(end === 'passed' ? [id] : []);
    for (const locale of ['en', 'fr'] as const) {
      const lines = epilogueChapters(over.campaign, over.state, locale)
        .flatMap((c) => c.paragraphs)
        .filter((p) => p.fact === `relic.${end}`);
      expect(lines, locale).toHaveLength(1);
      expect(lines[0].text).toBe(CAMPAIGN_TEXTS[locale].relics[id].ends[end]);
    }
  });

  it('shows in the journal what is known, and only that', () => {
    const { campaign, state } = relicCampaign('told');
    const { id } = theRelic(state);
    for (const locale of ['en', 'fr'] as const) {
      const { pieces, ends } = CAMPAIGN_TEXTS[locale].relics[id];
      const [relic] = relicsOf(campaign, state, locale);
      expect(relic.known).toEqual(pieces.slice(0, 1));
      const shown = [
        JSON.stringify(questOf(campaign, state, locale)),
        chronicleText(chronicleOf(campaign, state, locale)),
        chronicleHtml(chronicleOf(campaign, state, locale)),
      ];
      for (const text of shown) {
        expect(text).toContain(relic.title);
        for (const hidden of [...pieces.slice(1), ...Object.values(ends)])
          expect(text).not.toContain(hidden);
      }
    }
  });

  it('tells a story left unfinished without what was never found out', () => {
    const { campaign, state } = relicCampaign('told');
    const { id } = theRelic(state);
    const over = retireThrough(campaign, state);
    const { pieces } = CAMPAIGN_TEXTS.en.relics[id];
    const told = epilogueChapters(over.campaign, over.state, 'en')
      .flatMap((c) => c.paragraphs)
      .filter((p) => p.fact?.startsWith('relic.'));
    expect(told).toHaveLength(1);
    for (const piece of pieces.slice(1))
      expect(told[0].text).not.toContain(piece);
  });

  it('follows its carrier: an heir when they die, lost when they leave, waiting when they are taken', () => {
    const { state } = relicCampaign('told');
    const { id } = theRelic(state);
    const who = holder(state, id)!;
    const dead = copy(state);
    dead.members[who].status = 'dead';
    syncRelics(dead);
    expect(holder(dead, id)).not.toBe(who);
    expect(dead.history.at(-1)).toMatchObject({
      announce: 'relic-heir',
      relic: id,
    });
    const gone = copy(state);
    gone.members[who].status = 'gone';
    syncRelics(gone);
    expect(gone.relics![id].state).toBe('lost');
    expect(gone.history.at(-1)!.announce).toBe('relic-gone-with');
    const taken = copy(state);
    taken.members[who].status = 'captured';
    syncRelics(taken);
    expect(relicStatus(taken, id)).toBe('captive');
    expect(taken.history).toHaveLength(state.history.length);
  });

  it('is lost when sold or stolen, gone when broken, and told once', () => {
    const { state } = relicCampaign('told');
    const { id } = theRelic(state);
    const without = (how?: 'broken') => {
      const s = copy(state);
      const m = s.members[holder(s, id)!];
      m.items = m.items.filter((i) => i !== id);
      if (how) s.lost.push({ item: id, how, arc: 0, index: 0 } as never);
      syncRelics(s);
      syncRelics(s);
      return s;
    };
    expect(without().relics![id].state).toBe('lost');
    expect(without('broken').relics![id].state).toBe('gone');
    expect(without().history).toHaveLength(state.history.length + 1);
  });

  it('is never taken by a light cost, nor by a heavy one that spares it', () => {
    const { state } = relicCampaign('told');
    const { id } = theRelic(state);
    const s = copy(state);
    for (const m of s.order) s.members[m].items = [];
    const who = s.order[0];
    s.members[who].items = [id];
    const random = createRandom('cost');
    expect(itemToLose(s, random, who, false)).toBeUndefined();
    expect(itemToLose(s, random, who, true, true)).toBeUndefined();
    expect(itemToLose(s, random, who, true)?.item).toBe(id);
  });

  it('matters to an adversary who fears or wants it, once a little is known, and only in free hands', () => {
    const { campaign, state } = relicCampaign('told');
    const { id } = theRelic(state);
    const data = CAMPAIGN.relics.find((r) => r.id === id)!;
    const against = (villainId: string): Campaign => ({
      ...campaign,
      arcs: campaign.arcs.map((a) => ({ ...a, villainId })),
    });
    expect(relicsAtHand(against(data.fears[0]), state)).toMatchObject([
      { id, feared: true },
    ]);
    expect(relicsAtHand(against(data.wants[0]), state)).toMatchObject([
      { id, feared: false },
    ]);
    const other = CAMPAIGN.villains.find(
      (v) => ![...data.fears, ...data.wants].includes(v.id),
    )!;
    expect(relicsAtHand(against(other.id), state)).toEqual([]);
    const unknown = copy(state);
    unknown.relics![id].told = 0;
    expect(relicsAtHand(against(data.fears[0]), unknown)).toEqual([]);
    // The line names who carries it, and leaves nothing to fill.
    for (const [kind, villain] of [
      ['relicFears', data.fears[0]],
      ['relicWants', data.wants[0]],
    ] as const) {
      const s = copy(state);
      const entry = {
        ...s.history.at(-1)!,
        kind: 'announcement' as const,
        announce: 'prepared' as const,
        effects: [],
        relic: id,
        member: holder(s, id),
        prepared: { id: kind },
      };
      s.history.push(entry as never);
      for (const locale of ['en', 'fr'] as const) {
        const view = renderEntry(
          entry as never,
          s,
          against(villain),
          locale,
          s.arc,
        );
        expect(view.length).toBeGreaterThan(20);
        expect(view).not.toMatch(/[{}]|undefined/);
      }
    }
  });
});

describe('a relic handed on to a later campaign', () => {
  const [relic] = CAMPAIGN.relics;
  const trace: Trace = {
    ...legacyTrace('relic'),
    id: 'old:relic',
    relic: relic.id,
  };
  const company = withSeededRandom('heirs', () =>
    Array.from({ length: 3 }, () => generateRandomCharacter()),
  );
  const start = (seed: string): Campaign => {
    const started = startCampaign(company, seed);
    return {
      ...started,
      id: seed,
      arcs: [{ ...started.arcs[0], legacy: [trace] }],
    };
  };

  it('is met once, already known, and never found by chance', () => {
    for (let n = 0; n < 80; n++) {
      let campaign = start(`heir-${n}`);
      let state = startState(campaign);
      const random = createRandom(`heir:${n}`);
      for (let i = 0; i < 60 && state.pending?.kind !== 'arcEnd'; i++) {
        if (!state.pending) break;
        const open = state.pending.options.filter((o) => o.available);
        ({ campaign, state } = choose(
          campaign,
          state,
          random.pick(open).index,
        ));
        const mine = state.relics?.[relic.id];
        if (!mine) continue;
        expect(mine).toMatchObject({ told: 3, kept: true, inherited: true });
        const met = state.history.filter(
          (e) => e.relic === relic.id && e.trace,
        );
        expect(met.length).toBeGreaterThan(0);
        expect(situationById(met[0].situationId!)!.when!.trace!.kind).toBe(
          'relic',
        );
        for (const locale of ['en', 'fr'] as const)
          expect(relicsOf(campaign, state, locale)[0].known).toHaveLength(3);
        expect(canInherit(state, relic.id)).toBe(false);
        return;
      }
    }
    throw new Error('never met');
  });

  it('is kept by the storage and the links, and refused when unknown', () => {
    const campaign = start('kept');
    const stored = (c: Campaign) =>
      parseStoredCampaigns(JSON.stringify({ version: 1, campaigns: [c] }))
        .campaigns[0].arcs[0].legacy ?? [];
    expect(stored(campaign)[0]).toMatchObject({
      kind: 'relic',
      relic: relic.id,
    });
    const wrong = {
      ...campaign,
      arcs: [
        { ...campaign.arcs[0], legacy: [{ ...trace, relic: 'relic-nothing' }] },
      ],
    };
    expect(stored(wrong)).toEqual([]);
  });

  it('reads the same through a shared link', async () => {
    const campaign = start('link');
    const read = await decodeCampaignArc(await encodeCampaignArc(campaign, 0));
    const [first] = (read as { campaign: Campaign }).campaign.arcs;
    expect(first.legacy![0]).toMatchObject({ kind: 'relic', relic: relic.id });
  });
});
