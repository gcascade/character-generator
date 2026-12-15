/**
 * Spec 021 stage 6 (rules 14): hamlets and a capital only in new arcs, districts to walk between, incidents, and an
 * adversary whose lair is in a town.
 */
import { describe, expect, it } from 'vitest';
import {
  noReturnCampaign,
  playedCampaign,
  townCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { Campaign, CampaignState } from '../types/campaign';
import {
  choose,
  crossroadsFor,
  situationById,
  step,
  townDecision,
  townOf,
} from './campaign';
import { CAMPAIGN } from './data';

const NEW_TOWNS = CAMPAIGN.towns.flatMap((t, i) => (t.since ? [i] : []));
const CAPITAL = CAMPAIGN.towns.findIndex((t) => t.size === 'capital');
const HAMLET = CAMPAIGN.towns.findIndex((t) => t.size === 'hamlet');

/** The towns offered at a crossroads over many seeds, for arcs of these rules. */
const townsOffered = (rules: number) => {
  const names = new Set<number>();
  for (let n = 0; n < 60; n++) {
    const { campaign, state } = playedCampaign(0, rules);
    for (let turn = 1; turn < 12; turn++) {
      const s = { ...state, turn, places: [] };
      const ways = crossroadsFor(s, {
        ...campaign,
        seed: `${campaign.seed}:${n}`,
      });
      for (const o of ways.options) {
        const place = o.destination?.place;
        if (place?.kind === 'town') names.add(place.name);
      }
    }
  }
  return names;
};

/** Walks to a district by its id; returns the state after. */
const walk = (campaign: Campaign, state: CampaignState, district: string) => {
  const row = state.pending!.options.findIndex(
    (o) => o.service === 'district' && o.district === district,
  );
  expect(row).toBeGreaterThanOrEqual(0);
  return step(state, campaign, row);
};

describe('places (rules 14)', () => {
  it('adds hamlets, villages and a capital, never offered to older arcs', () => {
    expect(NEW_TOWNS.length).toBeGreaterThan(0);
    expect(CAPITAL).toBeGreaterThanOrEqual(12);
    expect(HAMLET).toBeGreaterThanOrEqual(12);
    const older = townsOffered(13);
    expect(NEW_TOWNS.some((i) => older.has(i))).toBe(false);
    const newer = townsOffered(14);
    expect(NEW_TOWNS.some((i) => newer.has(i))).toBe(true);
  });

  it('gives larger places more districts', () => {
    const districts = (size: string) =>
      Math.max(
        ...CAMPAIGN.towns
          .filter((t) => t.size === size)
          .map((t) => t.districts?.length ?? 0),
      );
    expect(districts('hamlet')).toBe(1);
    expect(districts('capital')).toBeGreaterThan(districts('city'));
  });
});

describe('districts (rules 14)', () => {
  it('asks a capital’s visitors where to go first, then lists that district’s buildings', () => {
    const { campaign, state } = townCampaign(CAPITAL, true);
    const first = state.pending!.options;
    const districts = CAMPAIGN.towns[CAPITAL].districts!;
    expect(first.filter((o) => o.service === 'district')).toHaveLength(
      districts.length,
    );
    expect(first.some((o) => o.building && o.service !== 'sneak')).toBe(false);
    expect(first.at(-1)?.service).toBe('leave');

    const target = districts.find((d) => d.buildings.length > 1)!;
    const there = walk(campaign, state, target.id);
    if (there.pending?.kind !== 'town') return; // an incident broke out
    const buildings = there.pending.options
      .filter((o) => o.building && !o.service)
      .map((o) => o.building);
    expect(buildings.sort()).toEqual([...target.buildings].sort());
    expect(
      there.pending.options.filter((o) => o.service === 'district'),
    ).toHaveLength(districts.length - 1);
    expect(there.history.at(-1)?.district).toBe(target.id);
  });

  it('lets a full day of walking pass, never a step', () => {
    const { campaign, state } = townCampaign(CAPITAL, true);
    const ids = CAMPAIGN.towns[CAPITAL].districts!.map((d) => d.id);
    let current = state;
    const day = state.day;
    const walks = 24 / CAMPAIGN.tuning.hubs.districtHours;
    for (let i = 0; i < walks; i++) {
      if (current.pending?.kind !== 'town') break;
      const here = current.town?.district;
      current = walk(
        campaign,
        current,
        ids.find((id) => id !== here)!,
      );
      if (i < walks - 1) expect(current.day).toBe(day);
    }
    if (current.history.filter((e) => e.district).length === walks) {
      expect(current.day).toBe(day + 1);
    }
  });

  it('keeps a hamlet to its few buildings, with no district to walk to', () => {
    const { campaign, state } = townCampaign(HAMLET, true);
    const options = townDecision(state, campaign).options;
    expect(options.some((o) => o.service === 'district')).toBe(false);
    expect(options.filter((o) => o.building && !o.service).length).toBe(
      CAMPAIGN.towns[HAMLET].buildings.length,
    );
  });

  it('keeps older arcs to the whole list of buildings', () => {
    const { campaign, state } = townCampaign(1);
    const options = townDecision(state, campaign).options;
    expect(options.some((o) => o.service === 'district')).toBe(false);
  });
});

describe('incidents (rules 14)', () => {
  it('break out on some walks, in districts they belong to', () => {
    const seen = new Set<string>();
    for (let n = 0; n < 80; n++) {
      const { campaign, state } = townCampaign(CAPITAL, true);
      const seeded = { ...campaign, seed: `${campaign.seed}:incident:${n}` };
      const district = CAMPAIGN.towns[CAPITAL].districts![n % 6].id;
      const after = walk(seeded, state, district);
      const id = after.situation?.id;
      if (!id || !CAMPAIGN.incidents.includes(id)) continue;
      seen.add(id);
      const incident = situationById(id)!;
      if (incident.districts) expect(incident.districts).toContain(district);
      expect(after.situation?.inTown).toBe(true);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('always lets the company stay out, and some choices lead to the adversary', () => {
    let clues = 0;
    for (const id of CAMPAIGN.incidents) {
      const options = situationById(id)!.nodes.start.options;
      expect(options.some((o) => o.outcomes.auto)).toBe(true);
      if (
        options.some((o) =>
          Object.values(o.outcomes).some((r) =>
            r?.effects.some((e) => 'clue' in e),
          ),
        )
      )
        clues += 1;
    }
    expect(clues).toBeGreaterThan(2);
  });
});

describe('a lair in a town (rules 14)', () => {
  it('takes the confrontation to the adversary’s town, which takes the outcome to heart', () => {
    const { campaign, state } = noReturnCampaign();
    const lairs = CAMPAIGN.villains.filter((v) => v.lair === 'town');
    expect(lairs.length).toBeGreaterThan(0);
    const arcs = campaign.arcs.map((a, i) =>
      i === state.arc ? { ...a, villainId: lairs[0].id } : a,
    );
    let played = { campaign: { ...campaign, arcs }, state };
    played = choose(played.campaign, played.state, 0);
    for (let n = 0; n < 60 && !played.state.lairTown; n++) {
      if (!played.state.pending || played.state.ending) break;
      played = choose(played.campaign, played.state, 0);
    }
    const lair = played.state.lairTown!;
    expect(lair.place.kind).toBe('town');
    expect(played.state.place).toEqual(lair.place);
    expect(played.state.history.some((e) => e.announce === 'lair-town')).toBe(
      true,
    );
    if (lair.district) {
      expect(townOf(lair.place).buildings.length).toBeGreaterThan(0);
    }
    for (let n = 0; n < 60 && played.state.pending?.kind !== 'arcEnd'; n++) {
      if (!played.state.pending || played.state.ending) break;
      played = choose(played.campaign, played.state, 0);
    }
    if (played.state.pending?.kind === 'arcEnd') {
      expect(
        played.state.history.some(
          (e) =>
            e.announce === 'lair-town-won' || e.announce === 'lair-town-lost',
        ),
      ).toBe(true);
    }
  });
});
