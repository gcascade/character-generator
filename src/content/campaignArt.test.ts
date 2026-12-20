import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import ART from '../data/content/artFiles.json';
import { ARENA, CAMPAIGN } from './data';
import {
  buildingArt,
  itemArt,
  lieutenantArt,
  LIEUTENANT_FACES,
  sceneArt,
  sealArt,
  villainArt,
} from './campaignArt';

describe('campaign art (maintainer feedback)', () => {
  it('lists only pictures that exist, under known names', () => {
    for (const [folder, names] of Object.entries(ART)) {
      for (const name of names as string[]) {
        expect(existsSync(`public/images/${folder}/${name}.webp`), name).toBe(
          true,
        );
      }
    }
    const items = ARENA.items.map((i) => i.id.replace(/^item-/, ''));
    expect(items).toEqual(expect.arrayContaining(ART.items));
    expect(Object.keys(CAMPAIGN.buildings)).toEqual(
      expect.arrayContaining(ART.buildings),
    );
    const villains = CAMPAIGN.villains.map((v) =>
      v.id.replace(/^villain-/, ''),
    );
    expect(villains).toEqual(expect.arrayContaining(ART.villains));
    expect(LIEUTENANT_FACES).toEqual(expect.arrayContaining(ART.lieutenants));
  });

  it('gives every kind of place a banner, the same one for a place every time', () => {
    for (const kind of Object.keys(CAMPAIGN.places)) {
      const place = { kind, name: 3 } as Parameters<typeof sceneArt>[1];
      expect(sceneArt('seed', place)).toMatch(
        new RegExp(`scenes/${kind}-\\d\\.webp$`),
      );
      expect(sceneArt('seed', place)).toBe(sceneArt('seed', place));
    }
  });

  it('paints items, buildings and adversaries when their picture exists, else nothing', () => {
    expect(itemArt('item-rope')).toMatch(/items\/rope\.webp$/);
    expect(itemArt('item-nothing')).toBeUndefined();
    expect(buildingArt('tavern')).toMatch(/buildings\/tavern\.webp$/);
    expect(villainArt('villain-lantern-widow')).toMatch(
      /villains\/lantern-widow\.webp$/,
    );
    expect(villainArt('villain-nobody')).toBeUndefined();
    expect(sealArt('auto')).toBeUndefined();
    // A lieutenant keeps one face, whichever campaign it appears in.
    expect(lieutenantArt('lt-x-1')).toBe(lieutenantArt('lt-x-1'));
  });
});
