# Data Model: Campaign Map

All of it is computed; nothing is stored or shared.

## Stop (engine, `src/types/campaign.ts`)

| Field | Type | Notes |
|-------|------|-------|
| `place` | `Place` | `{ kind, name }` as in the engine |
| `arc` | `number` | arc in which the company arrived |

`CampaignState.trail: Stop[]`: every arrival in order (arc starts and crossroads destinations; a camp or a town visit
adds nothing). Older campaigns get it by replay.

## MapPlace (`src/content/campaignMap.ts`)

| Field | Type | Notes |
|-------|------|-------|
| `key` | `string` | `${kind}:${name}`, unique |
| `place` | `Place` | |
| `size` | `TownSize?` | towns only (`townOf(place).size`) |
| `arc` | `number` | arc first reached |
| `order` | `number` | discovery order (0-based) |
| `last` | `number` | latest arc in which the company stood there |
| `icon` | `string` | painted icon `<kind or size>-<n>`, variant seeded by `${seed}:map:icon:<key>` |
| `x`, `y` | `number` | abstract units, fixed once placed |
| `current` | `boolean` | the company's place (or where the tale ended) |

## MapRoad

| Field | Type | Notes |
|-------|------|-------|
| `from`, `to` | `string` | place keys, unordered pair, unique |
| `arc` | `number` | latest arc that used it (for emphasis) |
| `kind` | `'road' \| 'arc'` | `arc` = dashed link between the end of an arc and the start of the next |

A road and an arc link between the same pair: the road wins.

## CampaignMap

`{ places: MapPlace[]; roads: MapRoad[]; box: { x, y, width, height }; arc: number; ended: boolean }`

## Itinerary

`{ arc: number; places: { place: Place; size?: TownSize; known: boolean }[] }[]`: every stop in order, grouped by arc
(`known` = reached before). Used for the text alternative and the text chronicle.

## Invariants (tested)

- every place in `trail` appears once in `places`; `places.length` = distinct places of the trail;
- consecutive stops in one arc with different places are joined by a `road`;
- no two symbol boxes and no label box with a symbol box overlap;
- `mapOf` on a longer trail keeps the positions of every place of a shorter prefix.
