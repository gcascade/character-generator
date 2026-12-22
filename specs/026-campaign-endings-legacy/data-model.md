# Data Model: Campaign endings and legacy

## Stage 1 (rules 34)

### Inputs

- `CLOSE_CHOICE = 99`: a choice that means "end here", only read for arcs with rules ≥ 34; at most one per campaign.
  Older code skips it as an unknown choice.
- `Campaign.retired`: set when the last act is over (as today for older arcs).

### `CampaignState.closing` (replayed, never stored)

| Field      | Type                                                 | Meaning                                |
| ---------- | ---------------------------------------------------- | -------------------------------------- |
| `from`     | `'arcEnd' \| 'road' \| 'final'`                      | how the last act was opened            |
| `step`     | `'farewell' \| 'holdings' \| 'future' \| 'done'`     | where it stands                        |
| `pair`     | `[string, string]?`                                  | who said farewell                      |
| `tone`     | `'warm' \| 'cold' \| 'silent'?`                      | how the farewell ended                 |
| `holdings` | `HoldingsChoice?`                                    | `share`, `give`, `honour`, `keep`      |
| `to`       | `{ cast?: string; place?: Place; member?: string }?` | who receives it (`give`, `honour`)     |
| `future`   | `FutureChoice?`                                      | `settle`, `scatter`, `passOn`, `amend` |

Transitions: (arc end or `CLOSE_CHOICE`) → farewell → holdings → future → `ending: 'retired'`. A step without sense is
passed (nobody to speak with, nothing held).

### Decisions and entries

- `Decision.kind` gains `closing` (`step`, options without modifiers). `Entry.kind` gains `closing` (`step`, `choice`).
- The farewell is a `situation` decision; `CAMP_KINDS` gains `farewell` (appended, never drawn at a vigil).
- Announcements: `evening-<won|bitter|lost|unfinished|hand-won|hand-lost|absent|alone|friend>`. The aftermath of a lost
  company is rendering only (research R4).

### `Fact` (rendering only)

`{ kind, chapter, subject?, place?, arc?, weight, variant? }`

| Chapter       | Kinds                                                                                                                            |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `company`     | `holdings.*`, `future.*`, `farewell.*`                                                                                           |
| `adversaries` | `foe.beaten`, `foe.escaped`, `foe.holds`, `foe.bargained`, `foe.unfinished`, `lieutenant.spared`, `lieutenant.escaped`, `hand.*` |
| `people`      | `ally.friend`, `ally.doubt`, `traitor`, `rival.grudge`, `cast.dead`, `cast.held`, `rivals.*`, `debt`, `favour`                   |
| `places`      | `town.welcome`, `town.hostile`, `town.closed`, `lair.town`, `grave`                                                              |
| `members`     | today's paragraph per member (fate, injuries, afflictions, quest, title, bond)                                                   |

Rules: a subject dead or gone has no "living" fact; one fact per subject and chapter; every kind has texts in both
locales (common kinds eight, others at least four).

### Tuning

`tuning.closing`: `facts` (weight per kind, `perArc`), `budget` per chapter.

## Stage 2 (rules 35)

### `Arc.legacy?: Trace[]` (stored, at most `MAX_TRACES` = 2)

| Field       | Type                                      | Validation                                                    |
| ----------- | ----------------------------------------- | ------------------------------------------------------------- |
| `id`        | string                                    | ≤ 100, unique in the arc (`t<arc>-<n>`)                       |
| `kind`      | `tale \| veteran \| grave \| town \| foe` | append only                                                   |
| `tone`      | `bright \| dark`                          | a victory or not; retired or walked out; welcomed or shut out |
| `campaign`  | string, optional                          | ≤ 100; the finished campaign's id; absent from links          |
| `company`   | `{ name?: string; index: number }`        | name ≤ 60; index into `companyNames`                          |
| `villainId` | string                                    | known villain, never a mastermind                             |
| `goalId`    | string                                    | known goal: the title the tale is told under                  |
| `place`     | `Place`                                   | known kind and name                                           |
| `member`    | `Character`, optional                     | stored-character schema; needed by `veteran` and `grave`      |

An invalid trace is dropped; the arc is kept. (`tone` and `goalId` replace the `ending` and `fate` of the first draft:
the scenes only need which way the story went and its title.)

### State

`state.traces?: Record<string, number>`: replayed; when each trace was met.

### Content

- `Situation.when.trace: { kind, tone }`, scenes `trace-<kind>-<name>` (`since: 35`, asides outside towns).
- Placeholders `{veteran}`, `{fallen}`, `{oldCompany}`, `{oldVillain}`, `{oldQuest}`, `{oldPlace}`; dialogue speaker
  `veteran`; the French rules on names apply, and `{oldCompany}` is never the subject of a verb.
- A town's trace is a scene on entering it (kind `town`), not an announcement: it offers a choice. Announcement
  `legacy-foe`. Tuning `tuning.legacy` (`perArc`, `kinds`, `foe`, `foeWeight`, `meet`, `livedWeight`, `townRoad`,
  `townSpeaks`).

## Stage 3

No data. `endingWords(campaign, state)` gives a message key.
