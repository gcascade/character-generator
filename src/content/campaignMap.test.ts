import type { CampaignState, Stop } from '../types/campaign';
import {
  itineraryOf,
  labelRect,
  mapOf,
  mapSvg,
  overlaps,
  symbolRect,
} from './campaignMap';
import { replay } from './campaign';
import {
  playedCampaign,
  travelledCampaign,
} from '../../test/stubs/Campaign.stubs';

const withTrail = (state: CampaignState, trail: Stop[]): CampaignState => ({
  ...state,
  trail,
  arc: trail.at(-1)?.arc ?? 0,
});

describe('mapOf (spec 019)', () => {
  const { campaign, state } = playedCampaign(0);

  it('shows the starting place alone, current', () => {
    const map = mapOf(campaign, state);
    expect(map.places).toHaveLength(1);
    expect(map.places[0]).toMatchObject({ x: 0, y: 0, current: true, arc: 0 });
    expect(map.roads).toEqual([]);
  });

  it('links moves by roads, draws a place once and adds no road on a return', () => {
    const map = mapOf(
      campaign,
      withTrail(state, [
        { place: { kind: 'road', name: 0 }, arc: 0 },
        { place: { kind: 'forest', name: 1 }, arc: 0 },
        { place: { kind: 'road', name: 0 }, arc: 0 },
        { place: { kind: 'town', name: 2 }, arc: 0 },
      ]),
    );
    expect(map.places.map((p) => p.key)).toEqual([
      'road:0',
      'forest:1',
      'town:2',
    ]);
    expect(map.roads).toHaveLength(2);
    expect(map.roads.every((r) => r.kind === 'road')).toBe(true);
    expect(map.places.find((p) => p.key === 'town:2')).toMatchObject({
      current: true,
      size: expect.stringMatching(/village|town|city/),
    });
  });

  it('joins arcs with an arc link, and a road wins over it', () => {
    const trail: Stop[] = [
      { place: { kind: 'road', name: 0 }, arc: 0 },
      { place: { kind: 'forest', name: 1 }, arc: 0 },
      { place: { kind: 'marsh', name: 2 }, arc: 1 },
    ];
    const map = mapOf(campaign, withTrail(state, trail));
    expect(map.roads.map((r) => r.kind)).toEqual(['road', 'arc']);
    expect(map.places.find((p) => p.key === 'marsh:2')!.arc).toBe(1);
    const back = mapOf(
      campaign,
      withTrail(state, [
        ...trail,
        { place: { kind: 'forest', name: 1 }, arc: 1 },
      ]),
    );
    expect(
      back.roads.find((r) => r.to === 'marsh:2' || r.from === 'marsh:2')!.kind,
    ).toBe('road');
    expect(back.places.find((p) => p.key === 'forest:1')).toMatchObject({
      arc: 0,
      last: 1,
    });
  });

  it('is deterministic and keeps positions as the map grows', () => {
    const { campaign: played, state: end } = travelledCampaign(3);
    const full = mapOf(played, end);
    expect(mapOf(played, replay(played))).toEqual(full);
    for (let n = 1; n < end.trail.length; n++) {
      const prefix = mapOf(played, withTrail(end, end.trail.slice(0, n)));
      for (const p of prefix.places) {
        const later = full.places.find((q) => q.key === p.key)!;
        expect([later.x, later.y]).toEqual([p.x, p.y]);
      }
    }
  });

  it('never overlaps symbols and labels', () => {
    const { campaign: played, state: end } = travelledCampaign(4, 'crowded');
    const map = mapOf(played, end);
    const rects = map.places.map((p) => [
      symbolRect(p.x, p.y),
      labelRect(p.place, p.x, p.y),
    ]);
    rects.forEach((a, i) =>
      rects.slice(i + 1).forEach((b) => {
        for (const ra of a)
          for (const rb of b) expect(overlaps(ra, rb)).toBe(false);
      }),
    );
    for (const [symbol, label] of rects) {
      expect(symbol.x).toBeGreaterThanOrEqual(map.box.x);
      expect(label.x + label.width).toBeLessThanOrEqual(
        map.box.x + map.box.width,
      );
      expect(label.y + label.height).toBeLessThanOrEqual(
        map.box.y + map.box.height,
      );
    }
  });
});

describe('itineraryOf', () => {
  it('groups stops by arc and marks returns', () => {
    const { state } = playedCampaign(0);
    const itinerary = itineraryOf(
      withTrail(state, [
        { place: { kind: 'road', name: 0 }, arc: 0 },
        { place: { kind: 'forest', name: 1 }, arc: 0 },
        { place: { kind: 'road', name: 0 }, arc: 1 },
      ]),
    );
    expect(itinerary.map((g) => g.arc)).toEqual([0, 1]);
    expect(itinerary[1].places[0].known).toBe(true);
    expect(itinerary[0].places.map((p) => p.known)).toEqual([false, false]);
  });
});

describe('mapSvg', () => {
  it('draws a standalone, escaped SVG', () => {
    const { campaign, state } = travelledCampaign(2);
    const map = mapOf(campaign, state);
    const svg = mapSvg(map, () => '<Salt & Pepper>', 'Map "of" travels');
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(
      true,
    );
    expect(svg).toContain('&lt;Salt &amp; Pepper&gt;');
    expect(svg).toContain('aria-label="Map &quot;of&quot; travels"');
    expect(svg).not.toMatch(/var\(|https?:\/\/(?!www\.w3\.org)/);
    expect(svg.match(/<text/g)).toHaveLength(map.places.length);
  });
});
