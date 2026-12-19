# Contract: camp conversation content (spec 023 stage 2)

- Eight situations `camp-<kind>-<name>`, two per kind, `kind: 'rest'`, `scope: 'personal'`, `talk: true`,
  `camp: <kind>`, `since: 23`, stages `['middle']` (never drawn: `drawable` skips them).
- Nodes: `start` (options `talk` → `open`, `rest`: no reply, no roll), then the exchanges `open`, `guarded`, `tells`
  (`dialogue: true`, four replies each, every one with a `reply` kind and one `leave`). Rolled replies: `o-press`
  (kind's skill), `g-press` (persuasion), `x-probe` (kind's skill); they never carry a failure cost.
- Effects only: `mood`, `reveal`, `overcome`, `discontent` (hidden). The pair's bond moves when the talk ends.
- Locale texts per scene: node `text` (start 4–6 sentences, exchanges 2–6), `dialogue` lines spoken by `other`,
  quoted reply labels, outcomes for every option (2–3 sentences, auto up to 4), `exits` per outcome and `leave` lines.
  `vigil.fire` lines tell a vigil whose night opens a talk.
- Placeholders `{actor}`, `{other}` only; same in en and fr; no digits. French: never `{actor}`/`{other}` after
  de/que/le/la/ne/se/du…, no participle or adjective agreeing with them, nor in a speaker's first person ("je suis
  fatigué"); « » with narrow no-break spaces.
