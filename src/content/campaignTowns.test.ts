import { describe, expect, it } from 'vitest';
import {
  livingTownCampaign,
  playedCampaign,
} from '../../test/stubs/Campaign.stubs';
import type { CampaignState, Place } from '../types/campaign';
import { CAMPAIGN, CAMPAIGN_TEXTS } from './data';
import {
  applyRegard,
  factionsOf,
  fallRuler,
  greetingsOf,
  moodOf,
  parseRulerKey,
  peopleKey,
  factionKey,
  refusalOf,
  regardWho,
  regardWord,
  rulerHere,
  rulerKey,
  rulerName,
  rulerOf,
  townData,
  townFits,
  townMemberFits,
  townPriceFactor,
} from './campaignTowns';
import { firstNamesFor } from './template';

const town = (name: number): Place => ({ kind: 'town', name });
const TOWNS = CAMPAIGN.towns.map((_, i) => town(i));

describe('living towns: data (spec 021 stage 5)', () => {
  it('gives every town a people and districts covering its buildings once', () => {
    for (const [i, data] of CAMPAIGN.towns.entries()) {
      expect(data.people, `town ${i}`).toBeTruthy();
      const covered = (data.districts ?? []).flatMap((d) => d.buildings);
      expect([...covered].sort(), `town ${i}`).toEqual(
        [...data.buildings].sort(),
      );
      // A town never distrusts its own people.
      expect(data.distrusts ?? []).not.toContain(data.people);
      for (const id of data.factions ?? []) {
        expect(
          CAMPAIGN.factions.some((f) => f.id === id),
          id,
        ).toBe(true);
      }
    }
  });

  it('names every faction in both languages, French names starting with "la"', () => {
    for (const f of CAMPAIGN.factions) {
      expect(CAMPAIGN_TEXTS.en.living.factions[f.id], f.id).toBeTruthy();
      expect(CAMPAIGN_TEXTS.fr.living.factions[f.id], f.id).toMatch(/^la /);
    }
  });
});

