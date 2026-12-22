/**
 * Spec 020 stage 5 over many arcs: marks are made, shown, come back and are remembered; nothing about them is wrong
 * in any campaign, and every campaign replays exactly.
 */
import {
  choose,
  replay,
  situationById,
  startCampaign,
  startState,
} from './campaign';
import { renderDecision, renderEntry } from './campaignText';
import { markLines } from '../../test/stubs/Campaign.stubs';
import { questOf } from './campaignQuest';
import {
  injuriesOf,
  MAX_INJURIES,
  openFavours,
  standingOf,
} from './campaignMarks';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';
import type { Campaign, CampaignState, Entry } from '../types/campaign';

const T = CAMPAIGN.tuning;

type Seen = {
  barredRefused: boolean;
  favourShownWithoutFavour: boolean;
};

const play = (i: number, arcs: number) => {
  const random = createRandom(`marks:${i}`);
  const company = withSeededRandom(`marks:company:${i}`, () =>
    Array.from({ length: 2 + random.int(5) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `marks:seed:${i}`);
  let state: CampaignState = startState(campaign);
  const seen: Seen = { barredRefused: true, favourShownWithoutFavour: false };
  for (let guard = 0; guard < 500 && !state.ending; guard++) {
    const pending = state.pending!;
    if (pending.kind === 'arcEnd') {
      if (state.arc + 1 >= arcs) break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    // A barred town keeps every building shut (rules < 12); with graded rules, a door shut for the town's standing
    // needs a standing below zero.
    if (
      pending.kind === 'town' &&
      (state.graded
        ? (state.marks.standing[`town:${state.town!.place.name}`] ?? 0) >= 0 &&
          pending.options.some((o) => o.reason === 'barred')
        : standingOf(state, state.town!.place) === 'barred' &&
          pending.options.some((o) => o.building && o.available))
    ) {
      seen.barredRefused = false;
    }
    // A favour's option only shows while someone owes the company one.
    if (pending.kind === 'situation' && state.situation) {
      const node = situationById(state.situation.id)?.nodes[
        state.situation.node
      ];
      const shown = pending.options.filter(
        (o) => !o.hidden && node?.options[o.index]?.favour,
      );
      if (shown.length && !openFavours(state, 'owed').length) {
        seen.favourShownWithoutFavour = true;
      }
    }
    const options = pending.options.filter((o) => o.available);
    const leave = options.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked =
      leave && random.next() < 1 / 3 ? leave : random.pick(options);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return { campaign, state, seen };
};

describe('marks over many arcs (spec 020 stage 5)', () => {
  const runs = Array.from({ length: 300 }, (_, i) => play(i, 3));

  const effects = (state: CampaignState) =>
    state.history.flatMap((e) => e.effects);
  const scenes = (state: CampaignState) =>
    state.history.filter(
      (e): e is Entry & { situationId: string } =>
        e.kind === 'situation' && !!e.situationId && e.node !== undefined,
    );

  it('makes every kind of mark, and brings each back in a later scene', () => {
    const made = new Set<string>();
    const back = new Set<string>();
    for (const { state } of runs) {
      for (const e of effects(state)) made.add(e.kind);
      for (const e of scenes(state)) {
        const when = situationById(e.situationId)?.when ?? {};
        for (const key of [
          'debt',
          'favour',
          'standing',
          'rival',
          'omen',
          'injury',
        ] as const)
          if (when[key]) back.add(key);
      }
    }
    for (const kind of [
      'injury',
      'debt',
      'favour',
      'standing',
      'rival',
      'omen',
    ])
      expect(made, kind).toContain(kind);
    for (const kind of ['debt', 'favour', 'rival', 'omen', 'injury'])
      expect(back, kind).toContain(kind);
  });

  it('fulfils an omen only after it was told, and some scenes later', () => {
    let fulfilled = 0;
    for (const { state } of runs) {
      for (const omen of state.marks.omens) {
        if (!omen.fulfilled) continue;
        fulfilled++;
        const told = state.history.findIndex(
          (e) => e.announce === 'omen' && e.omen === omen.id,
        );
        const came = state.history.findIndex(
          (e) => e.announce === 'omen-fulfilled' && e.omen === omen.id,
        );
        expect(told).toBeGreaterThanOrEqual(0);
        expect(came).toBeGreaterThan(told);
        const between = state.history
          .slice(told, came)
          .filter((e) => e.kind === 'situation' && e.node === 'start').length;
        // Graded rules: never the scene right after the omen, then likelier with each scene.
        expect(between).toBeGreaterThanOrEqual(
          state.graded ? 1 : T.omenAfter - 1,
        );
      }
    }
    expect(fulfilled).toBeGreaterThan(0);
  });

  it('never brings back a settled debt or a used favour, never injures twice the same way', () => {
    let comebacks = 0;
    for (const { state } of runs) {
      // Follow the debts and favours as the story told them: a scene waiting for one finds it open.
      let open = 0;
      const favours = { owed: 0, owing: 0 };
      for (const e of state.history) {
        const when =
          e.kind === 'situation' && e.situationId && e.node === 'start'
            ? situationById(e.situationId)?.when
            : undefined;
        if (when?.debt) {
          comebacks++;
          expect(open, e.situationId).toBeGreaterThan(0);
        }
        if (when?.favour) expect(favours[when.favour]).toBeGreaterThan(0);
        for (const x of e.effects) {
          if (x.kind === 'debt') open += x.state === 'open' ? 1 : -1;
          if (x.kind === 'favour') favours[x.way] += x.used ? -1 : 1;
        }
        expect(open).toBeGreaterThanOrEqual(0);
        expect(favours.owed).toBeGreaterThanOrEqual(0);
        expect(favours.owing).toBeGreaterThanOrEqual(0);
      }
      for (const id of state.order) {
        const injuries = injuriesOf(state, id);
        // The cap only holds before rules 13 (since then, the chance of another injury fades instead).
        if ((state.rules ?? 0) < 13) {
          expect(injuries.length).toBeLessThanOrEqual(MAX_INJURIES);
        }
        expect(new Set(injuries.map((i) => i.id)).size).toBe(injuries.length);
      }
    }
    expect(comebacks).toBeGreaterThan(0);
  });

  it('keeps barred towns shut, and favour options for when a favour is owed', () => {
    for (const { seen } of runs) {
      expect(seen.barredRefused).toBe(true);
      expect(seen.favourShownWithoutFavour).toBe(false);
    }
  });

  it('tells every mark in words, with no digits and nothing left to fill', () => {
    for (const { campaign, state } of runs.slice(0, 60)) {
      for (const locale of ['en', 'fr'] as const) {
        for (const e of state.history.filter(
          (x) => x.kind === 'announcement' || x.creditor || x.rival,
        )) {
          const view = renderEntry(e, state, campaign, locale, state.arc);
          expect(view).not.toMatch(/\{[^{}]*\}/);
        }
        const quest = questOf(campaign, state, locale);
        for (const side of quest.sideQuests) {
          expect(side.text, side.kind).toBeTruthy();
          expect(side.text).not.toMatch(/\d|\{/);
        }
        for (const line of markLines(campaign, state, locale))
          expect(line).not.toMatch(/\d|\{/);
        const view = renderDecision(state, campaign, locale);
        if (view) expect(view.text).not.toMatch(/\{[^{}]*\}/);
      }
    }
  });

  it('replays each campaign exactly', () => {
    for (const { campaign, state } of runs.slice(0, 40)) {
      expect(replay(campaign)).toEqual(state);
    }
  });
});
