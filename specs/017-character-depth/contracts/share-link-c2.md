# Contract: Character Share Link, Version 2

`<app>/share#c2.<data>`, where `data` is base64url JSON of a positional array (same encoding as `c1.`,
see `specs/007-share-link/data-model.md`).

## Payload

```text
[
  firstName, lastName,
  raceIndex, classIndex, genderIndex, alignmentIndex,
  age,
  refs,      // 9 short slugs (title, origin, training, turning point, goal, epithet, trait, weakness, secret) or 0
  text?,     // as in c1.: [language, source, epithet, title, paragraphs]
  depthText? // [trait | null, weakness | null, secret | null], only when some depth text is written
]
```

- `refs` is `0` for characters with written text only (legacy), as in `c1.`.
- `depthText` follows `text` and is present only when the character has written depth text; when present without
  `text`, `text` is `null`.

## Reading

| Prefix | Read as |
| --- | --- |
| `c1.` | six refs; trait, weakness and secret are drawn to fit the character on open |
| `c2.` | nine refs; each slug resolves to the first matching fragment of its category, or a fitting one if gone |

Validation: zod schemas for both versions (constitution IV); an unreadable link shows the existing "cannot be read"
message. The secret travels in the link like the other parts and is hidden on the shared page until revealed.

## Writing

The app always writes `c2.` from now on.
