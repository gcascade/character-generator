/**
 * Campaign plot simulations (spec 020): 1,000 arcs played with random choices, read act by act.
 */
import type { Campaign, CampaignState, Entry } from '../types/campaign';
import {
  choose,
  isClimax,
  situationById,
  startCampaign,
  startState,
} from './campaign';
import { PLOT_RULES } from './campaignPlot';
import {
  exitOf,
  leavingLine,
  sceneEnded,
  settingOf,
  skyCounted,
} from './campaignText';
import { seasonOf } from './campaign';
import { CAMPAIGN } from './data';
import { generateRandomCharacter } from './generate';
import { createRandom, withSeededRandom } from './random';

const T = CAMPAIGN.tuning;
const ARCS = 3;
// A few campaigns end early (the whole company falls), so a few more than 1,000 / 3 are played.
// Spec 022 stage 4: deadlier defeats end a few more campaigns early.
const CAMPAIGNS = 360;

const play = (i: number) => {
  const random = createRandom(`plot:${i}`);
  const company = withSeededRandom(`plot:company:${i}`, () =>
    Array.from({ length: 1 + random.int(6) }, () => generateRandomCharacter()),
  );
  let campaign: Campaign = startCampaign(company, `plot:seed:${i}`);
  let state: CampaignState = startState(campaign);
  for (let guard = 0; guard < 900 && !state.ending && state.pending; guard++) {
    if (state.pending.kind === 'arcEnd') {
      // After the arc against the mastermind (spec 023) only the last act is left, which belongs to no arc.
      if (state.arc + 1 >= ARCS || state.pending.options[0].id === 'end') break;
      ({ campaign, state } = choose(campaign, state, 0));
      continue;
    }
    const open = state.pending.options.filter((o) => o.available);
    const leave = open.find(
      (o) => o.service === 'leave' || o.service === 'back',
    );
    const picked = leave && random.next() < 0.4 ? leave : random.pick(open);
    ({ campaign, state } = choose(campaign, state, picked.index));
  }
  return { campaign, state };
};

/** Each arc's entries. */
const arcsOf = (state: CampaignState) => {
  const arcs: Entry[][] = [[]];
  for (const e of state.history) {
    arcs.at(-1)!.push(e);
    if (e.kind === 'arcEnd') arcs.push([]);
  }
  return arcs.filter((a) => a.length);
};

/** A situation begun (errands are outside the arc's count; spec 021 stage 5: town scenes count too). */
const begun = (e: Entry) => {
  // Rules 20: a duel exchange can come back to the climax's first node; it does not begin a scene.
  if (
    e.kind !== 'situation' ||
    // Rules 38: a known way in opens the confrontation on a node of its own.
    (e.node !== 'start' && e.node !== 'way') ||
    e.duel?.text === 'exchange'
  )
    return false;
  // Errands, personal quest scenes (spec 023) and relics (spec 027) are told outside the arc's pace, and so are camp talks (they belong
  // to the vigils and the arcs' starts).
  const situation = situationById(e.situationId!)!;
  return (
    situation.kind !== 'errand' &&
    !situation.when?.thread &&
    !e.relic &&
    !situation.camp
  );
};

