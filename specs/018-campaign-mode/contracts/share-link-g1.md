# Contract: Arc Share Link `#g1.`

`<app>/campaign#g1.<deflate-raw base64url of JSON array>`. The payload is a positional array:

| # | Content |
|---|---------|
| 0 | campaign seed |
| 1 | arc index |
| 2 | company at the arc's start: one entry per member, `[memberId, characterPayload, statePayload]`. `characterPayload` is the party link's member payload (six or nine refs). `statePayload` is `[status, skillDeltas, wounds, ailments, items]`, with indexes of skills, parts and ailments, and item slugs. |
| 3 | arc record: `[villainSlug, goalSlug, placeSlug?, cast[], recruits[]]`. Each cast entry is `[role index, npc payload]`, the npc payload being the `#n1.` one. |
| 4 | the arc's choices, as an array of option indexes |
| 5 | gold, reputation, attitudes and bonds at the arc's start (optional; zero when missing) |

Decoding validates every element with zod. Unknown slugs are replaced by ones of the same kind. A link that cannot be
read shows the "unreadable link" message. Later versions get a new prefix (`g2.`), and `g1.` is still read.
