import { describe, expect, it } from 'vitest';
import {
  eiraKragnir,
  eryndorThorne,
  korvusBlackiron,
} from '../../test/stubs/Character.stubs';
import type { CampaignState } from '../types/campaign';
import { choose, replay, startCampaign, startState } from './campaign';
import { CAMPAIGN_TEXTS } from './data';
import { chronicleHtml, chronicleOf, chronicleText } from './campaignChronicle';
import { escapeHtml } from './arenaChronicle';
import { exitOf, leavingLine, settingOf } from './campaignText';
import {
  endedArcCampaign,
  retireThrough,
  travelledCampaign,
} from '../../test/stubs/Campaign.stubs';
import { questOf } from './campaignQuest';
import { epilogueChapters, epilogueOf, fateOf } from './campaignEpilogue';
import { createRandom } from './random';

/** A campaign played through two arcs, then retired. */
const finished = (seed = 'chronicle') => {
  let campaign = startCampaign(
    [
      { ...korvusBlackiron, id: 'korvus' },
      { ...eryndorThorne, id: 'eryndor', firstName: 'Eryn<dor>' },
      { ...eiraKragnir, id: 'eira' },
    ],
    seed,
  );
  let state: CampaignState = startState(campaign);
  const random = createRandom(`${seed}:choices`);
  for (let n = 0; n < 3000 && state.pending && !state.ending; n++) {
    if (state.pending.kind === 'arcEnd') {
      if (state.arc >= 1) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    ({ campaign, state } = choose(campaign, state, random.pick(open).index));
  }
  return retireThrough(campaign, state);
};

describe('campaign chronicle (spec 018 US4)', () => {
  it.each(['en', 'fr'] as const)(
    'tells every decision, roll and narrator line in %s',
    (locale) => {
      const { campaign, state } = finished();
      const chronicle = chronicleOf(campaign, state, locale);
      expect(chronicle.arcs.length).toBe(state.arc + 1);
      // Spec 026: the last act is told after the arcs.
      expect(chronicle.lastAct?.lines.length).toBeGreaterThan(2);
      const lines = [
        ...chronicle.arcs.flatMap((a) => a.lines),
        ...chronicle.lastAct!.lines,
      ];
      const situations = state.history.filter((e) => e.kind === 'situation');
      expect(lines.filter((l) => l.kind === 'choice')).toHaveLength(
        situations.length,
      );
      const announcements = state.history.filter(
        (e) => e.kind === 'announcement',
      ).length;
      expect(
        lines.filter((l) => l.kind === 'narrator').length,
      ).toBeGreaterThanOrEqual(announcements);
      for (const line of lines) {
        expect(line.text).not.toMatch(/\{\w+\}|undefined/);
      }
      expect(chronicle.ending).toBeTruthy();
      // Spec 026: the epilogue by chapters, every member in the last one.
      expect(
        chronicle.epilogue.map((c) => c.paragraphs.map((p) => p.text)),
      ).toEqual(
        epilogueChapters(campaign, state, locale).map((c) =>
          c.paragraphs.map((p) => p.text),
        ),
      );
      expect(chronicle.epilogue.at(-1)!.paragraphs).toHaveLength(
        state.order.length,
      );
      expect(chronicle.facts.length).toBeGreaterThanOrEqual(5);
      const text = chronicleText(chronicle);
      expect(text).toContain(`# ${chronicle.title}`);
      expect(text).toContain(`## ${chronicle.labels.epilogue}`);
    },
  );

  it('writes a standalone page with every text escaped', () => {
    const { campaign, state } = finished();
    const html = chronicleHtml(chronicleOf(campaign, state, 'en'), (id) =>
      id === 'm1' ? 'https://example.org/k.png' : undefined,
    );
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain('Eryn&lt;dor&gt;');
    expect(html).not.toContain('Eryn<dor>');
    expect(html).toContain('src="https://example.org/k.png"');
  });

  it.each(['en', 'fr'] as const)(
    'draws the map and lists the itinerary by arc in %s (spec 019)',
    (locale) => {
      const { campaign, state } = finished();
      const chronicle = chronicleOf(campaign, state, locale);
      expect(chronicle.itinerary).toHaveLength(state.arc + 1);
      expect(chronicle.itinerary.flatMap((g) => g.places)).toHaveLength(
        state.trail.length,
      );
      const text = chronicleText(chronicle);
      expect(text).toContain(`## ${chronicle.labels.itinerary}`);
      expect(text).toContain(`### ${chronicle.itinerary[1].title}`);
      const html = chronicleHtml(chronicle);
      expect(html).toContain('<section class="map">');
      expect(html).toContain('<svg xmlns="http://www.w3.org/2000/svg"');
      // Offline: no image or font fetched for the map.
      const map = html.slice(html.indexOf('<section class="map">'));
      expect(map.slice(0, map.indexOf('</section>'))).not.toMatch(
        /href=|url\(|src=/,
      );
    },
  );

  it('has no epilogue while the campaign goes on', () => {
    const campaign = startCampaign([korvusBlackiron], 'ongoing');
    const chronicle = chronicleOf(campaign, startState(campaign), 'en');
    expect(chronicle.epilogue).toEqual([]);
    expect(chronicle.ending).toBeUndefined();
  });
});

describe('campaign epilogues (spec 018 FR-006o)', () => {
  it.each(['en', 'fr'] as const)(
    'names every member once, by their fate, in %s',
    (locale) => {
      const { campaign, state } = finished('epilogue');
      const epilogue = epilogueOf(campaign, state, locale);
      expect(epilogue.map((e) => e.member)).toEqual(state.order);
      for (const e of epilogue) {
        expect(e.fate).toBe(fateOf(state, e.member));
        const name = campaign.company
          .concat(campaign.arcs.flatMap((a) => a.recruits ?? []))
          .find((m) => m.id === e.member)!.character.firstName;
        expect(e.parts[0]).toContain(name);
        for (const part of e.parts) expect(part).not.toMatch(/\{\w+\}/);
      }
    },
  );

  it('is the same every time, and tells betrayals apart from departures', () => {
    const { campaign, state } = finished('epilogue');
    expect(epilogueOf(campaign, state, 'en')).toEqual(
      epilogueOf(campaign, state, 'en'),
    );
    const copy = structuredClone(state);
    const [first, second] = copy.order;
    copy.members[first].status = 'gone';
    copy.members[second].status = 'gone';
    copy.history.push({
      kind: 'situation',
      chosen: 0,
      outcome: 'auto',
      effects: [{ kind: 'betrayed', member: second }],
      index: 9999,
    });
    expect(fateOf(copy, first)).toBe('gone');
    expect(fateOf(copy, second)).toBe('betrayed');
    const fates = epilogueOf(campaign, copy, 'fr').map((e) => e.fate);
    expect(fates.slice(0, 2)).toEqual(['gone', 'betrayed']);
  });

  it.each(['en', 'fr'] as const)(
    'tells arcs act by act, and older arcs as before, in %s (spec 020)',
    (locale) => {
      // An arc that went as far as the confrontation (a trail can also go cold before it).
      const confronted = (seed: string) => {
        const played = finished(seed);
        const first = played.state.history.findIndex(
          (e) => e.kind === 'arcEnd',
        );
        return played.state.history
          .slice(0, first)
          .some((e) => e.announce === 'act-confrontation')
          ? played
          : undefined;
      };
      const { campaign, state } = [
        'chronicle',
        'chronicle-2',
        'chronicle-3',
        'chronicle-4',
      ]
        .map(confronted)
        .find(Boolean)!;
      const chronicle = chronicleOf(campaign, state, locale, 'classic');
      const acts = CAMPAIGN_TEXTS[locale].acts;
      const headings = chronicle.arcs[0].lines
        .filter((l) => l.kind === 'act')
        .map((l) => l.text);
      expect(headings).toEqual([
        acts.lead.name,
        acts.hunt.name,
        acts.confrontation.name,
      ]);
      expect(chronicleText(chronicle)).toContain(`### ${acts.hunt.name}`);
      expect(chronicleHtml(chronicle)).toContain('<h3 class="act">');
      const old = {
        ...campaign,
        arcs: campaign.arcs.map((arc) => {
          const copy = { ...arc };
          delete copy.rules;
          return copy;
        }),
      };
      const before = chronicleOf(old, replay(old), locale, 'classic');
      expect(before.arcs[0].lines.some((l) => l.kind === 'act')).toBe(false);
    },
  );

  it.each(['en', 'fr'] as const)(
    'lists what was learned in each arc, as facts, in %s (spec 020 stage 2)',
    (locale) => {
      const { campaign, state } = finished();
      const chronicle = chronicleOf(campaign, state, locale, 'classic');
      chronicle.arcs.forEach((arc, n) => {
        const found = state.cluesFound[n] ?? [];
        expect(arc.learned ?? []).toHaveLength(found.length);
        for (const fact of arc.learned ?? []) {
          expect(fact).not.toMatch(/\{|\d/);
          expect(chronicleText(chronicle)).toContain(`- ${fact}`);
        }
      });
      const learned = chronicle.arcs.find((a) => a.learned);
      if (learned) {
        expect(chronicleText(chronicle)).toContain(
          `### ${chronicle.labels.learned}`,
        );
      }
    },
  );
});

describe('campaign chronicle, stage 3 (spec 020)', () => {
  it('tells settings, exits and leavings, escaped in the page', () => {
    const { campaign, state } = travelledCampaign(2, 'chronicle-sky');
    const lines = state.history.flatMap((_, i) => [
      settingOf(campaign, state, i, 'en'),
      exitOf(state, campaign, i, 'en'),
      leavingLine(campaign, state, i, 'en'),
    ]);
    const told = lines.filter((l): l is string => !!l);
    expect(told.length).toBeGreaterThan(5);
    const text = chronicleText(chronicleOf(campaign, state, 'en'));
    for (const line of told) expect(text).toContain(line);
    const html = chronicleHtml(chronicleOf(campaign, state, 'fr'));
    const fr = state.history
      .map((_, i) => leavingLine(campaign, state, i, 'fr'))
      .filter((l): l is string => !!l);
    for (const line of fr) expect(html).toContain(escapeHtml(line));
  });

  it('lists the side leads still open under their arc, escaped in the page (spec 020 stage 5)', () => {
    // These seeded choices leave side leads open at the end of the arc.
    const { campaign, state } = endedArcCampaign('side:4');
    const side = questOf(campaign, state, 'en').sideQuests;
    expect(side.length).toBeGreaterThan(0);
    const chronicle = chronicleOf(campaign, state, 'en');
    expect(chronicle.arcs[0].side).toEqual(side.map((q) => q.text));
    const text = chronicleText(chronicle);
    expect(text).toContain('### Side leads');
    for (const q of side) expect(text).toContain(`- ${q.text}`);
    const html = chronicleHtml(chronicle);
    for (const q of side) expect(html).toContain(escapeHtml(q.text));
  });
});
