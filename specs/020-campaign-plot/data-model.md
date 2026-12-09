# Data Model: Campaign Plot

Additions to `src/types/campaign.ts` and to the content files. Nothing below is stored except `Arc.rules`; every other
field is part of the replayed `CampaignState` or of the content. The stage that introduces each item is in brackets.

## Stored

### Arc (+1 optional field) [1]

| Field   | Type      | Notes                                                                                                                                                            |
| ------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rules` | `number?` | Plot rules the arc began with. Absent = 0 (before spec 020). zod: integer, clamped to `0..PLOT_RULES`. Shared in `#g1.` as the arc entry's optional 6th element. |

`Campaign` and the storage envelope (`{ version: 1, campaigns, npcUse }`) are unchanged.

## Content (`src/data/content/campaign.json`)

### Tuning additions

| Key                                                                                                | Stage | Meaning                       |
| -------------------------------------------------------------------------------------------------- | ----- | ----------------------------- |
| `leadMin` (2), `huntMin` (2)                                                                       | 1     | Minimum situations per act    |
| `vigilSupplies`, `watchLoss`                                                                       | 1     | Watch failure costs (rations) |
| `clueCount` ([3, 4]), `clueWeight` (3), `clueBonus` (10), `missingClue` (−10)                      | 2     | Clues                         |
| `prepareDays` (2), `prepareVillain` (2), `prepareMax` (2)                                          | 2     | Point of no return            |
| `sky.weights[season]` (time and weather weights), `sky.modifiers[weather or time]` (skill → value) | 3     | Sky                           |
| `moveWeight` (4), `wardPenalty` (−10), `returnWeight` (3)                                          | 4     | Adversary                     |
| `markWeight` (3), `standingPrice` (0.1), `limpDays` (1)                                            | 5     | Marks                         |

### Situation additions

| Field                                                                     | Stage | Meaning                                                                                           |
| ------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------- |
| `since?: number`                                                          | 1+    | Drawn only in arcs with `rules ≥ since`                                                           |
| `acts?: Act[]`                                                            | 1     | Narrows the acts it may be drawn in (default from `stages`)                                       |
| `when.clue?: ClueKind \| 'any'`                                           | 2     | Only while such a clue is unknown                                                                 |
| `when.lieutenant?: true`                                                  | 4     | Needs a lieutenant not beaten                                                                     |
| `when.move?: MoveId`                                                      | 4     | Only after this move in the arc                                                                   |
| `when.debt / favour / standing / rival / omen`                            | 5     | Brings a mark back                                                                                |
| node `dialogue?: true`                                                    | 4     | Locale text is a list of lines with speakers                                                      |
| option `clues?: ClueKind[]`, `needs.clue?: ClueKind`, `replaces?: string` | 2     | Confrontation options helped or opened by clues (secretly); an opened option replaces its partner |
| option `favour?: true`                                                    | 5     | Calls in a favour (shown only when one is owed)                                                   |

### Effect additions

| Effect                                                          | Stage | Applied                                                                                              |
| --------------------------------------------------------------- | ----- | ---------------------------------------------------------------------------------------------------- |
| `{ clue: ClueKind \| 'any' }`                                   | 2     | On success or better: reveals the first unknown clue of that kind; ignored when the arc has no clues |
| `{ lieutenant: 'met' \| 'beaten' \| 'spared' \| 'escaped' }`    | 4     | Fate of the scene's lieutenant                                                                       |
| `{ injury: InjuryId }`                                          | 5     | Lasting injury to the actor (or `who`)                                                               |
| `{ debt: 'small' \| 'heavy' }` / `{ debt: 'paid' \| 'broken' }` | 5     | A debt to the scene's creditor                                                                       |
| `{ favour: 'owed' \| 'owing' \| 'called' }`                     | 5     | A favour to or from the scene's person                                                               |
| `{ standing: number }`                                          | 5     | Town standing of the current town (−2..+2)                                                           |
| `{ rival: 'met' \| 'ahead' \| 'behind' \| 'beaten' }`           | 5     | The rival company's fortunes                                                                         |
| `{ omen: OmenId }`                                              | 5     | An omen told; its scene comes later                                                                  |

