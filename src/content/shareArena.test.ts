import {
  addParty,
  addRandom,
  emptySetup,
  randomLoadouts,
  simulate,
} from './arena';
import { generateParty } from './party';
import { createRandom } from './random';
import { arenaUrl, decodeArena, encodeArena } from './share';

const bigSetup = () => {
  let setup = emptySetup();
  for (let i = 0; i < 6; i++)
    setup = addParty(setup, generateParty({ size: 4 }), 'en');
  return randomLoadouts(addRandom(setup, 24), createRandom('share'));
};

describe('arena share links (spec 012 US5)', () => {
  it('gives the same match after a round trip, for 48 contestants (SC-006)', async () => {
    const setup = bigSetup();
    expect(setup.contestants).toHaveLength(48);
    const shared = await decodeArena(await encodeArena(setup));
    expect(shared).toBeDefined();
    expect(shared!.contestants.map((c) => c.id)).toEqual(
      setup.contestants.map((c) => c.id),
    );
    expect(shared!.contestants.map((c) => c.perks)).toEqual(
      setup.contestants.map((c) => c.perks),
    );
    expect(shared!.sides.map((s) => s.name)).toEqual(
      setup.sides.map((s) => s.name),
    );
    // Side ids are renamed by the link; the story is the same.
    const events = (s: typeof setup) =>
      simulate(s).rounds.map((r) =>
        r.events.map((e) => ({ ...e, before: undefined, after: undefined })),
      );
    expect(events(shared!)).toEqual(events(setup));
  });

  it('keeps a 48-contestant link under 8 KB', async () => {
    const url = await arenaUrl(bigSetup(), 'https://example.org/app/');
    expect(url).toMatch(/^https:\/\/example\.org\/app\/arena#a1\./);
    expect(url.length).toBeLessThan(8000);
  });

  it('refuses damaged or crafted data', async () => {
    const data = await encodeArena(bigSetup());
    expect(await decodeArena(data.slice(0, data.length / 2))).toBeUndefined();
    expect(await decodeArena('not-base64!')).toBeUndefined();
    const crafted = btoa('["x"]');
    expect(await decodeArena(crafted)).toBeUndefined();
  });

  it('keeps the figures of the arena, without their saved ids (spec 015)', async () => {
    const setup = {
      ...bigSetup(),
      figures: [
        {
          firstName: 'Mara',
          gender: 'Female' as const,
          occupation: 'Innkeeper' as const,
          sourceId: 'npc-1',
        },
        {
          firstName: 'Oswin',
          gender: 'Male' as const,
          occupation: 'Priest' as const,
        },
      ],
    };
    const shared = await decodeArena(await encodeArena(setup));
    expect(shared!.figures).toEqual([
      { firstName: 'Mara', gender: 'Female', occupation: 'Innkeeper' },
      { firstName: 'Oswin', gender: 'Male', occupation: 'Priest' },
    ]);
    // Links without figures are unchanged.
    const plain = await decodeArena(await encodeArena(bigSetup()));
    expect(plain!.figures).toBeUndefined();
  });

  it('keeps the themed arena, with or without figures (spec 016)', async () => {
    const themed = { ...bigSetup(), theme: 'desert' };
    expect((await decodeArena(await encodeArena(themed)))!.theme).toBe(
      'desert',
    );
    const both = {
      ...themed,
      figures: [
        {
          firstName: 'Mara',
          gender: 'Female' as const,
          occupation: 'Innkeeper' as const,
        },
      ],
    };
    const shared = await decodeArena(await encodeArena(both));
    expect(shared!.theme).toBe('desert');
    expect(shared!.figures).toHaveLength(1);
  });

  it('keeps the season, with or without a theme (maintainer feedback)', async () => {
    const seasonal = { ...bigSetup(), season: 'eclipse' };
    const shared = await decodeArena(await encodeArena(seasonal));
    expect(shared!.season).toBe('eclipse');
    expect(shared!.theme).toBeUndefined();
  });
});