describe('living towns: rulers', () => {
  const { campaign } = playedCampaign(0);

  it('draws the same ruler for a seed and town, and varies across seeds', () => {
    for (const place of TOWNS) {
      expect(rulerOf(campaign, place)).toEqual(rulerOf(campaign, place));
    }
    const kinds = new Set(
      Array.from(
        { length: 40 },
        (_, n) =>
          rulerOf({ ...campaign, seed: `s${n}` }, town(1))?.kind ?? 'none',
      ),
    );
    expect(kinds.size).toBeGreaterThan(2);
  });

  it('gives person rulers a name of their people and bodies a council name', () => {
    for (let n = 0; n < 60; n++) {
      for (const place of TOWNS) {
        const ruler = rulerOf({ ...campaign, seed: `r${n}` }, place);
        if (!ruler) continue;
        if (ruler.kind === 'council' || ruler.kind === 'merchants') {
          expect(ruler.body).toBeGreaterThanOrEqual(0);
          expect(rulerName(ruler, 'fr')).toMatch(/^l[ea] /);
        } else {
          expect(firstNamesFor(ruler.people!, ruler.gender!)).toContain(
            ruler.name,
          );
          expect(rulerName(ruler, 'en')).toContain(`${ruler.name}, `);
          expect(rulerName(ruler, 'fr')).not.toMatch(/\{|\|/);
        }
      }
    }
  });

  it('never draws a persecuting ruler right after a fall', () => {
    for (let n = 0; n < 200; n++) {
      const ruler = rulerOf({ ...campaign, seed: `f${n}` }, town(2), 1);
      expect(ruler?.rule).not.toBe('persecuting');
    }
  });

  it('parses the key a ruler is remembered by', () => {
    expect(parseRulerKey(rulerKey(town(7), 2))).toEqual({
      place: town(7),
      falls: 2,
    });
    expect(parseRulerKey('people:Elf')).toBeUndefined();
  });

  it('brings a new reign after a fall', () => {
    let found = false;
    for (let n = 0; n < 40 && !found; n++) {
      const { campaign: c, state } = livingTownCampaign();
      const seeded = { ...c, seed: `fall${n}` };
      if (!rulerHere(seeded, state)) continue;
      expect(fallRuler(seeded, state)).toEqual([
        { kind: 'rulerFell', town: 'town:1' },
      ]);
      expect(state.marks.falls['town:1']).toBe(1);
      found = true;
    }
    expect(found).toBe(true);
  });
});

describe('living towns: regard', () => {
  it('reads regard in words', () => {
    expect([-2, -1, 0, 1, 2].map(regardWord)).toEqual([
      'hated',
      'shunned',
      'neutral',
      'liked',
      'honoured',
    ]);
  });

  it('moves the town people’s regard within −2..+2', () => {
    const { campaign, state } = livingTownCampaign();
    expect(applyRegard(campaign, state, { people: 'town', by: -1 })).toEqual([
      { kind: 'regard', key: 'people:Human', value: -1, by: -1 },
    ]);
    applyRegard(campaign, state, { people: 'town', by: -5 });
    expect(state.marks.regard['people:Human']).toBe(-2);
    expect(applyRegard(campaign, state, { people: 'town', by: -1 })).toEqual(
      [],
    );
  });

  it('turns the town’s standing where many peoples live', () => {
    const { campaign, state } = livingTownCampaign(2);
    expect(applyRegard(campaign, state, { people: 'town', by: 1 })).toEqual([
      { kind: 'standing', town: 'town:2', value: 1, by: 1 },
    ]);
  });

  it('resolves a faction kind to the scene’s faction, else the town’s', () => {
    const { campaign, state } = livingTownCampaign();
    expect(
      applyRegard(campaign, state, { faction: 'ring', by: 1 }, 'knife-ring'),
    ).toEqual([{ kind: 'regard', key: 'faction:knife-ring', value: 1, by: 1 }]);
    expect(applyRegard(campaign, state, { faction: 'temple', by: -1 })).toEqual(
      [{ kind: 'regard', key: 'faction:grey-chapter', value: -1, by: -1 }],
    );
  });

  it('does nothing in arcs before rules 11', () => {
    const { campaign, state } = playedCampaign(0, 10);
    const copy = structuredClone(state) as CampaignState;
    copy.place = town(1);
    expect(applyRegard(campaign, copy, { people: 'Elf', by: 1 })).toEqual([]);
  });

  it('names who remembers the company', () => {
    const { campaign } = livingTownCampaign();
    expect(regardWho(campaign, 'people:Dwarf', 'en')).toBe('Dwarves');
    expect(regardWho(campaign, 'faction:iron-watch', 'fr')).toBe(
      'La Garde de Fer',
    );
  });
});

describe('living towns: doors, prices, mood', () => {
  it('lets a hating faction shut the building it holds', () => {
    const { campaign, state } = livingTownCampaign(1, {
      [factionKey('lantern-guild')]: -2,
    });
    expect(refusalOf(campaign, state, town(1), 'guildHall')).toBe('faction');
    expect(refusalOf(campaign, state, town(1), 'blacksmith')).toBeUndefined();
  });

  it('lets hating townsfolk shut some buildings, not all, drawn per campaign', () => {
    let shut = 0;
    let open = 0;
    for (let n = 0; n < 30; n++) {
      const { campaign, state } = livingTownCampaign(1, {
        [peopleKey('Human')]: -2,
      });
      const seeded = { ...campaign, seed: `shun${n}` };
      for (const b of townData(town(1)).buildings) {
        if (refusalOf(seeded, state, town(1), b) === 'shunned') shut++;
        else open++;
      }
    }
    expect(shut).toBeGreaterThan(0);
    expect(open).toBeGreaterThan(0);
  });

  it('sells cheaper to kin, dearer to the distrusted and where the townsfolk hate the company', () => {
    const { campaign, state } = livingTownCampaign();
    const plain = townPriceFactor(campaign, state, ['Elf']);
    expect(townPriceFactor(campaign, state, ['Human'])).toBeLessThan(plain);
    expect(townPriceFactor(campaign, state, ['Orc'])).toBeGreaterThan(plain);
    state.marks.regard[peopleKey('Human')] = -2;
    expect(townPriceFactor(campaign, state, ['Elf'])).toBeGreaterThan(plain);
  });

  it('feels the streets’ mood from the ruler and the regard', () => {
    const { campaign, state } = livingTownCampaign();
    const moods = new Set<string>();
    for (let n = 0; n < 60; n++) {
      moods.add(moodOf({ ...campaign, seed: `m${n}` }, state, town(1)));
    }
    expect(moods.size).toBeGreaterThan(2);
  });

  it('greets kin and shows distrust', () => {
    expect(
      greetingsOf(town(1), [
        { id: 'a', race: 'Human' },
        { id: 'b', race: 'Orc' },
        { id: 'c', race: 'Dwarf' },
      ]),
    ).toEqual({ kin: ['a'], distrusted: ['b'] });
  });
});

describe('living towns: scene conditions', () => {
  it('reads ruler, regard and faction conditions', () => {
    const { campaign, state } = livingTownCampaign();
    const ruler = rulerHere(campaign, state);
    expect(townFits(campaign, state, { ruler: 'none' })).toBe(!ruler);
    expect(townFits(campaign, state, { townFaction: 'ring' })).toBe(true);
    expect(townFits(campaign, state, { regard: 'shunned' })).toBe(false);
    state.marks.regard[peopleKey('Human')] = -1;
    expect(townFits(campaign, state, { regard: 'shunned' })).toBe(true);
    expect(factionsOf(town(0)).map((f) => f.kind)).not.toContain('ring');
  });

  it('names kin and the distrusted', () => {
    const { state } = livingTownCampaign();
    expect(townMemberFits(state, { kin: true }, 'Human')).toBe(true);
    expect(townMemberFits(state, { kin: true }, 'Orc')).toBe(false);
    expect(townMemberFits(state, { distrusted: true }, 'Orc')).toBe(true);
  });
});