### Villain additions [2, 4]

| Field                                     | Meaning                                                     |
| ----------------------------------------- | ----------------------------------------------------------- |
| `clues: { kind: ClueKind; id: string }[]` | Clue list (≥ one per kind it allows; `weakness` always) [2] |
| `lieutenants: string[]`                   | 1–2 lieutenant ids [4]                                      |
| `places: PlaceKind[]`                     | Favourite place kinds [4]                                   |
| `moves: MoveId[]`                         | Moves it may make [4]                                       |

Locale additions per villain: `scheme: [string, string, string]`, `lieutenants.<id>: { name, epithet, gender }`,
`clues.<id>: { found: string, unknown: string }`, `moves.<moveId>: string`. Six new villains (no boss or with one).

### Locale additions (`src/data/locales/<locale>/campaign.json`)

| Key                                                                                                                 | Stage | Content                                                           |
| ------------------------------------------------------------------------------------------------------------------- | ----- | ----------------------------------------------------------------- |
| `acts.<act>.name`, `acts.<act>.title`, `acts.<act>.sentence`                                                        | 1     | "The lead", trail sentences with `{villain}`, `{goal}`, `{place}` |
| `narrator[voice]['act-hunt' \| 'act-confrontation']`                                                                | 1     | Act announcements in every voice                                  |
| `vigil.talk.*` (by bond direction, secret), `vigil.watch.<outcome>`, `vigil.camp.<action>.<outcome>`, `vigil.alone` | 1     | Vigil lines                                                       |
| `noReturn.*`, `narrator[voice].noReturn`                                                                            | 2     | Point of no return                                                |
| `situations.<id>.exits.<outcome>`, `.exits.<option>.<outcome>`, `.leave`                                            | 3     | Exit and leaving lines                                            |
| `leavings.<kind>`, `settings.<time>.<weather>`                                                                      | 3     | Fallback leavings, setting lines                                  |
| `sky.<time>`, `sky.<weather>`                                                                                       | 3     | Words for the header                                              |
| `moves.<id>` (generic), `narrator[voice]['move-<id>']`, `openings.returning`                                        | 4     | Moves, returns                                                    |
| `situations.<id>.nodes.<node>.dialogue: [speaker, text][]`                                                          | 4     | Dialogue lines                                                    |
| `injuries.<id>`, `creditors.<id>`, `rivals.<id>`, `omens.<id>`, `standing.<word>`, `epilogues.marks.*`              | 5     | Marks                                                             |

## Types

```ts
type Act = 'lead' | 'hunt' | 'confrontation';
type ClueKind = 'weakness' | 'wayIn' | 'insideAlly' | 'truePlan' | 'lieutenant';
type Clue = { id: string; kind: ClueKind };
type MoveId =
  'lieutenant' | 'closeTown' | 'hostage' | 'bounty' | 'ward' | 'ally'; // append only
type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';
type Weather = 'clear' | 'rain' | 'fog' | 'storm' | 'snow';
type Sky = { time: TimeOfDay; weather: Weather };
type LieutenantFate = 'unmet' | 'met' | 'beaten' | 'spared' | 'escaped';
type InjuryId = 'limp' | 'scar' | 'blindEye' | 'stiffHand'; // append only
```

### CampaignState additions (replayed)

| Field                                                             | Stage | Meaning                                           |
| ----------------------------------------------------------------- | ----- | ------------------------------------------------- |
| `act: Act \| undefined`                                           | 1     | Current act (undefined for arcs with rules 0)     |
| `actStart: number`                                                | 1     | Index where the act began (journal grouping)      |
| `vigil?: { act: Act; step: 'watch' \| 'camp'; watcher?: string }` | 1     | A vigil in progress                               |
| `clues: string[]`, `cluesFound: Record<number, string[]>`         | 2     | Found clue ids (current arc, by arc)              |
| `prepared: number`                                                | 2     | "Prepare more" taken in this arc (≤ `prepareMax`) |
| `situation.sky?: Sky`                                             | 3     | The scene's sky                                   |
| `moves: MoveId[]`                                                 | 4     | Moves made in this arc                            |
| `lieutenants: Record<string, LieutenantFate>`                     | 4     | Lieutenant fates (campaign-wide)                  |
| `foes: Record<string, 'escaped' \| 'beaten'>`                     | 4     | Adversaries' fates (campaign-wide)                |
| `marks: Marks`                                                    | 5     | See below                                         |

