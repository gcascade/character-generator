# Data model: Conversations and consequences

All state is replayed from choices; nothing new is stored.

## Content (campaign.json)

- `Situation.until?: number` — not drawn for arcs with rules ≥ `until`.
- `Situation.talk?: true` — a conversation: rendered by `TalkView`; nodes are exchanges.
- `SceneOption.reply?: ReplyKind` — flatter | press | lie | promise | threaten | offer | silent | leave | ask.
- `Result.nextBy?: Partial<Record<'hostile' | 'wary' | 'friendly', string>>` — next node by the person's mood (attitude
  word; `wary` = neutral); falls back to `next`.
- `SceneOption.lootFrom?: { [outcome]: 'small' | 'good' | 'rich' }` (rules ≥ 15).
- `tuning.loot`: gold bands, rare chance curve; `tuning.defeat`: severity weights, death / capture / mark curves.

## Locale

- `situations.<id>.nodes.<node>.dialogue` — `[speaker, text][]` (existing format) for each exchange.
- `situations.<id>.replies.<option>` — the reply as said (shown on the choice).
- `talk.ends.<result>` — words for how a conversation ended (clue, favour, grudge, lead, item, gold, door, nothing).
- `loot.<kind>` — "{actor} finds {gold} …" without digits: gold in words ("a heavy purse").
- `defeat.<consequence>` — lines at the arc's end; `epilogue.captive`.

## State (replayed)

- `Entry.loot?: { gold?: number; item?: string; left?: true }`.
- `Entry.clueText?` not needed: the found clue id is on the entry already.
- `Entry.defeat?: { member, kind: 'death' | 'capture' | 'injury' | 'affliction' | 'loss' | 'ally' }[]`.
- `MemberState.status = 'captured'`, `captiveSince` (arc).

## Transitions

- Conversation: start node → (reply) → next node by `nextBy[mood]` or `next` → … → result without `next` ends it.
- Captive: free → captured (defeat) → free (rescue success) | stays captured (epilogue).
