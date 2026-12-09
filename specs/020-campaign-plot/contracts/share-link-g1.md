# Contract addendum: `#g1.` arc entries carry `rules`

Spec 018's [share-link-g1](../../018-campaign-mode/contracts/share-link-g1.md) stays in force. One change, at stage 1:

| Element              | Before                                                         | After                                                                         |
| -------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 4 (arcs), each entry | `[villainSlug, goalSlug, placeId \| null, recruits[], cast[]]` | the same, plus an optional 6th element `rules` (integer ≥ 0). Omitted when 0. |

- Links written before spec 020 have no 6th element: their arcs decode with `rules` 0 and replay as they were told.
- The decoder accepts 5 or 6 elements, validates `rules` with zod (integer, 0..`PLOT_RULES`, clamped above).
- The prefix stays `g1.`: the payload grows by an optional trailing element, as the arena's links did for figures,
  themes and seasons.