describe('campaign plot simulations (spec 020)', () => {
  const runs = Array.from({ length: CAMPAIGNS }, (_, i) => play(i));

  it('plays every arc in three acts, announced, vigils first, ended by its pace (spec 021)', () => {
    let arcs = 0;
    let finished = 0;
    for (const { campaign, state } of runs) {
      arcsOf(state).forEach((entries, arc) => {
        arcs++;
        expect(campaign.arcs[arc].rules).toBe(PLOT_RULES);
        const counts = { lead: 0, hunt: 0, confrontation: 0 };
        let act: keyof typeof counts = 'lead';
        let vigils = 0;
        let vigilOpen = false;
        let noReturn = false;
        for (const e of entries) {
          // Stage 2: the point of no return comes before the confrontation's vigil.
          if (e.kind === 'noReturn') {
            expect(act).toBe('hunt');
            noReturn = e.option === 'strike';
          }
          // Spec 021 stage 1: the company strikes, or the scheme forces the confrontation.
          if (e.kind === 'vigil' && act === 'hunt') {
            const forced = entries.some(
              (x) => x.announce === 'scheme-complete',
            );
            expect(noReturn || forced, 'struck or forced').toBe(true);
          }
          if (e.kind === 'vigil') {
            vigils++;
            vigilOpen = true;
            expect(e.act).toBe(act === 'lead' ? 'hunt' : 'confrontation');
          }
          if (e.kind === 'announcement' && e.announce?.startsWith('act-')) {
            // The vigil came first, and acts go in order.
            expect(vigilOpen).toBe(true);
            vigilOpen = false;
            const next = e.announce.slice(4) as keyof typeof counts;
            expect(next).toBe(act === 'lead' ? 'hunt' : 'confrontation');
            act = next;
          }
          if (begun(e)) {
            const situation = situationById(e.situationId!)!;
            counts[act]++;
            // The confrontation is never a surprise; roaming bosses stay in the hunt.
            expect(isClimax(situation), e.situationId).toBe(
              act === 'confrontation',
            );
            if (situation.kind === 'boss' && !isClimax(situation)) {
              expect(act).toBe('hunt');
            }
          }
        }
        const ended =
          entries.some((e) => e.kind === 'arcEnd') ||
          (arc === state.arc && state.pending?.kind === 'arcEnd');
        // Spec 024 (rules 28): a company too late at the lair has no confrontation either.
        const cold = entries.some(
          (e) =>
            e.announce === 'trail-cold' || e.announce === 'rival-lair-late',
        );
        if (ended && !cold) {
          finished++;
          expect(vigils).toBe(2);
          // Graded rules: the lead may end after any scene, never before the first.
          expect(counts.lead).toBeGreaterThanOrEqual(
            campaign.arcs[arc].rules! >= 12 ? 1 : T.pace.leadMin,
          );
          expect(counts.hunt).toBeGreaterThanOrEqual(1);
          expect(counts.confrontation).toBe(1);
          // No drawn length: only the hidden ceiling bounds the arc.
          expect(counts.lead + counts.hunt).toBeLessThanOrEqual(
            T.pace.paceCeiling,
          );
        } else if (ended) {
          // A cold trail (or the rivals' victory before the company came) ends the arc before any confrontation.
          finished++;
          expect(counts.confrontation).toBe(0);
        }
      });
    }
    expect(arcs).toBeGreaterThanOrEqual(1000);
    expect(finished).toBeGreaterThan(800);
  });

  it('talks by the fire in every way, and keeps every kind of watch', () => {
    const talks = new Set<string>();
    const watches = new Set<string>();
    for (const { state } of runs) {
      for (const e of state.history) {
        if (e.kind === 'vigil') {
          talks.add(
            !e.other
              ? 'alone'
              : e.effects.some((x) => x.kind === 'reveal')
                ? 'secret'
                : e.effects.some((x) => x.kind === 'bond' && x.value < 0)
                  ? 'apart'
                  : 'closer',
          );
        }
        if (e.kind === 'watch') watches.add(e.outcome);
      }
    }
    expect([...talks].sort()).toEqual(['alone', 'apart', 'closer', 'secret']);
    expect(watches.size).toBe(4);
  });

  it('tells every ended scene with its exit or its leaving, in 2–5 lines (stage 3)', () => {
    const started = performance.now();
    let scenes = 0;
    for (const { campaign, state } of runs) {
      state.history.forEach((e, i) => {
        if (e.kind !== 'situation' || !sceneEnded(state, i)) return;
        if (isClimax(situationById(e.situationId!)!)) return;
        const next = state.history
          .slice(i + 1)
          .find((n) => n.kind !== 'announcement');
        if (!next || next.kind === 'arcEnd') return;
        scenes += 1;
        const exit = exitOf(state, campaign, i, 'en');
        const leaving = leavingLine(campaign, state, i, 'en');
        // Second playtest: an exit that already leaves the scene needs no farewell, and an exit that only repeats the
        // farewell is left out; one of them is always told, in both languages.
        expect(exit ?? leaving, e.situationId).toBeDefined();
        expect(
          exitOf(state, campaign, i, 'fr') ??
            leavingLine(campaign, state, i, 'fr'),
        ).toBeDefined();
        // The scene's last decision: setting (once), scene text, outcome, exit and leaving.
        let first = i;
        while (
          first > 0 &&
          state.history[first - 1].kind === 'situation' &&
          state.history[first - 1].situationId === e.situationId
        )
          first -= 1;
        const lines =
          (first === i && settingOf(campaign, state, i, 'en') ? 1 : 0) +
          (first === i ? 1 : 0) +
          (exit ? 1 : 0) +
          (leaving ? 1 : 0) +
          1;
        expect(lines).toBeGreaterThanOrEqual(2);
        expect(lines).toBeLessThanOrEqual(5);
      });
    }
    expect(scenes).toBeGreaterThan(3000);
    expect(performance.now() - started).toBeLessThan(20000);
  });

  it('shows every sky in the seasons it fits, and weighs rolls only under a told sky (stage 3)', () => {
    const seen = new Set<string>();
    for (const { campaign, state } of runs) {
      state.history.forEach((e, i) => {
        if (!e.sky) return;
        const season = seasonOf(campaign, e.day ?? 0);
        if (season !== 'winter') expect(e.sky.weather).not.toBe('snow');
        seen.add(`${season}:${e.sky.time}`);
        seen.add(`${season}:${e.sky.weather}`);
        if (!skyCounted(e).length) return;
        // The scene's first entry (the narrator may speak between two of its decisions).
        let first = i;
        for (let j = i - 1; j >= 0; j--) {
          const before = state.history[j];
          if (before.kind === 'announcement') continue;
          if (
            before.kind !== 'situation' ||
            before.situationId !== e.situationId
          )
            break;
          first = j;
        }
        // Second playtest: a sky already told at the same place is not told again; it was told when it came.
        while (first > 0 && !settingOf(campaign, state, first, 'en'))
          first -= 1;
        expect(settingOf(campaign, state, first, 'en')).toBeDefined();
        expect(state.history[first].sky).toEqual(e.sky);
      });
    }
    for (const season of Object.keys(
      T.sky.weights,
    ) as (keyof typeof T.sky.weights)[]) {
      const w = T.sky.weights[season];
      for (const [time, weight] of Object.entries(w.time))
        if (weight > 0)
          expect(seen, `${season}:${time}`).toContain(`${season}:${time}`);
      for (const [weather, weight] of Object.entries(w.weather))
        if (weight > 0)
          expect(seen, `${season}:${weather}`).toContain(
            `${season}:${weather}`,
          );
    }
  });
});
