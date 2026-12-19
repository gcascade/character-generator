# Data model: stage 1, personal quests (rules 22)

Nothing here is stored. Every value below is replayed from the campaign's seed and choices.

## ThreadKind, ThreadState, ThreadChange

```ts
type ThreadKind = 'past' | 'weakness' | 'goal';
type ThreadState =
  'dormant' | 'open' | 'resolved' | 'betrayed' | 'abandoned' | 'unfinished';
type ThreadChange =
  | 'met'
  | 'advanced'
  | 'stalled'
  | 'setback'
  | 'resolved'
  | 'betrayed'
  | 'abandoned';
```

## Thread (`CampaignState.threads[memberId]`)

| Field      | Type                   | Notes                                                                            |
| ---------- | ---------------------- | -------------------------------------------------------------------------------- |
| `kind`     | ThreadKind             | Drawn on `${seed}:thread:${member}` among the kinds the depth supports.          |
| `motif`    | string                 | Motif id (`CAMPAIGN.threads.motifs`); from `byFragment`, else drawn.             |
| `ref`      | string?                | The fragment id (secret, weakness or goal) when the character has `content`.     |
| `figure`   | number                 | Index into `threads.figures.<motif>` (locale), drawn on the same stream.         |
| `state`    | ThreadState            | Starts `dormant`.                                                                |
| `progress` | number                 | Hidden. Starts at 0; each step adds −1 to +2. Never rendered.                    |
| `due`      | boolean?               | Hidden. Set by the resolution draw, cleared by a `resolve` scene.                |
| `last`     | number?                | `state.situations` count at the member's last thread scene (sleep = now − last). |
| `skills`   | Record<string, number> | Skills used in thread scenes (gift on resolution).                               |
| `arc`      | number                 | Arc in which the thread started, or the member joined.                           |
| `ended`    | number?                | Arc in which it ended.                                                           |

Transitions:

- `dormant` → `open` (meet), or → `unfinished` (end of campaign, death, capture, leaving).
- `open` → `open` (advanced, stalled, setback), → `resolved`, → `betrayed`, → `abandoned`, or → `unfinished`.
- Ends are final.

## Data (`CAMPAIGN.threads`, campaign.json)

```ts
threads: {
  kinds: Record<ThreadKind, number>;                  // draw weights
  motifs: Record<ThreadKind, string[]>;               // 5 per kind
  byFragment: Record<string, string>;                 // fragment id → motif id (every secret, weakness, goal)
  figures: Record<string, number>;                    // motif → how many figures the locale has
}
tuning.threads: {
  weight: number;                                     // personal thread scene weight
  sleep: Curve;                                       // rising(sleep) on the weight
  resolve: Curve;                                     // rising(progress) for `due`, ceiling < 1
  gift: { progress: number; discontent: number };
  mark: { discontent: number; reputation: number; affliction: number };
}
```

## Situation additions

- `when.thread?: { kind?: ThreadKind; motif?: string; family: 'meet' | 'step' | 'setback' | 'resolve' }` is a member
  key: the scene names the thread's owner as `{actor}`.
  - `meet` needs `dormant`;
  - `step` and `setback` need `open` (`setback` weighs more after a recent critical failure);
  - `resolve` needs `open` and `due`.
- Effect `{ thread: ThreadChange }` on outcomes. The engine computes the progress change from the outcome for
  `advanced`, and applies the end for `resolved`, `betrayed` and `abandoned`.
- Options may carry `thread: 'betray' | 'abandon' | 'resolve'` to mark the resolution scene's three choices. The
  cards keep the same shape.

## Entry additions

- `Entry.thread?: { member: string; change: ThreadChange; revealed?: boolean }`, told after the outcome by
  `threadLine`, plus the secret in full when `revealed`.

## PersonalQuestView (`questOf(...).personal`, rendering only)

| Field      | Type                            | Notes                                                        |
| ---------- | ------------------------------- | ------------------------------------------------------------ |
| `member`   | string                          | Member id (name and portrait come from the company).         |
| `title`    | string                          | `threads.titles.<motif>[n]`, `n` drawn on the thread stream. |
| `kind`     | ThreadKind                      | Shown as a word (`campaign.quest.personal.kind.<kind>`).     |
| `sentence` | string                          | `threads.sentences.<kind>.<motif>`.                          |
| `ending`   | string?                         | The ending word, once ended (`threads.chip.<end>`).          |
| `known`    | string[]                        | The revealed secret in full, the figure met.                 |
| `notebook` | { day: number; text: string }[] | One note per thread entry (`threads.notes.<change>.<kind>`). |

Open quests come first, in company order; ended ones follow, in the order they ended.

## Placeholders (rendering)

- `{figure}` / `{Figure}`: the thread's figure, a role noun with its article.
- `{aim}`: the goal's phrase.
- `{past}`: the secret's phrase.

None of them is ever put after à/de/du/des/le/la/les/au/aux, nor after de/que/le… (test).

## Camp conversations (stage 2, rules 23)

- `CampKind` = disagreement | confidence | reconciliation | rivalry (`CAMP_KINDS`).
- `Situation.camp?: CampKind` (with `talk: true`, `since: 23`, scope `personal`; never drawn among ordinary scenes).
- `CampaignState.situation.camp?: { act?: Act }`: where the night goes after the talk (the act's watch, or the arc's
  first scene). `CampaignState.campAt?: number`: the index events are counted from. Replayed, never stored.
- `Entry.campTalk?: CampKind` on a vigil entry whose night opened a talk (`vigil.fire` lines).
- `Effect` `{ discontent: number; who?: Who }` (hidden); `{ overcome: true }` in a camp talk eases the pair's carried
  affliction.
- `DialogueLine.side?: 'left'`: the member spoken to sits across the fire.
- `tuning.camp` = `{ chance: Rising, events: { offence, rescue, grief, quarrel, silence }, kinds: { base, event, bond,
secret, opposed, shared, sameClass } }`.

## The hidden hand (stage 3, rules 25)

- `Villain.hand?: true` (masterminds, `since: 25`); `Goal.hand?: string` (the mastermind's last goal).
- `HAND_HINTS` = seal | whisper | double | ledger | rumour; `HandSource` = villain | lieutenant | clue | talk;
  `HAND_MOVES` = buyAlly | turnTown | freeFoe | agent; `HandFate` = overthrown | escaped | triumphant | unknown | atLarge.
- `CampaignState.hand?: { hints: { kind, arc, index, variant }[]; named?: { arc, index }; moves: number }`: replayed,
  never stored. Applied effect `{ kind: 'hand', hint, variant }`. Announcements `hand-named`, `hand-<move>`,
  `hand-final`.
- `tuning.hand` = `{ sources: Record<HandSource, number>, fade, name: Rising, move, final: Rising }`.
- Locale `hand` = `{ signs: { <villain id>: text }, hints: { <kind>: [2] }, epilogue: { <fate>: [2] } }` (`{sign}`,
  `{Sign}`, `{hand}`); narrator lines `announce-hand-*` per voice (`{hand}`, `{sign}`, `{villain}`, `{npc}`,
  `{place}`/`{Place}` — a town —, `{lieutenant}`).
