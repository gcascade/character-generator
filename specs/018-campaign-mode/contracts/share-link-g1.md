# Contract: Arc Share Link `#g1.`

`<app>/campaign#g1.<deflate-raw base64url of JSON array>`. The link carries the campaign's **inputs** up to the shared
arc, never its state: the receiver replays them with `replay`, so the arc reads exactly as the sender played it
(research R16). The payload is a positional array:

| #   | Content                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0   | campaign seed                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 1   | start season index (`startSeason`, 0 when missing)                                                                                                                                                                                                                                                                                                                                                                             |
| 2   | campaign name                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 3   | starting company: one entry per member, `[memberId, characterPayload, joinedArc, origin]`. `characterPayload` is the arena/party member payload (six or nine refs, no portrait, no saved id); `origin` is 0 (starting company), 1 (`collection`) or 2 (`generated`).                                                                                                                                                           |
| 4   | arcs 0…n: `[villainSlug, goalSlug, placeId \| null, recruits[], cast[]]`. Slugs drop the `villain-` / `goal-` prefix. Recruits use the member entry above. Each cast entry is `[castId, npcPayload, roleIndex, saved]`: `npcPayload` is the `#n1.` one, `roleIndex` an index of `CAST_ROLES` (append only), `saved` 1 when the side character came from My collection (decoded as `sourceId: 'shared'`, nothing else travels). |
| 5   | choices per arc (option indexes, each at most `MAX_OPTIONS` = 99). An earlier arc stops at its end: the choice that began the next arc is left out.                                                                                                                                                                                                                                                                            |
| 6   | 1 when the campaign was retired and the last arc is shared, else 0                                                                                                                                                                                                                                                                                                                                                             |

Decoding validates every element with zod, then the whole campaign with the stored-campaign schema (unknown villains
and goals are drawn again from the seed). A link that cannot be read shows "This campaign link cannot be read."
The shared arc is the last one in the payload. The view is read-only; "Start my own campaign with this company" starts
a new campaign (new seed) with the company of that arc, without ids or portraits. Later versions get a new prefix
(`g2.`), and `g1.` is still read.

Spec 020 adds an optional 6th element `rules` to each arc entry: see
[the addendum](../../020-campaign-plot/contracts/share-link-g1.md).
