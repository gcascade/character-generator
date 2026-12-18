# Contract: personal thread content (stage 1, rules 22)

What the Python builder must produce and what `src/data/campaign.test.ts` checks.

## campaign.json

- `threads.motifs`: 5 motifs per kind.
- `threads.byFragment`: covers every `secret-*`, `weakness-*` and `goal-*` fragment, each mapped to a motif of the
  matching kind.
- Personal scenes: `scope: 'personal'`, `since: 22`, `when.thread` with a `family`.
  - For each kind: at least one `meet`, two `step`, one `setback` and one `resolve` scene, valid for every motif of
    that kind. Motif-specific variants are allowed on top.
  - A `resolve` scene's start node offers exactly three options: one with `thread: 'resolve'` (rolled), one with
    `thread: 'betray'` (auto) and one with `thread: 'abandon'` (auto).
  - Each outcome carries a `{ thread }` effect consistent with the family:
    - `meet` → `met`;
    - `step` → `advanced` on success, `stalled` on failure, `setback` on critical failure;
    - `resolve` → `resolved` on success or better, `stalled` otherwise.
  - 4–6 sentences per scene text, 2–3 per outcome (auto outcomes up to 4), every outcome present, no digits.

## Locale campaign.json (en, fr; same keys, same placeholders)

- `threads.figures.<motif>`: 3–4 role nouns with their article. French uses role nouns, never a participle agreeing
  with them.
- `threads.aims.<goalId>` and `threads.pasts.<secretId>`: one short phrase each, with its article.
- `threads.generic.<motif>`: aim or past phrase for characters without content.
- `threads.titles.<motif>`: 2–3 personal quest titles, title case in English, sentence case in French.
- `threads.sentences.<kind>.<motif>`: the personal quest's sentence (`{name}`, `{aim}` / `{past}` / `{figure}`).
- `threads.notes.<change>.<kind>`: a notebook line per change (`{name}`, `{figure}`), 1 sentence, no digits.
- `threads.lines.<change>.<kind>`: line after the outcome (`{name}`).
- `threads.epilogue.<kind>.<end>`: 2 lines each (`{name}`), with `<end>` one of resolved, betrayed, abandoned,
  unfinished.
- `threads.chip.<end>`: the ThreadChip label, with a hint.

## French rules (tested)

- No `{actor}`, `{figure}` or `{name}` after de/que/le/la/ne/se/du/jusque/lorsque/puisque.
- `{aim}`, `{past}` and `{figure}` are never after à/de/du/des/le/la/les/au/aux.
- No participle or adjective agreeing with `{actor}` or `{name}`.
- U+202F before `: ; ! ?` and inside « ».
