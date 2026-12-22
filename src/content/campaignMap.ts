import type {
  Campaign,
  CampaignState,
  Place,
  PlaceKind,
  TownSize,
} from '../types/campaign';
import { escapeHtml } from './arenaChronicle';
import { townOf } from './campaignVisit';
import { CAMPAIGN_TEXTS } from './data';
import { createRandom } from './random';

// --- Model (data-model.md) --------------------------------------------------------

export type MapPlace = {
  key: string;
  place: Place;
  size?: TownSize;
  /** Arc in which the company first reached it. */
  arc: number;
  /** Latest arc in which the company stood there. */
  last: number;
  /** Discovery order (0-based). */
  order: number;
  /** The painted icon (`public/images/map/<icon>.webp`), a variant drawn from the seed. */
  icon: string;
  x: number;
  y: number;
  current: boolean;
};

export type MapRoad = {
  from: string;
  to: string;
  /** Latest arc that used it. */
  arc: number;
  /** `arc`: the company travelled off-screen between two arcs. */
  kind: 'road' | 'arc';
  /** Sideways bend of the drawn curve, as a share of its length (−0.15..0.15). */
  bend: number;
};

export type MapBox = { x: number; y: number; width: number; height: number };

export type CampaignMap = {
  places: MapPlace[];
  roads: MapRoad[];
  box: MapBox;
  /** The arc the company is in. */
  arc: number;
  /** The tale is over (the current place is where it ended). */
  ended: boolean;
};

export type Itinerary = {
  arc: number;
  places: { place: Place; size?: TownSize; known: boolean }[];
}[];

// --- Geometry (research R2), in pixels at the map's fixed scale --------------------

/** Distance from the place the company came from. */
export const STEP = 140;
/** Distance between the end of an arc and the start of the next. */
export const ARC_STEP = 190;
export const SYMBOL = 56;
export const LABEL_HEIGHT = 16;
export const LABEL_GAP = 4;
/** Estimated width of a label character at 12 px. */
export const CHAR_WIDTH = 6.8;
const PAD = 6;
const MARGIN = 16;
const TRIES = 24;
const WIDENINGS = 12;

type Rect = { x: number; y: number; width: number; height: number };

const capitalized = (text: string) =>
  text.charAt(0).toLocaleUpperCase() + text.slice(1);

/** The place's title in a language (the map's label). */
export const mapLabel = (place: Place, locale: 'en' | 'fr') =>
  capitalized(
    CAMPAIGN_TEXTS[locale].places[place.kind]?.[place.name] ?? place.kind,
  );

const labelWidth = (place: Place) =>
  Math.max(mapLabel(place, 'en').length, mapLabel(place, 'fr').length) *
  CHAR_WIDTH;

export const symbolRect = (x: number, y: number): Rect => ({
  x: x - SYMBOL / 2,
  y: y - SYMBOL / 2,
  width: SYMBOL,
  height: SYMBOL,
});

/** The label sits under the symbol, centred; its width fits the longer of the English and French names. */
export const labelRect = (place: Place, x: number, y: number): Rect => {
  const width = labelWidth(place);
  return {
    x: x - width / 2,
    y: y + SYMBOL / 2 + LABEL_GAP,
    width,
    height: LABEL_HEIGHT,
  };
};

export const overlaps = (a: Rect, b: Rect, pad = 0) =>
  a.x < b.x + b.width + pad &&
  b.x < a.x + a.width + pad &&
  a.y < b.y + b.height + pad &&
  b.y < a.y + a.height + pad;

