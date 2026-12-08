# Contract: campaign map module and component

## `src/content/campaignMap.ts`

```ts
mapOf(campaign: Campaign, state: CampaignState): CampaignMap   // pure, seeded by `${campaign.seed}:map:<order>`
itineraryOf(state: CampaignState): Itinerary
mapSvg(map: CampaignMap, label: (p: MapPlace) => string, title: string): string   // standalone, print palette, escaped
```

- Same `campaign` + same `state.trail` → identical result (deep equal).
- Positions depend only on the seed and the discovery order, never on the language.

## `CampaignMap` component (`src/components/campaign/campaignMap/`)

Props: `{ map: CampaignMap; locale?: never }` (labels come from `useT` / `useLocale` and `placeName`).

- Renders an SVG (`role="img"`, `aria-label` from `campaign.map.label`) inside a scroll container, plus a visually
  hidden ordered list of the itinerary.
- Each place: focusable, tooltip `{name}`, kind, size for towns, "Reached in arc {arc}"; current place marked with
  `aria-current="location"`.
- Never renders untaken destinations, arc lengths, discontent or tolerance.

## Chronicle

- `chronicleHtml` adds `<section class="map">` with the inline SVG from `mapSvg` (no external resource).
- `chronicleText` adds `## Itinerary` (`## Itinéraire`) with one sub-list per arc.