```ts
type Marks = {
  injuries: Record<
    string,
    { id: InjuryId; arc: number; situationId: string }[]
  >; // by member
  debts: {
    creditor: string;
    size: 'small' | 'heavy';
    arc: number;
    state: 'open' | 'paid' | 'broken';
  }[];
  favours: {
    who: string;
    way: 'owed' | 'owing';
    arc: number;
    used?: boolean;
  }[]; // owed: to the company
  standing: Record<string, number>; // `${kind}:${name}` of a town → −2..+2
  rivals: {
    id: string;
    fortune: 'met' | 'ahead' | 'behind' | 'beaten';
    arc: number;
  }[];
  omens: {
    id: string;
    situationId: string;
    arc: number;
    fulfilled?: boolean;
  }[];
};
```

### Decision additions

| Kind       | Stage | Options                                                                 |
| ---------- | ----- | ----------------------------------------------------------------------- |
| `watch`    | 1     | One per free member (id = member id), `auto` for a company of one       |
| `camp`     | 1     | `tend`, `mend`, `study` (stage 2, only with a found clue)               |
| `noReturn` | 2     | `strike`, `prepare` (unavailable after `prepareMax`, reason `noReturn`) |

`OptionView` gains nothing about clues: helped or opened options look like any other (FR-012). An option with
`needs.clue` names its `replaces` partner, shown instead while the clue is unknown.

### Entry and announcement additions

- Entry kinds: `vigil` (talk; `actor`, `other`, `bond` or `reveal`), `watch`, `camp`, `noReturn`, `clue` (found, with
  `clue` id), `move` (with `move`).
- Announcements: `act-hunt`, `act-confrontation`, `noReturn`, `move-<MoveId>`, `omen`, `returning`.
- `AppliedEffect`: `{ kind: 'clue'; clue: string }`, `{ kind: 'lieutenant'; lieutenant: string; fate }`,
  `{ kind: 'injury'; member; injury }`, `{ kind: 'debt' | 'favour' | 'standing' | 'rival' | 'omen'; … }`.

## State transitions

```text
arc start ─▶ lead (opening scene, scenes…) ─▶ vigil (talk → watch → camp) ─▶ [move] ─▶ act-hunt
hunt (scenes…, twist) ─▶ point of no return ──strike──▶ vigil ─▶ [move] ─▶ act-confrontation ─▶ confrontation ─▶ arc end
                              │
                              └─prepare (≤ 2)─▶ days pass, [move], one more hunt scene ─▶ point of no return
Lieutenant: unmet ─▶ met ─▶ beaten | spared | escaped (spared/escaped may be met again)
Clue: unknown ─▶ found (by a scene, a watch critical success or the vigil's study)
Debt: open ─▶ paid | broken;  Favour: owed/owing ─▶ used;  Omen: told ─▶ fulfilled
```

## Validation rules

- `Arc.rules` is validated in storage and links; above `PLOT_RULES` it is clamped (a newer link read by an older page
  cannot exist: same deployment, but the clamp keeps replays safe).
- Content test: every situation with `since` > 0 only uses features of its stage; every villain has a `weakness` clue
  and texts for its clues, scheme stages, lieutenants and moves in both languages; every narrator voice has the new
  announcements; exits for every reachable outcome; French rules for every new placeholder (`{lieutenant}`, `{clue}`,
  `{creditor}`, `{rival}`).
- Render tests: no digit in the trail, quest journal, vigil, point of no return and new screens (the notebook's day
  field excepted).