/** Whether the segment a→b passes through the rectangle (Liang–Barsky). */
const crosses = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  r: Rect,
): boolean => {
  const dx = bx - ax;
  const dy = by - ay;
  let t0 = 0;
  let t1 = 1;
  const edges: [number, number][] = [
    [-dx, ax - r.x],
    [dx, r.x + r.width - ax],
    [-dy, ay - r.y],
    [dy, r.y + r.height - ay],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return false;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
};

const keyOf = (place: Place) => `${place.kind}:${place.name}`;

/** Painted icons per kind and town size (spec 019): `<id>-<n>`, n from 1. */
export const ICON_VARIANTS: Record<GlyphId, number> = {
  road: 2,
  forest: 3,
  mountain: 3,
  marsh: 2,
  river: 2,
  coast: 2,
  ruins: 3,
  village: 2,
  town: 2,
  city: 2,
};

/** The icon of a place: always the same variant for the same place in the same campaign. */
export const iconOf = (seed: string, place: Place) => {
  const id: GlyphId =
    place.kind === 'town' ? mapSize(townOf(place).size) : place.kind;
  const n = createRandom(`${seed}:map:icon:${keyOf(place)}`).int(
    ICON_VARIANTS[id],
  );
  return `${id}-${n + 1}`;
};

// --- Layout -------------------------------------------------------------------------

type Placed = { place: Place; x: number; y: number; rects: Rect[] };

/** A new place's position: near the place the company came from, away from everything drawn (R2). */
const placeNear = (
  seed: string,
  order: number,
  place: Place,
  from: Placed | undefined,
  distance: number,
  placed: Placed[],
): { x: number; y: number } => {
  if (!from) return { x: 0, y: 0 };
  const random = createRandom(`${seed}:map:${order}`);
  const start = random.next() * Math.PI * 2;
  // Try angles around a random heading, nearest first, then a little farther.
  const angles = Array.from({ length: TRIES }, (_, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    return start + side * Math.ceil(i / 2) * ((Math.PI * 2) / TRIES);
  });
  let fallback = { x: from.x + distance, y: from.y };
  for (let w = 0; w < WIDENINGS; w++) {
    const d = distance + w * (STEP / 2);
    for (const angle of angles) {
      const x = Math.round(from.x + Math.cos(angle) * d);
      const y = Math.round(from.y + Math.sin(angle) * d);
      const own = [symbolRect(x, y), labelRect(place, x, y)];
      const free = placed.every(
        (p) =>
          p.rects.every((r) => own.every((o) => !overlaps(o, r, PAD))) &&
          (p === from || !crosses(from.x, from.y, x, y, p.rects[0])),
      );
      if (free) return { x, y };
      if (w === 0 && angle === angles[0]) fallback = { x, y };
    }
  }
  return fallback;
};

/** The map of the company's travels (spec 019): pure, seeded, positions never move once drawn. */
export const mapOf = (
  campaign: Campaign,
  state: CampaignState,
): CampaignMap => {
  const trail = state.trail ?? [];
  const placed = new Map<string, Placed>();
  const places = new Map<string, MapPlace>();
  const roads = new Map<string, MapRoad>();
  trail.forEach((stop, i) => {
    const key = keyOf(stop.place);
    const previous = i > 0 ? trail[i - 1] : undefined;
    const fromKey = previous && keyOf(previous.place);
    const known = places.get(key);
    if (known) {
      known.last = stop.arc;
    } else {
      const order = places.size;
      const from = fromKey ? placed.get(fromKey) : undefined;
      const distance = previous && previous.arc !== stop.arc ? ARC_STEP : STEP;
      const { x, y } = placeNear(
        campaign.seed,
        order,
        stop.place,
        from,
        distance,
        [...placed.values()],
      );
      placed.set(key, {
        place: stop.place,
        x,
        y,
        rects: [symbolRect(x, y), labelRect(stop.place, x, y)],
      });
      places.set(key, {
        key,
        place: stop.place,
        ...(stop.place.kind === 'town' && { size: townOf(stop.place).size }),
        arc: stop.arc,
        last: stop.arc,
        order,
        icon: iconOf(campaign.seed, stop.place),
        x,
        y,
        current: false,
      });
    }
    if (!previous || !fromKey || fromKey === key) return;
    const pair = [fromKey, key].sort();
    const id = pair.join('|');
    const kind = previous.arc === stop.arc ? 'road' : 'arc';
    const road = roads.get(id);
    if (road) {
      road.arc = Math.max(road.arc, stop.arc);
      if (kind === 'road') road.kind = 'road';
      return;
    }
    const random = createRandom(`${campaign.seed}:map:road:${id}`);
    roads.set(id, {
      from: pair[0],
      to: pair[1],
      arc: stop.arc,
      kind,
      bend: Math.round((random.next() * 0.3 - 0.15) * 100) / 100,
    });
  });
  const last = trail.at(-1);
  if (last) places.get(keyOf(last.place))!.current = true;
  const rects = [...placed.values()].flatMap((p) => p.rects);
  const minX = Math.min(0, ...rects.map((r) => r.x)) - MARGIN;
  const minY = Math.min(0, ...rects.map((r) => r.y)) - MARGIN;
  const maxX = Math.max(0, ...rects.map((r) => r.x + r.width)) + MARGIN;
  const maxY = Math.max(0, ...rects.map((r) => r.y + r.height)) + MARGIN;
  return {
    places: [...places.values()],
    roads: [...roads.values()],
    box: { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
    arc: state.arc,
    ended: Boolean(state.ending),
  };
};

/** Every stop in order, grouped by arc (the text alternative and the text chronicle). */
export const itineraryOf = (state: CampaignState): Itinerary => {
  const seen = new Set<string>();
  const out: Itinerary = [];
  for (const stop of state.trail ?? []) {
    const key = keyOf(stop.place);
    let group = out.at(-1);
    if (!group || group.arc !== stop.arc) {
      group = { arc: stop.arc, places: [] };
      out.push(group);
    }
    group.places.push({
      place: stop.place,
      ...(stop.place.kind === 'town' && { size: townOf(stop.place).size }),
      known: seen.has(key),
    });
    seen.add(key);
  }
  return out;
};

// --- Drawing (shared by the component and the chronicle) ------------------------------

/** Hamlets and the capital (spec 021 stage 6) are drawn as villages and cities until painted. */
type MapSize = 'village' | 'town' | 'city';

export const mapSize = (size: TownSize): MapSize =>
  size === 'hamlet' ? 'village' : size === 'capital' ? 'city' : size;

export type GlyphId = Exclude<PlaceKind, 'town'> | MapSize;

/** Line drawings in a 24 × 24 box centred on 0, 0 (stroked, never filled). */
export const GLYPHS: Record<GlyphId, string[]> = {
  road: ['M0 11V-10', 'M0-8H8L11-5.5L8-3H0', 'M0 0H-8L-11 2.5L-8 5H0'],
  forest: ['M-11 7L-5-6L1 7Z', 'M-2 7L5-10L12 7Z', 'M-5 7V11', 'M5 7V11'],
  mountain: ['M-12 9L-4-6L1 2L5-10L12 9Z', 'M2.6-5L5-10L7.4-5'],
  marsh: [
    'M-11 7H11',
    'M-7 11H7',
    'M-6 7V-5',
    'M0 7V-9',
    'M6 7V-3',
    'M-6-5L-8.5-8',
    'M6-3L8.5-6',
  ],
  river: [
    'M-11-6Q-8.25-9-5.5-6T0-6T5.5-6T11-6',
    'M-11 0Q-8.25-3-5.5 0T0 0T5.5 0T11 0',
    'M-11 6Q-8.25 3-5.5 6T0 6T5.5 6T11 6',
  ],
  coast: [
    'M-10-11C-3-7-7 1 1 3S10 7 11 11',
    'M-11 2Q-8.5 0-6 2T-1 2',
    'M-11 8Q-8.5 6-6 8T-1 8',
  ],
  ruins: [
    'M-11 10H11',
    'M-8 10V-5',
    'M-4 10V-5',
    'M-10-5H-2',
    'M3 10V1',
    'M7 10V-2',
    'M1.5 1.5L8.5-2.5',
  ],
  village: ['M-6 10V0L0-6L6 0V10Z', 'M-1.5 10V5H1.5V10'],
  town: ['M-11 10V1L-5.5-4L0 1V10Z', 'M0 10V-3L5.5-8L11-3V10Z', 'M4 10V5H7V10'],
  city: [
    'M-11 10V-6H-6V10Z',
    'M6 10V-6H11V10Z',
    'M-6 10V0H6V10Z',
    'M-2 10V5H2V10',
    'M-11-6V-9H-9.3V-7.5H-7.7V-9H-6V-6',
    'M6-6V-9H7.7V-7.5H9.3V-9H11V-6',
  ],
};

export const glyphOf = (place: MapPlace): GlyphId =>
  place.place.kind === 'town'
    ? mapSize(place.size ?? 'town')
    : place.place.kind;

/** A road as a gentle curve between two places, stopping `trim` short of each (the icon's edge). */
export const roadPath = (a: MapPlace, b: MapPlace, bend: number, trim = 0) => {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const cx = Math.round(mx - (b.y - a.y) * bend);
  const cy = Math.round(my + (b.x - a.x) * bend);
  // Each end moves toward the control point (the curve's tangent there).
  const end = (x: number, y: number) => {
    const d = Math.hypot(cx - x, cy - y) || 1;
    const t = Math.min(trim, d / 2) / d;
    return `${Math.round(x + (cx - x) * t)} ${Math.round(y + (cy - y) * t)}`;
  };
  return `M${end(a.x, a.y)}Q${cx} ${cy} ${end(b.x, b.y)}`;
};

/** The map as a standalone SVG for the chronicle page: black ink, prints in black and white (R3). */
export const mapSvg = (
  map: CampaignMap,
  label: (place: MapPlace) => string,
  title: string,
) => {
  const e = escapeHtml;
  const byKey = new Map(map.places.map((p) => [p.key, p]));
  const { x, y, width, height } = map.box;
  const roads = map.roads
    .map((r) => {
      const d = roadPath(
        byKey.get(r.from)!,
        byKey.get(r.to)!,
        r.bend,
        SYMBOL / 2,
      );
      const dash = r.kind === 'arc' ? ' stroke-dasharray="2 6"' : '';
      return `<path d="${d}" fill="none" stroke="#555" stroke-width="2" stroke-linecap="round"${dash}/>`;
    })
    .join('');
  const places = map.places
    .map((p) => {
      const ring = p.current
        ? `<circle r="${SYMBOL / 2 + 4}" fill="none" stroke="#000" stroke-width="2"/>`
        : '';
      const glyph = GLYPHS[glyphOf(p)].map((d) => `<path d="${d}"/>`).join('');
      return (
        `<g transform="translate(${p.x} ${p.y})">${ring}` +
        `<circle r="${SYMBOL / 2}" fill="#fff" stroke="#000" stroke-width="1.5"/>` +
        `<g fill="none" stroke="#000" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" transform="scale(1.5)">${glyph}</g>` +
        `<text y="${SYMBOL / 2 + LABEL_GAP + 12}" text-anchor="middle" font-size="12" stroke="#fff" stroke-width="3" paint-order="stroke"${p.current ? ' font-weight="bold"' : ''}>${e(label(p))}</text></g>`
      );
    })
    .join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${e(title)}" viewBox="${x} ${y} ${width} ${height}" width="${width}" height="${height}" style="max-width:100%;height:auto">` +
    `${roads}${places}</svg>`
  );
};
