# Contract: Play Page (stage 6)

The frozen layout of the spec ("Chosen layout", mockups in `../mockups/`). Components in `src/components/campaign/`,
each with a test and a story; all texts through `useT()`; colours from theme tokens; no digit except gold, rations and
days in the game bar and the notebook.

| Component        | Props (main)                                                         | Behaviour                                                                                                                                                                                                                                                   |
| ---------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GameBar`        | `campaign`, `state`, `onJournal`, `onMap`, `onCompany`, menu actions | Company name (rename), gold, rations, reputation in words, season and day; buttons with their keys; "More" menu: narrator voice, share, export, retire. Brief highlight when a value changes.                                                               |
| `Trail`          | `quest: QuestView`                                                   | Act name, title and sentence; SVG path from banner to lair, banner at `progress` (CSS), seals for found clues (fly-in on a new one). No steps or ticks.                                                                                                     |
| `ScenePage`      | `entries`, `state`, `voice`                                          | Painted header (place icon, name, season, sky, "Dangerous place"), previous scene folded to one line, drop cap, outcome seal, consequence in colour, dashed rule, leaving line; narrator bubbles; dialogue bubbles. Wraps `TaleView` and `DiceRoll`.        |
| `ChoiceCards`    | `decision`, `onChoose`                                               | One card per option: leading member's portrait, approach, roads with kind/days/danger; nothing marks a card helped by a clue, nor which card is best; key hint 1–9 (`aria-keyshortcuts`); unavailable cards with their reason in words. Nothing about odds. |
| `PartyFrames`    | `campaign`, `state`, `onOpen(member)`                                | Framed portraits with condition pictograms (wound, fatigue, ailment, curse, dire state, injury); shake once on a new wound.                                                                                                                                 |
| `CharacterSheet` | `member`, `onClose`, `onSwitch`                                      | Drawer: large portrait, `SkillGrid` (exact skills), bag as slots (empty slots shown), bonds and marks in words; thumbnails switch members; Escape closes. Never discontent or tolerance.                                                                    |
| `QuestJournal`   | `quest`, `campaign`, `state`                                         | Open book. Tabs: Quests (left: in progress, accomplished with ending, side leads; right: known, in shadow, people, notebook), Tale (former `Journal`), Encounters (`CastList`), Company.                                                                    |
| `MiniMap`        | `map`, `current`                                                     | `CampaignMap` drawing with a viewBox centred on the current place, fog at the edges, compass; "Expand" opens the full map. Phone: round medallion. Rumoured places greyed (FR-033).                                                                         |
| `TabBar`         | `tab`, `onTab`, `news`                                               | Phone only (< 600 px): Tale, Journal, Company, Map; red dot when something new happened since the tab was last opened.                                                                                                                                      |

## Keys — `useCampaignKeys({ onChoose, onJournal, onMap, onCompany, onClose, enabled })`

| Key           | Action                                 |
| ------------- | -------------------------------------- |
| `1`–`9`       | choose the n-th available card         |
| `J`, `M`, `C` | open the journal, the map, the company |
| `Escape`      | close the open panel                   |

Ignored while focus is in an `input`, `textarea`, `select` or `contenteditable`, while the tale is typing or the dice
roll, and (except Escape) while a panel or dialog is open. Announced through `aria-keyshortcuts` and a visually hidden
hint.

## Layout

- Desktop (≥ 900 px): game bar; trail; grid `1fr 300px`: scene + cards | party frames + minimap. Choices visible without
  scrolling on a 900 px tall window once the scene is told.
- Phone: compact game bar; trail with the map medallion; scene; cards; `TabBar` fixed at the bottom with the page
  padded so cards are never covered; panels open as full-screen drawers.

## Animations

CSS keyframes (≤ 600 ms): seal flight to the trail (FLIP), frame shake, game-bar glow, tab dot. Under
`prefers-reduced-motion: reduce` they are replaced by an instant change. No animation shows a digit.
