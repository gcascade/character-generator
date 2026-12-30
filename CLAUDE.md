# CLAUDE.md

Fantasy character generator (race, class, gender, alignment, age, names, background, portrait).
Personal learning project for React + TypeScript, deployed to GitHub Pages:
https://gcascade.github.io/character-generator

The maintainer communicates in French; code, comments, commits and app content are in English.

## Commands

```bash
npm start              # Vite dev server (http://localhost:5173/character-generator/)
npm test               # Vitest in watch mode
npm run test:run       # Vitest single run
npm run typecheck      # tsc --noEmit (includes tests and stories)
npm run build          # production build to dist/
npm run lint           # ESLint (flat config in eslint.config.js); lint:fix to auto-fix
npm run prettier       # format everything
npm run storybook      # Storybook on :6006
```

Before considering a change done: tests pass, `npm run typecheck` is clean, lint is clean.

## Stack

- React 19, TypeScript 6 (strict; TS 7 waits for typescript-eslint support), MUI 9, React Router 8 (`react-router`, basename = Vite base), Storybook 10.
- Build: Vite (`vite.config.ts`, base `/character-generator/` for GitHub Pages); tests: Vitest + jsdom
  - Testing Library, configured in the same file. Storybook uses the Vite builder.
- Use `import.meta.env.BASE_URL` for public assets, never absolute `/images/...` paths.
- Import MUI icons as named imports from `@mui/icons-material` (default imports of
  `@mui/icons-material/X` break under Vite's CJS interop).
- Optional AI generation lives in `src/ai/` (framework-free, see its README): providers "Ollama",
  "OpenAI-compatible" (both through one `fetch` adapter) and "Claude" (official `@anthropic-ai/sdk`, browser mode).
  zod validates AI answers, stored settings and stored characters. Without AI, everything comes from `src/data/`.
- Bilingual (en, fr) with an in-house i18n in `src/i18n/` (`LocaleProvider`, `useT`, `useLocale`); no i18n library.

## CI / deploy

`.github/workflows/ci.yml`: lint, typecheck, tests, build and Storybook build on every push and PR. Pushes to
`master` then deploy `dist/` to the `gh-pages` branch (with `404.html` = `index.html` for deep links).

## Layout

```
src/
  components/<area>/<component>/   Component.tsx + .test.tsx + .stories.tsx (+ .css)
  pages/                           Home (generator), Party, Npcs, Arena, Campaign, Characters ("My collection": saved, parties, side characters
                                   tabs), CharacterDetails, NpcDetails, Share, Settings
  contexts/                        One React context per concern (character, history, settings, ...)
  ai/                              AI provider layer: adapters, validation, prompts, outcome messages, storage
  hooks/                           Hooks wrapping contexts; __mocks__/useSettings ("No AI") used by vi.mock
  i18n/                            Locale detection, LocaleProvider, useT / useLocale
  content/                         renderText (gendered text), generate (random characters, rerolls),
                                   character (renderCharacter per locale), labels, storedCharacter (zod),
                                   template (CharacterTemplate, locks, compatible race/gender), storedLocks,
                                   party (party rules, renderParty), storedParty, share (share links)
  data/content/                    Fragment and epithet ids, name lists per race (language-independent)
  data/locales/<locale>/           ui.json, labels.json, and one text file per fragment category
  themes/                          MUI theme (light/dark colour schemes), palette + race/class colours, fonts, contrast
  types/                           Domain types; enums are `as const` objects + derived union types
test/                              Shared Storybook/test decorators and stubs
public/images/<race>/<class>/<gender>1.png   Portraits
```

Path aliases (`tsconfig.json` + `vite.config.ts`, keep both in sync): `@Components/*`, `@Contexts/*`, `@Types/*`, `@Test/*`, `@Ai/*`, `@Content/*`, `@I18n/*`.

## Conventions

- Function components with `FC<Props>`; each context-consuming hook throws if its provider is missing.
- Every component gets a test (Testing Library) and a story. Tests use the decorators in `test/decorators/`.
- Persistence is `localStorage` only (no backend), loaded once in the provider with a lazy
  `useState` initializer and saved in an effect; hooks like `useSettings` only read the context.
- Domain enums: add the value at the end of the `as const` object in `src/types/character.ts` (share links use their
  indexes); the union type follows.
- Races and classes (spec 009): 9 + 9. Files, fragment ids and portrait folders use `slug()` (`src/content/slug.ts`,
  `Dark elf` → `dark-elf`); theme colours use `raceToken()` / `classToken()` (`race.Darkelf`, no spaces in CSS
  variables). A missing portrait shows `RaceEmblem`; `npm run portraits` regenerates `docs/portraits.md`.

## Saved characters (spec 006)

- Saved characters have an `id` (`crypto.randomUUID()`), given on save and on load for older data (`withIds`);
  `DataContext` saves, deletes, updates and finds by id. The generator's current character becomes the saved copy
  after saving; generate/reroll/translate drop the id, so `isSaved` compares ids.
- `CharacterDetail` is a read-only view whose actions are optional props (reused for party members).
- History entries are still compared by reference.

## Party (spec 004)

- `src/content/party.ts` holds the rules (class variety, alignment modes, unique first names, locked members) as pure
  functions; `checkParty` lists violations and is used by the 1,000-party tests.
- Party texts (`src/data/locales/<locale>/party.json`) use `{members}`, `{first}`, `{count}` and keep "the company" /
  "la compagnie" as the subject: no gender selection, no agreement with members.
- `PartyProvider` stores the current party in `localStorage["party"]` and saved parties in `localStorage["parties"]`
  (`{ version: 1, ... }`, parsed by `storedParty.ts`). A rerolled party gets a new id, so it is no longer "saved".
- With AI, `generatePartyStory` writes the name, story and starting point only (`usePartyGenerator`).
- Party depth (spec 008, `src/content/partyDepth.ts`): ties (`{a}`/`{b}` texts, agreement-free), roles (weights per
  class and alignment in `src/data/content/partyDepth.json`, leader unique, ≤ 2 per role), balance (computed, not
  stored) and adventure hook (place, patron, threat). `completeParty` fills roles and hook for older parties.

## Side characters (spec 010)

- `Npc` (`src/types/npc.ts`) is separate from `Character`: names, race, gender, age, `occupation` (`Occupations`,
  append-only) and `content` = one fragment id per section (`look`, `daily`, `quirk`, `rumour`, `secret`,
  `opinion`); AI-written `text` overrides it. `src/content/npc.ts`: `generateNpc`, `generateNpcs`, `rerollNpc`,
  `renderNpc`; data in `src/data/content/npc.json` and `src/data/locales/<locale>/npc.json`.
- `NpcProvider` stores the page state in `localStorage["npc"]` and saved NPCs in `["npcs"]` (`{ version: 1, ... }`,
  parsed by `storedNpc.ts`); locks live in the NPC context, not `LockProvider`.
- UI name "Side characters" / "Personnages secondaires"; routes `/npcs`, `/npcs/:id`; share prefix `#n1.`.

## AI portraits (spec 011)

- In-app painting goes to AI Horde from the browser (`src/ai/horde.ts`, anonymous key, submit → check → status,
  DELETE on cancel); the prompt is built from visible traits only (`src/content/portraitPrompt.ts`, data in
  `src/data/content/portraitPrompt.json`) — never names or story text.
- Painted images are shrunk to 384 px WebP and stored in `localStorage["portraits"]` (`storedPortraits.ts`,
  `PortraitProvider`); characters and NPCs keep a `portraitId`, never shared. Unreferenced portraits are dropped on
  load (an id is "referenced" when another localStorage value contains it).
- Default portraits: `portraitFor` reads `src/data/content/portraitFiles.json` (no network check). `npm run portraits`
  rewrites it and `docs/portraits.md`; `npm run portraits:paint` (scripts/, plain Node) paints missing ones with AI
  Horde or Cloudflare using keys from `.env`; `npm run portraits:review` (local page, 127.0.0.1) keeps or trashes each one to `.portrait-trash/`, `npm run portraits:remove` rejects some; `scripts/trim-portraits.py`
  (Pillow) crops fake signatures off new Cloudflare JPEGs and saves 768 px WebP. `scripts/portrait-prompt.mjs` must match the app's recipe (test).

## Arena (spec 012)

- `/arena`: spectator battle royale. Roster functions, `simulate(setup)` (pure, seeded) and `summarize` in
  `src/content/arena.ts`; event resolution in `arenaEvents.ts`; texts in `arenaText.ts` (`fillActorText` with `{a}`,
  `{b}`, `{c}`, `{item}`, `{theItem}`, `{team}` and per-actor `{{a:m|f|n}}`); seeded `createRandom` in `random.ts`.
- Skills (13, 5–95, d100 roll-under) are rolled per match from `${seed}:skills:${contestantId}` (`skills.ts`): never
  stored on characters, never shown outside the arena. Contestant ids are short and seed the skills: keep them in links.
- Data: `src/data/content/arena.json` (skill profiles, perks, items, events by `type` + `when`) and
  `src/data/locales/<locale>/arena.json`; `src/data/arena.test.ts` lists the outcomes per type and checks French rules.
- `ArenaProvider` stores `{ version: 1, contestants, sides, seed, shownRounds }` in `localStorage["arena"]`
  (`storedArena.ts`); the match is recomputed, never stored. Share links: `<app>/arena#a1.<deflate-raw base64url>`.
- 4–6 events per period (`MIN_EVENTS`/`MAX_EVENTS`), round limit `4 + 0.9 × contestants`; each event keeps its dice
  (`rolls`) and each round the state of everyone after it (`after`), shown by `RoundView` (portraits via
  `eventSides`, stacked by `PortraitStack`) and `ContestantStatus`; names come apart with `eventParts` and open a
  `ContestantPeek` card (hover, focus, or a tap that pins it) showing the state in `before` (actors before the event); `fillRoster` fills with solos or teams.
- Bonds (`state.bonds`) make couples (`couple:<id>` side, `partner`, win together); grudges (`state.grudges`) drive
  revenge; group events (`actors: "group"`, `groupFor`) use `{all}`, `{others}`, `{fallen}`, `{hurt}` lists.
- The narrator (`announce-*` events, `isAnnouncement`, texts under `announcements`) opens the finale, links its duels
  (the winner faces the next opponent) and tells when a team is gone, and sums up each period (`recap-*` / `quiet-*`); team names are made unique (`II`, `III`…).
- Loot: items of the fallen go to `state.dropped` (picked up by `scavenge` events); a melee with `loot` gives a
  chest's item to the best fighter still standing (`looter`, `{looter}` placeholder).
- Events keep their actors' state `before` and `after` (cards show what changed); the match view can play by itself (each line types itself with `useTypewriter`, who undergoes it appears once it is told, then a pause; speed and auto-start are remembered in `localStorage["arenaPlayback"]` (`storedPlayback.ts`); reduced motion shows lines at once).
- Random fills never repeat a contestant's name (`fresh`).
- Wilds (spec 013, `specs/013-arena-wilds/`): `tool` on an event kind (an item tag) gives the `tool` outcome without a
  roll, a perk with that tag the `knack` outcome; `boost` multiplies an event's weight for a perk, class or race;
  `when.classes` reserves it. Animals (`ARENA.animals`, `{animal}`/`{theAnimal}`, French texts never put them after
  à/de) become `companion`s; `hunger` rises each period unless an off-screen survival check (own `${seed}:meals` stream) finds food (penalties
  from 3, starving events from 5, elimination only from 7); each period, the least recently seen contestants act first; guests (`arrival`, at most 2, `makeGuest` seeded by `${seed}:guest:<n>`) are in `match.entrants`, so render
  with `matchSetup(setup, match)`; decrees (`planDecree`, about 1 in 6: survive → `shared`, relic, champion) end the
  match early. Content is generated by a Python builder kept outside the repo; keep the French rules.
- Perks and flaws: each contestant has at most one perk and one flaw (`flaw: true` in `ARENA.perks`, French names are
  nouns), kept in that order by `normalizePerks` (roster, storage, links); flaws have maluses, tags read by the engine
  (gullible, sleeper, clumsy, coward, hothead, greedy, glutton, unlucky…) and events of their own.
- Story depth (spec 014, `specs/014-arena-story/`): team `cohesion` (0–10, `team` events, low → splits), grudge
  `causes` (theft, betrayal, hurt, friend → revenge by `when.cause`, `announce-oath` once per avenger), `wounds`
  (leg/arm/head, −10 on two skills, cured by care), told kinds get rarer (`state.used`, fights only a little), calm
  starts and `announce-restless` after 3 quiet periods (`state.calm`), `fame` (favourite ≥ 2, booed ≤ −2), and up to
  +3 events per period in big arenas. Saved characters keep a record in `localStorage["arenaRecords"]`
  (`storedRecords.ts`, `addMatch` once per `matchKey`), shown by `ArenaRecord` on roster cards and character pages.
- Magic, ailments, companions (spec 015, `specs/015-arena-magic/`): casters favour spell events (×3); `ailments`
  (poisoned, sick, blinded, silenced, frightened, bleeding, exhausted, cursed) come from `inflict` on event kinds, tick
  each period (`until`), are cured by `remedy` kinds (`cures`, sought first 40% of the time) and by care; silenced
  casters cast nothing, cursed checks keep the worse of two rolls. A fallen master's companion becomes a `stray`
  (adopt / revenge from the next period); companions can be `killed`. Performance: kinds are pre-filtered per fighter
  (`fitsForever`, cached), partners scanned from a random start in pooled lists; heavy invariant tests are split.
- Figures (spec 015): `setup.figures` (≤ 6 side characters: first name, gender, occupation, `sourceId`), added from
  saved NPCs or at random (`FigurePicker`, `figureOf`); kinds with `figure` (occupations or `'any'`) need a match and
  write `{npc}` / `{npcRole}` (occupation label); `EventResult.figure` is the index. Links carry them as a 4th, optional
  payload element (indexes of `Genders` / `Occupations`), so links without figures are unchanged.
- Themed arenas (spec 016, `specs/016-arena-themes/`): `setup.theme` (frozen, jungle, ruins, desert; none = classic),
  `ARENA.themes` (weight `boost` by event id, `animals`), kinds with `themes` only in those arenas (filtered in
  `fitsForever`), `announce-theme-<id>` opens round 1; `ThemePicker`; links carry it as a 5th optional element.
- Tournaments (spec 016): `setup.tournament` = `{ matches: 2–9, current }`; match n is `tournamentMatch(setup, n)`
  (seed `${seed}:${n}`); `tournamentStandings` replays the matches (5 per win, 1 per foe defeated, 1 for the finale);
  `FormatPicker` (a −/+ stepper; 1 = single match) in the roster, `TournamentStandings` and "Next match" under each summary; links share one match.
- Multi-kills and guests (maintainer feedback): `rampage` group events (one against 2–3 foes; outcomes multi, defeat,
  hurt, defeated); `announce-multikill` (with `count`) when one hand puts several out at once; after `GUEST_DEFEATS`
  (3) victories a guest gladiator gets a bounty (`state.bounty`, `announce-bounty`): coalitions target them (×4), and
  whoever brings them down is healed and cheered (`announce-bounty-claimed`). Status chips explain themselves (`stateNotes` gives label + hint,
  `HintChip` tooltips).
- Highlights, heritage, statistics (maintainer feedback): `HighlightReel` replays `summary.moments` under the summary;
  `titlesOf(record)` gives titles (crown, triple crown, legend, terror, regular) shown by `ArenaRecord`;
  `arenaRecords.stats` counts every finished own match (plays and wins by `class.`/`race.`, eliminations by
  `killCause`), shown by `StatsPanel` on the roster.
- Setup (maintainer feedback): `setup.randomTheme` / `randomSeason` (and older `tournament.randomArena`) draw the arena
  and season per match (`${seed}:arena[:n]`, `${seed}:season[:n]`); always play `playedSetup(setup)`. `ArenaConfig`
  (`src/content/arenaConfig.ts`: theme, season — ids or `random` —, matches, voice) with `configOf` / `withConfig`;
  built-in `PRESETS` (names `arena.preset.<id>`) and saved ones in `localStorage["arenaPresets"]`; `PresetPicker` shows
  "Custom" when nothing matches. The narrator's voice is chosen in the roster (`NarratorPicker`), not during a match.
- Wounds go where the text says: event kinds with `part` (leg, arm, head) wound only that part (`state.part`).
  `gear` group events (teammates, `shareGear`) share out weapons and protections to whoever uses them best (success,
  same, failure → cohesion). Every match ends with `announce-end` (the winners, in every voice).
- Lists agree in number: `{{fallen:singular|plural}}` (also `all`, `others`, `hurt`, `looter`) whenever a list is the
  subject of a verb; `{all}` in events always holds two names or more, `{fallen}`, `{hurt}` and recaps may hold one.
- Seasons and commentator (maintainer feedback): `setup.season` (fullmoon, harvest, eclipse; `ARENA.seasons`: weight
  by event type, magic bonus by phase, off-screen meal bonus), kinds with `seasons`, `announce-season-<id>`,
  `SeasonPicker`, 6th optional link element. The narrator comments once per period at most (`announce-first-blood`,
  `-comeback`, `-upset`) and has voices (`playback.voice`: random — the default, drawn per match by `voiceFor(choice, seed)` —, classic, epic, sarcastic; `texts.voices[voice][id]`, same
  placeholders as the classic line), passed to `renderEvent`/`eventParts`.
- Equipment and monsters (maintainer feedback): items have an optional `rarity` (`rare` crafted, `legendary`); loadouts,
  guests and storage only use `STARTING_ITEMS`; `findItem` gives rare items from round 3 (chests more, legendaries
  rarely, each legendary once) and often completes a half-held recipe. `craft` kinds (`craft: { from, to }`) merge two
  items. About 1 match in 4 (`MONSTER_CHANCE`, `${seed}:monster`, themed arenas use their own) releases a monster
  (`ARENA.monsters`, `{monster}`/`{theMonster}`, French texts say "la créature", never agree with it, never after à/de):
  while it prowls, each period opens with a `monster` group fight (rivals first, bonds between sides; outcomes slain,
  costly, fallen, wounded, repelled); the last blow takes its legendary loot; unbeaten, it leaves after
  `MONSTER_PERIODS` (`announce-monster-leaves`). `match.monster` keeps id, round, slain.
- Export (maintainer feedback): `chronicleOf(setup, match, locale, voice)` (`src/content/arenaChronicle.ts`) tells the
  whole match; `chronicleText` writes Markdown, `chronicleHtml` a standalone page (escaped, portraits as absolute or
  data URLs) to print as PDF; `ExportMenu` downloads either once the match is finished.
- `MatchView` must simulate with everything that changes a match (`figures`, `theme`, `season`), and the standings
  with the tournament's `randomArena`; a page test checks the chosen arena and season are played.
- Closing pass (maintainer feedback): `ArenaGuide` (folded, under the roster) explains the mechanics; chronicles list
  the match in numbers (periods, eliminations by `killCause`, the monster); failed remedies are not retried by the same
  contestant (`state.tried`); a data test checks every event only waits for ailments (lasting > 1 period), items,
  perks, arenas and seasons that exist. Balance measured over 2,000 matches: class win rates within 13–19%.
- Invariants tested over 1,000 matches: one winning side within the round limit, teammates never defeat each other,
  good characters never betray; balanced teams beat single-class teams (coverage bonus, `BALANCE_BONUS`).

## Campaign (spec 018, stage 1)

- `/campaign` (list), `/campaign/new` (`PartyComposer`: 1–6 members from My collection or drawn with `drawMember`;
  `composeParty` + `saveComposedParty` save it as a party), `/campaign/:id` (play). Nav item between Arena and My
  collection. Specs and later stages: `specs/018-campaign-mode/`.
- Types in `src/types/campaign.ts`. A `Campaign` stores only its inputs (seed, company snapshot with member ids
  `m1`…, arcs with villain and goal, `choices` per arc, `retired`); `replay(campaign)` folds `step` over the choices
  (`advance` mutates one copy, so 1,000 decisions replay in well under 100 ms). `choose` records a choice and draws
  the next arc; `retire` works at an arc end or mid-arc. The state is never stored.
- Engine modules (maintenance split): `campaign.ts` keeps the steps, the resolution of choices and the hot path of
  replays (drawing scenes, `fits`, members, option views; calls between modules cost more in tests, and the replay
  budget is tight). It re-exports the public API of `campaignStart.ts` (arcs, cast, recruits, first state),
  `campaignOutcome.ts` (effects, days, dire states, costs, defeats), `campaignRoad.ts` (places, rumours, crossroads),
  `campaignLair.ts` (lair in town, rivals at the lair), `campaignFight.ts` (the duel flow), `campaignVigil.ts` (vigils,
  acts, no return, adversary moves) and `campaignVisit.ts` (towns, services, infiltration, districts); import from
  `@Content/campaign`. These modules import each other: no module-level value may call into the cycle; between
  themselves they import straight from the module that holds a name. Within one draw, `castFit` is remembered per set
  of cast conditions (`withCastMemo`).
- Text modules: `campaignText.ts` renders decisions and entries and re-exports `campaignTextPeople.ts` (names and
  placeholders), `campaignTextLines.ts` (costs, loot, clues, hints, vigils), `campaignTextNarrator.ts` (announcements,
  endings, openings) and `campaignTextScene.ts` (exits, farewells, settings, sky).
- Engine `src/content/campaign.ts`, pure and seeded per step: `${seed}:draw:${arc}:${turn}`, `${seed}:roll:${index}`
  (through `campaignDice.stream`, which tests mock), `${seed}:arc:${n}` (length 6–12 and twist, never shown),
  `${seed}:villain:${n}`, `${seed}:skills:${memberId}` (arena skills). Rolls: d100, 1–10 critical success, 91–100
  critical failure, ≤ chance success; the chance shown is clamped to 10–90 and `ChanceBreakdown` lists every source.
  Cursed members roll twice and keep the worse.
- Dire states: body (deathsDoor −15, gravelyIll −10; escalation kills unless a healing potion saves), standing
  (company: outlawed, swornEnemy −5 social, hunted −10; escalation adds hunted), magic (cursed; escalation makes it
  `held`, −10 everywhere). Escalation also comes from a critical failure in a situation whose `family` is held.
  Remedy situations (`when.dire`) weigh ×3. Arc endings come from the climax (a victory with a death is bittersweet);
  game over when nobody is free.
- Content: `src/data/content/campaign.json` (tuning, kits per class, situations with nodes, options, four outcomes or
  `auto`, `next` follow-ups) and `src/data/locales/<locale>/campaign.json` (texts, villains, goals, dire labels,
  narrator lines per voice). Placeholders `{actor}`, `{other}`, `{villain}` (rendered by `campaignText.ts` with the
  arena's `fillActorText`); party scenes name nobody; `{other}` needs `members.min ≥ 2` or a personal scene.
  `src/data/campaign.test.ts` checks graphs, parity and French rules (never `{actor}` after de/que/le…). Content is
  built by a Python builder kept outside the repo.
- Storage: `localStorage["campaigns"]` = `{ version: 1, campaigns, npcUse }` (`storedCampaigns.ts`, zod per campaign,
  at most 20, unknown villains and goals redrawn from the seed). `CampaignProvider` replays a campaign once when it is
  opened, then steps it.
- UI: `CompanySheet`, `DecisionPanel`, `ChanceBreakdown`, `OutcomeView` (outcome colours `outcome.<id>` in the
  palette), `TaleView` (lines typed with `useTypewriter`, now in `src/hooks/`, speed and voice from the arena's
  playback), `Journal`, `CampaignList`; `HintChip` moved to `src/components/common/`. Never show a chapter number or
  an arc length.
- `withSeededRandom(seed, fn)` (`random.ts`) swaps `Math.random` and `crypto` while `fn` runs (seeded characters in
  tests and simulations); `campaign.sim.test.ts` plays 1,000 arcs.

## Campaign stage 2: time and roads (spec 018)

- Calendar: `seasonOf(campaign, day)` (seasons of `tuning.seasonDays` from `startSeason`, drawn from `${seed}:season`;
  older campaigns get the same draw). Every day passes through `passDays`: one ration per free member (`supplies` are
  person-days), hunger without food (−5 per level from 2, capped at −20; from `starveFrom`, `exhausted`/`sick` every
  other day, never death), season changes and the villain's clock. Arcs start `arcGapDays` later, rested, fed and
  restocked to `restockDays` per member.
- Villain's clock: `villainClock = day − arcDay + villainBonus` (`{ villain: n }` effects); each `villainDays`
  threshold is told once (`announce-villain-<n>`) and gives −`villainPenalty` to climax options (source `villain`);
  a climax reached before the first one gives `swiftReward` (`announce-swift`).
- Fatigue: travel days over `travelFatigue`, and lost melee/ranged rolls; `rest` clears it.
- Crossroads (`crossroadsFor`, `${seed}:road:${arc}:${turn}`): between two situations (never first, never before the
  climax), 2–3 destinations of distinct kinds (sometimes a known place), travel days and danger from
  `CAMPAIGN.places`, plus a day's camp when someone's fatigue is ≥ 2. The kind filters the next draw (`places`,
  place-free situations everywhere, fallback to any place); danger weighs encounters (`dangerWeight`).
- Places are `{ kind, name }` (an index into `places.<kind>` of the locale texts, names carry their article: never
  `{place}` after à/de/le); the first arc starts in the party hook's kind (`hookPlaces`, `Arc.placeId`).
- Situations: `seasons` (only then), `bonusFor` `season.<id>` (source `season`), `needs.season` (reason `season`),
  `when.noSupplies` (food short, ×3). Entries now include `crossroads` and `announcement` (narrator lines
  `announce-*`, rendered with the playback voice) and carry their `day`.

## Campaign stage 3: towns (spec 018)

- A crossroads destination of kind `town` calls `enterTown`: a hunted company may meet `town-guards`
  (`guardChance`, `${seed}:guards:${index}`); else a `town` decision lists the town's own buildings (`townOf(place)`:
  12 towns in `CAMPAIGN.towns`, size village/town/city, buildings vary: not every town has a temple or a merchant) in
  `BUILDINGS` order, then `leave`. A building's first entry in a visit may start one of its situations
  (`buildingSituationChance`, `${seed}:visit:${index}:${building}`, `inTown`; kind `town` situations are never drawn
  elsewhere); otherwise a `service` decision lists services with prices, then `back`. Visits never change `turn`.
- Prices: `priceOf` (−5% per reputation point, ×1.5 when outlawed/hunted); selling pays half (full at the guild hall);
  reasons `gold`, `full`, `outlawed`, `rumours`, `flag`, `told`. Stock is seeded per arc, town and building.
- Services: buy (to the best-suited member with room, `maxItems`), sell, supplies, upgrade (+`forgeStep` per level in
  `MemberState.upgrades`, max `forgeMax`), forge (arena `craft` recipes), cure (wounds, ailments, body dire states;
  curses at the temple and mage tower; temple refuses outlaws), inn (a fed day + rest), rumour (`heard`, `rumours`;
  rumoured situations weigh ×3), study/bless/cart (`state.flags`: +5 lore, +5 to the next roll, one day less on the
  next road), fight (`arena-prize-fight`, once per arc).
- `state.clock` counts decisions outside towns (ailment expiry). Entries `town` / `service` carry `building`,
  `service`, `item`, `price`, `inTown`; `DecisionPanel` renders `BuildingRow` / `ServiceRow` (`serviceLabel`,
  `BUILDING_ICONS`), the page header shows the size and building; stubs `townCampaign()` / `shopCampaign(building)`.
- The chance of an option is underlined and its breakdown shows in a tooltip (hover, focus or tap), like the arena.

## Campaign stage 4: bosses, recruits, tensions (spec 018)

- Bosses: situations of kind `boss` with a `threshold`. Villains with a `bossId` may end their arc on it
  (`villainBossOf`, `bossClimaxChance`); roaming bosses (`middle`/`twist`, at most one per arc, from `bossFromTurn`).
  `situation.pressure` (success +1, critical +2, `{ pressure }` effects) jumps to node `beaten`; `outOfFight` members
  never act again in that fight (`fighters`). `DecisionPanel` shows `pressureLevel` as words (`campaign.pressure.0–3`).
  `isClimax(situation)` replaces `kind === 'climax'` everywhere.
- Recruits: `Arc.recruits` (`recruitsFor`: one generated with `${seed}:recruit:${arc}`, one from My collection via
  `pool`, ids go on `m{n}`); `startCampaign(..., pool)` and `choose(..., pool)` draw them (the next arc is drawn
  before it begins). Recruit scenes (`when.recruit`) keep the newcomer as `{other}`; a `{ recruit: true }` outcome
  sets `state.offer`, then a `recruit` decision (`RecruitCard`); `resolveRecruit` adds the member (`joinState`).
  Weights by company size (`recruitWeights`, 0 at six), `recruitCooldown` after a death. Storage fills missing
  recruits from the seed.
- Growth: notable options raise the skill on success (`progressMin`–`progressMax`, ceiling `base + progressCeiling`
  and `skillMax`); a climax victory raises each member's most used skill (`state.used`). Item passives
  (`CAMPAIGN.passives`, `passivesOf`): `bonusFor` / `needs.passive` (reason `passive`), `pathfinder` (−1 day on wild
  roads), `poisonResist`.
- Tensions (never shown before choosing): `clashes` offend members with that alignment part (`offended` chips),
  bond −1, hidden `discontent` +1–3 against a hidden `tolerance` (4–9); past it, `breakChance` breaks them: the evil
  become `state.betrayer` (betrayal scenes, `when.betrayer`), the others leave. Arc ends soothe the gauge. Bonds
  (`bondOf`, ±`bondModifier` at `bondAt` in scenes naming `{other}`) show on the sheet as close / at odds. Never render
  `discontent` or `tolerance` (a test compares renders).
- Splitting: `{ away, turns }` (someone always stays), `awayUntil` counted in `state.situations`, rejoin with
  `announce-rejoin`; errands in town (`errand:<member>` options, one per visit) are played on leaving, outside the
  arc's `turn` count. Arc starts bring everyone back.
- Announcements may name a member (`Entry.member`). Openings (`openingLines`, texts `openings`) start the tale at a
  campaign's and each arc's start. Stubs: `bossCampaign`, `recruitCampaign`, `splitCampaign`.

## Campaign stage 5: cast, links, chronicle, records (spec 018)

- Cast: each arc has 4–6 side characters (`Arc.cast`, `castFor(seed, arc, npcs, npcUse)`, ids `c<arc>-<n>`): roles
  ally, merchant, informant, rival and sometimes a traitor (`CAST_ROLES`, append only); at most half come from saved
  NPCs (fewest uses first, `npcUse` = `${campaignId}:${arc}` lists in `localStorage["campaigns"]`), the others are
  generated from `${seed}:npc:${arc}:${i}`. Cast members never join the company; the ally recruit scene vouches for
  the arc's generated recruit.
- Attitudes −3..+3 (`state.attitudes`, `attitudeWord`: hostile ≤ −2, friendly ≥ 2), `{ attitude }` effects (a critical
  failure takes one more), cast scenes `when.cast` / `when.attitude` (least recently seen first, `state.lastSeen`).
  Friendly merchants −10%, hostile ones refuse (reason `hostile`); a friendly informant gives a rumour for free. A
  traitor looks like an ally until revealed (`cast:<id>` in `revealed`, `announce-traitor` once). Texts use `{npc}`
  (first name) and `{npcRole}` (occupation, lowercase), only in cast scenes; never after de/que/le….
- 6 more villains (no boss) and goals. `CastList` (in `CompanySheet`) shows the people met, role, attitude, and
  "Save to My collection" for generated ones (`NpcContext.saveSharedNpc`, optional context).
- Epilogue (`campaignEpilogue.ts`): `epilogueOf` gives every member ever in the company a paragraph by `fateOf` and
  alignment, a title (`titlesIn`: `quest:<goal>`, worded by the goal's `honour`; `bane:<villain>` only in older records; `lastStanding`, `veteran` at 5 arcs) and the closest bond, seeded by
  `${seed}:epilogue:${id}`; told after the narrator's last line and in the Journal.
- Records: `localStorage["campaignRecords"]` (`storedCampaignRecords.ts`, `addCampaign` once per
  `${id}:${arc}` / `:end` / `:fell:<member>`, kept in `CampaignProvider`'s state), shown by `CampaignRecord` on
  character pages next to `ArenaRecord`. `state.arcEnds` and `state.fallen` feed them.
- Links: `<app>/campaign#g1.<deflate-raw base64url>` (`encodeCampaignArc` / `decodeCampaignArc`, contract in
  `specs/018-campaign-mode/contracts/share-link-g1.md`): inputs up to the arc, replayed exactly; `SharedArc` shows it
  read-only and can start a campaign with that company. "Share this arc" on the play page.
- Chronicle: `campaignChronicle.ts` (`chronicleOf`, `chronicleText`, `chronicleHtml`, `escapeHtml` from the arena's);
  `ExportMenu` is now common (`src/components/common/exportMenu/`, labels + `text()` + `page(portrait)`), the arena's
  is a wrapper.
- Dice with suspense (maintainer feedback): after a choice with a roll, `DiceRoll` shows two percentile d10
  (`percentileDice`, `src/content/dice.ts`: tens 00–90 + units 0–9, "00" + "0" = 100, never 0); the tens die stops
  first, then the units die, then the result (criticals shake and glow); a cursed member rolls two pairs, the better
  one dimmed. Duration follows the playback speed (`DICE_PACE`); skipped by click, key or "Skip", and with reduced
  motion; not replayed when a campaign is opened again.
  Stage 6 look: a dark tray (`campaign.bar`) with SVG d10s (tens in `primary`, units ivory), a 1–100 scale (success
  span, critical ends, a mark where the roll fell) and the outcome's wax seal under it.
- Stored choices allow up to `MAX_OPTIONS` (99) per decision (shops can list more than 9 options).

## Campaign map (spec 019)

- `CampaignState.trail` (`Stop = { place, arc }`, pushed by `visit()`: arc starts and crossroads destinations) is replayed,
  never stored. `src/content/campaignMap.ts`: `mapOf(campaign, state)` places each new place near the one the company
  came from (seeded `${seed}:map:<order>`, boxes for icon and label sized on the longer of the en/fr names, no overlap,
  positions never move), roads (`road`, or dashed `arc` between arcs), `itineraryOf`, and `mapSvg` (line `GLYPHS`, print
  palette) for the chronicle page; the text chronicle lists the itinerary.
- Painted icons `public/images/map/<kind or town size>-<n>.webp` (`ICON_VARIANTS`, variant from
  `${seed}:map:icon:<place>`) on `parchment.webp` (veiled in dark mode); painted once with Cloudflare Workers AI
  (research R8). Roads fade under icons and labels through an SVG mask.
- `CampaignMap` (folded "Map" section on the play page, and in `SharedArc` as at the end of the shared arc) never shows
  untaken destinations; a hidden ordered list gives the itinerary to screen readers.

## Campaign feedback (maintainer feedback, after spec 019)

- Nothing about the odds before a choice (no percentage, no risk word, no breakdown); the dice show the numbers
  after it. Each member's exact skills open from the sheet in the arena's `SkillGrid`.
- Company name: `companyNameOf(campaign, locale)` = `campaign.name` or one of `companyNames` (parallel lists per
  locale, `${seed}:company`); a campaign started from a saved party takes the party's name (`start(..., name)`); `rename` in `CampaignContext` (≤ 60 characters, empty draws again); shown as the sheet
  title, the list cards and the chronicle title. Story texts still say "the company".
- `CompanySheet`: reputation and items are `HintChip`s (item hint: arena description without its numbers, skills
  helped, passives, forge level). Growth is permanent (`effect.progress` says so); no growth chips.
- Roads no longer tire. Danger belongs to where the company is: `dangerOf(state.place)` weighs encounters and adds
  `dangerDifficulty` (source `danger`) to every roll there, outside town buildings; the page header shows it.
- Openings: `openings.seasonScenes`, `placeScenes` (start with `{Place}`), `rumours` (`{villain}`) build the scene.

## Campaign plot (spec 020), stage 1

- Rules gate: `Arc.rules` (`PLOT_RULES = 1`, stamped by `startCampaign` / `choose` on new arcs; absent = 0 = pre-020,
  replayed exactly). Arcs in progress keep their rules until the next arc. `Situation.since` hides newer content from
  older arcs. `src/content/__fixtures__/campaigns-pre-020.json` (20 campaigns recorded on the old engine,
  `RECORD_FIXTURES=1`) is replayed by `campaign.compat.test.ts`: any change to older arcs fails it. Links carry `rules`
  as an optional 6th arc element; storage clamps it.
- Acts (`src/content/campaignPlot.ts`): `actPlan(seed, arc, length)` (own stream `${seed}:acts:${arc}`) splits the arc
  into lead (≥ `leadMin`), hunt (≥ `huntMin`, holds the twist and roaming bosses) and confrontation (the climax);
  `Situation.acts` (default from `stages`) filters draws. `state.act` / `actStart`; acts never show numbers.
- Vigils (in `campaign.ts`): between two acts, a `vigil` talk (bond ±1 or a secret), a `watch` decision (perception
  roll; critical success rests everyone, failure loses `watchLoss` rations each, critical failure wounds someone) and
  a `camp` decision (`tend` cures the most hurt, `mend` rests and gathers food); neither changes `turn`. Then
  `announce-act-hunt` / `-confrontation` (every voice). Stubs `actCampaign(act)`, `vigilCampaign('watch'|'camp')`.
- `questOf` (`campaignQuest.ts`) gives the act name, a sentence (`acts.<act>.sentence`) and a `progress` for the
  banner only; `Trail` shows it above the tale and in `SharedArc` (nothing for rules-0 arcs). Chronicles get act
  headings.

## Campaign plot (spec 020), stage 2: clues and the point of no return

- `PLOT_RULES = 2`; rules-1 arcs are recorded in `src/content/__fixtures__/campaigns-020-rules1.json` and replayed
  exactly by `campaign.compat.test.ts`, like the pre-020 ones.
- Clues (`src/content/campaignClues.ts`): `cluesFor` draws 3–4 per arc (`weakness` first, `${seed}:clues:${arc}`,
  `[]` before rules 2); kinds weakness, wayIn, insideAlly, lieutenant, truePlan; texts per villain in the locale
  `clues` section (found, option, study). Found by clue scenes (`when.clue`, `clueWeight`), `{ clue }` effects
  (`'any'` on successes of investigation, discovery, social, encounter, journey options), a watch's critical success
  (`watchClueChance`) and friendly cast advice. Hidden modifiers: `clue:<kind>` (+`clueBonus`, more when studied) and
  `clues` (`missingClue` per unknown weakness / way in at the climax).
- Nothing on the cards: a clue opens an option (`needs.clue`, `replaces`) that takes the place of an ordinary one at
  the same position, same shape, label from the clue's `option` text; the count, order and look of the cards never
  tell which choice is best. After a roll, `Entry.knew` tells which facts counted (`campaign.knew`).
- Endings: every clue found and a success → victory; no clue found → a victory is bittersweet (`endingWithClues`).
- Point of no return: a `noReturn` decision before the confrontation, `strike` or `prepare` (`prepareDays`,
  villain +`prepareVillain`, `announce-prepare`, one more scene; at most `prepareMax`, then reason `noReturn`).
  Camp `study` deepens a found clue.
- `questOf` gives `clues` (kind, found, text) and `knowledge` (studied clues, open rumours, friendly advice, `seen`
  lines); `Trail` shows a seal (◈) per found clue, the Journal a quest section (known, still in shadow, notebook by
  day) above the tale, `SharedArc` and the chronicles what was learned. Stubs `knowing`, `noReturnCampaign`,
  `clueCampaign`, `studyCampaign`.

## Campaign plot (spec 020), stage 3: exits, leavings, sky

- `PLOT_RULES = 3`; rules-2 arcs are recorded in `src/content/__fixtures__/campaigns-020-rules2.json` and replayed
  exactly by `campaign.compat.test.ts`.
- Exits, leavings and settings are rendering only (no entry, no draw): `situations.<id>.exits` (one line per outcome,
  an option id key overrides it; climaxes have none), `situations.<id>.leave` or `leavings.<kind | person | town>`
  (`{place}`, `{Place}`, `{npc}`), `settings.<time>.<weather>`. `campaignText.ts`: `sceneEnded`, `exitLine` / `exitOf`,
  `leavingLine` (variant from `${seed}:leave:${index}`; none while a scene goes on, after a climax or before an arc's
  end), `placeAt` (place from the trail), `settingLine` / `settingOf` / `pendingSetting` (key `${seed}:${entry index}`).
  The page tells the outcome and its exit (`OutcomeView`), then the leaving line (dashed rule in `TaleView`), then the
  next scene's setting; the Journal, the chronicles and `SharedArc` tell them too. `src/data/campaign.test.ts`
  checks exits for every outcome, fallbacks, settings for every season's pairs, no digits and a banned vague list.
- Sky (`src/content/campaignSky.ts`): `skyOf` draws time and weather from `${seed}:sky:${arc}:${turn}` with
  `tuning.sky.weights[season]` (snow only in winter), rules ≥ 3 only, never in towns or errands;
  `state.situation.sky` and `Entry.sky`. `skyModifiers` (fog perception, storm athletics, snow survival, night −5 and
  +5 stealth; sources `sky.<part>`) join the option's modifiers; after the roll `OutcomeView` says in words what the
  sky did (`skyCounted`, `campaign.skyCounted.<key>`). `SkyChip` in the page header (words and a `HintChip`, no
  number). Stubs `skyCampaign(weather)`, `leavingCampaign(outcome)`.

## Campaign plot (spec 020), stage 4: the adversary and dialogues

- `PLOT_RULES = 4`; rules-3 arcs are recorded in `src/content/__fixtures__/campaigns-020-rules3.json` and replayed
  exactly by `campaign.compat.test.ts`. `drawArc(seed, n, previous)` without `foes` is the old draw (fixture
  `drawArc-stage3.json`); with `state.foes` it never draws a beaten villain, favours escaped ones (`returnWeight`) and
  gives a returning villain a new goal. Villains and goals with `since: 4` (six each) only reach new arcs.
- `src/content/campaignAdversary.ts` (`hasAdversary` = rules ≥ 4): lieutenants (`lt-<villain>-<n>`, fates
  campaign-wide in `state.lieutenants`: met, beaten, spared, escaped; a beaten one never comes back), schemes (three
  stages, told by `announce-scheme` at each act), moves at act changes and on each "prepare" (`MOVES`: lieutenant,
  closeTown — the town's buildings refuse with reason `closed` —, hostage — a cast member held, rescue scenes
  `when.move: 'hostage'` —, bounty, ward — climax options −`wardPenalty` until the weakness is found, told after the
  roll by `Entry.warded` —, ally — a cast member turns hostile); a lieutenant is named before every confrontation.
- Fates: every non-victory arc ending carries `fate` (escaped, fallen, banished, holds), stored in `state.arcEnds`;
  `endLine` / `endTitleKey` (`campaignText.ts`) pick `end-<ending>-<fate>` and `arcEnd.title.<ending>.<fate>`.
  An escaped villain can return (`announce-returning`, `openings.returning`, with the place it was last seen).
- Sworn enemies: gaining `swornEnemy` sets `state.sworn = { by, since }` (`cast:<id>` or a `foes` group from the
  scene's `swornBy`); revenge scenes `when.sworn` weigh ×`swornWeight` and name `{foe}` / `{Foe}`; amends end it. The
  sheet names the foe (`campaign.sworn.label`).
- Rendering: `fill` takes people (`peopleFor`: `{lieutenant}`, `{npc}`, `{foe}`, `{Key}` capitalised,
  `{{key:m|f|n}}`); `narratorLine(..., told)` takes the entry's move, lieutenant, sworn enemy, place and act. Never
  put `{lieutenant}`, `{foe}` or `{npc}` after de/que/le… (test). `questOf` gives `adversary.scheme`/`fate`, `people`
  and `lastMove` (Journal, `SharedArc`); `CastList` lists the adversary's people and a "Held" chip.
- Dialogues: nodes with `dialogue: true` have locale `dialogue: [speaker, text][]` (npc, lieutenant, actor, other);
  `renderDecision(...).dialogue` names each speaker; `DialogueView` shows bubbles (people met left, company right)
  after the scene's first sentence; the plain text stays for screen readers, the Journal and the chronicles.
- Stubs: `moveCampaign`, `lieutenantCampaign`, `returningCampaign`, `swornCampaign`, `fateCampaign`,
  `dialogueCampaign`. Engine tests and a many-arc simulation in `campaign.adversary.test.ts`.

## Campaign plot (spec 020), stage 5: marks

- `PLOT_RULES = 5`; rules-4 arcs replay exactly through the earlier fixtures (`campaign.compat.test.ts`). New scenes
  carry `since: 5`.
- Marks (`src/content/campaignMarks.ts`, `hasMarks` = rules ≥ 5): `state.marks` = `injuries` (per member, at most
  `MAX_INJURIES`: limp, scar, blindEye, stiffHand; `injuryMalus` on skills, limp adds `limpDays` to wild roads),
  `debts` (creditor, small/heavy, open/paid/broken; due `debtDue` arcs later, `debt-collector` waits in town),
  `favours` (owed/owing, used), `standing` (per town key `town:<name>`, −2..+2: barred, cold, neutral, welcome;
  prices ×`standingFactor`, a barred town's buildings refuse with reason `barred`), `rivals` (met, ahead, behind,
  beaten) and `omens` (told, fulfilled when their scene comes: `announce-omen-fulfilled` recalls them). Replayed,
  never stored; draws from `${seed}:marks:${index}:${key}`.
- Effects `{ injury }`, `{ debt }`, `{ favour }`, `{ standing }`, `{ rival }`, `{ omen }`; conditions `when.debt`,
  `favour`, `standing`, `rival`, `omen`, `injury` (scenes weigh ×`markWeight`). A critical failure in melee or
  athletics on a wounded member may leave an injury (`injuryChance`). People are `cast:<id>` or `creditor:<id>`
  (`personOf`); texts use `{creditor}`/`{Creditor}`, `{rival}`/`{Rival}` (never after de/que/le… nor à/de/le…; rival
  names are plural with "les"), dialogue speakers `creditor` and `rival`.
- A favour's option (`favour: true` + `replaces`) takes an ordinary option's slot only while one is owed
  (`withFavourSlots`): same count, order and look.
- Shown in words, never numbers: injury chips on `CompanySheet`, creditors and rivals in `CastList`, side leads
  (`questOf(...).sideQuests`, an omen never says which scene it foretells) in the Journal, `SharedArc` and under each
  arc in the chronicles, a standing chip and the refusal line (`refusedLine`) in a town's header and tale, and
  `marksEpilogue` after the epilogues. Shut buildings are disabled and say why.
- Stubs `marksCampaign(kind)`, `barredCampaign`, `favourCampaign`, `omenCampaign` (state only), `debtPlayed`,
  `omenPlayed`, `townPlayed` (played, for page tests); `Campaign.barred.test.tsx` mocks `standingOf` (being barred
  takes two bad turns in one town, rare in seeded play). Simulations in `campaign.marks.test.ts`.

## Campaign plot (spec 020), stage 6: the play page

- Layout (`Campaign.tsx`, mockups frozen in the spec): `GameBar` (name → `RenameDialog`, gold, rations as days,
  reputation word, season and day; Journal/Map/Company with keys; "More" holds narrator, share, export, retire),
  `Trail` (act, title, sentence, road with banner, seals and the lair), then a grid: main column (`data-region="main"`:
  `ScenePage` = painted header and the scene before folded, wrapping dice/outcome, `TaleView` and `DecisionPanel`) and
  on desktop a side column (`data-region="side"`: `MiniMap`, `PartyFrames`). On a phone (`down('sm')`) a fixed
  `TabBar` (`TAB_BAR_HEIGHT`) replaces the side column and the trail gets the map medallion.
- Panels (`usePanels`): `QuestJournal` (dialog, tabs Quests/Tale/Encounters/Company; `Journal` is now only the tale),
  `MapDialog` (full map, itinerary per arc, legend), `CharacterSheet` (drawer: skills, bag slots, bonds and marks;
  never discontent). `CompanySheet` has a `plain` mode for the journal and no longer renames.
- Choices: `ChoiceCards` (scene, crossroads, watch, camp, noReturn) show who leads, the label, approach and skill tags,
  roads as kind, days and danger in words; every card has the same shape whatever clues or favours lie behind it; keys
  come from CSS (`data-key`), never from the text. Town and service rows keep their lists with `aria-keyshortcuts`.
- `src/content/campaignView.ts`: words for reputation, days and food, `previousScene`, `conditionsOf`, `newsOf` (what
  a choice changed), `keyedOptions` / `keyOf` (1–9 over available options in display order).
- Consequences seen without numbers: the bar's changed value glows (`data-changed`, `game-bar-glow`), hurt frames
  shake, a new clue's seal drops onto the trail, the outcome is a wax seal (`data-seal`), tab dots on phone. News is
  computed only after a choice made here (nothing replays on reload); `reducedMotion()` drops every animation class.
- Keyboard (`useCampaignKeys`): 1–9 choose, J/M/C open, Escape closes; ignored while typing, with a modifier, while a
  dialog or menu is open, during the tale or the dice. Hidden hint `campaign.keys.hint`.
- Theme: `campaign` palette group (`bar`, `onBar`, `page`, `onPage`, `trail`, `fog`), AA-checked. In `sx`, sizes ≤ 1
  are fractions: visually hidden text uses `'1px'`. A responsive Typography variant overrides an `sx` font size: use
  a `Box` for small labels. Tests: `Campaign.layout.test.tsx`, `Campaign.keys.test.tsx`, `test/media/reducedMotion.ts`;
  the page stories hand the campaign to Storybook's localStorage mock.

## Campaign spec 021, stage 1: pace

- `PLOT_RULES = 6`; rules-5 arcs are recorded in `src/content/__fixtures__/campaigns-020-rules5.json` and replayed
  exactly by `campaign.compat.test.ts`. Arcs with rules < 6 still use `arcPlan`'s drawn length; `hasPace` = rules ≥ 6.
- `src/content/campaignPace.ts`: `state.pace` (`Pace`: scheme 0–3, clock, knowledge, run, stale, scenes, offered),
  replayed, never stored, never shown. `notePace` counts each finished scene (errands and climaxes aside), `noteMove`
  each adversary move; the scheme's clock adds the days spent in the arc (`schemeAt` stages, told by `announce-scheme`;
  stage 2 brings the twist through `state.twistDue`). Knowledge: clues (weakness and way in count double), studied
  clues, friendly allies and informants.
- `paceStep` after each scene: `hunt` (lead over after `leadMin` scenes, on a clue or a draw), `strikeOffer` (the
  `noReturn` decision once knowledge reaches `strikeKnowledge`, every `strikeEvery` scenes; "prepare" stays open while
  the scheme is below 3), `forced` (scheme complete or the hidden `paceCeiling`: `announce-scheme-complete`, then the
  vigil and the confrontation, no `noReturn`), `cold` (after `coldAfter` stale scenes, on a growing draw: arc ending
  `cold`, fate `escaped`, `announce-trail-cold`, the adversary can return). Draws `${seed}:lead|cold:${arc}:${turn}`.
- `stageAt` reads the act for paced arcs; a run of `runDanger` failures raises the danger one step outside towns
  (`dangerHere`, also in the page header). The trail's banner moves with knowledge and the scheme (`questOf`), never
  with scene counts. Stubs `coldCampaign()`, `playedCampaign(decisions, rules?)`; simulation in
  `campaign.pace.sim.test.ts` (measured distribution in the spec's research R2).

## Campaign spec 021, stage 2: the duel

- `PLOT_RULES = 7`; rules-6 arcs are recorded in `src/content/__fixtures__/campaigns-021-rules6.json` and replayed
  exactly by `campaign.compat.test.ts`. `hasDuel` = rules ≥ 7.
- `src/content/campaignDuel.ts` (pure, seeded): `startDuel` (foe and company resolves: boss, unbeaten lieutenants,
  members, death's door), `wear` (by outcome; weakness +, ward −, reinforcements on the next failure, a failure's chip
  from `${seed}:duel:${arc}:${n}:wear`), `adversaryAction` (`${seed}:duel:${arc}:${n}`, `actionChance`, weights by
  `fightBalance`: losing / even / winning), `duelEnd`, `victoryFate` (villain `fates`, leaning on the last approach)
  and `fightWords` (words only). `state.duel` is replayed, never stored, never shown as numbers.
- Exchanges are ordinary `situation` decisions on the climax's nodes with `duel` (words, last action, chase); the
  approach nodes keep their texts, an early ending leads to the adversary's ground (`duel.approach`), exchanges there
  are told with `duel.exchange`, later ones open on `duel.prompt` / `duel.chase`. Boss pressure is off in climaxes.
- Actions: press, reinforce (never once `wayIn` is known), flee (the next exchange is a chase; losing it → ending
  `escape`, fate `escaped`), bargain (decision `bargain`: refuse / accept → `bittersweet`, fate `bargained`, mark from
  the villain's `bargain.mark`: a heavy debt or a favour owed to `villain:<id>`, or the leader cursed), surrender
  (decision `surrender`: spare → `surrendered`, strike → `slain`, good members offended), sacrifice (a lieutenant
  beaten, foe +1), turn (a side character met turns hostile, company −1). Told by `announce-duel-<action>`.
- Ends: foe broken → `victory` with a fate (taken, slain, broken, banished, surrendered; still bittersweet with a death
  or no clue), company broken → `defeat` (holds / escaped), `duelCeiling` → `escape`. `closeArc` takes the fate;
  `foeFateOf` maps taken/slain/broken/surrendered to beaten, bargained to escaped. Titles `arcEnd.title.<ending>.<fate>`.
- UI: `DuelPanel` (words, last move, chase, `aria-live`) above the cards; bargain and surrender are two cards. Stubs
  `duelCampaign(action?)`, `bargainCampaign`, `surrenderCampaign`, `fledCampaign`, `climaxCampaign`; `bossCampaign(id,
rules?)`. Simulation in `campaign.duel.sim.test.ts` (measured in research R3).

## Campaign spec 021, stage 3: harsher failures

- Rules 8 (stage 3), then 9 (graded costs, below); rules-7 arcs are recorded in `src/content/__fixtures__/campaigns-021-rules7.json` and replayed
  exactly by `campaign.compat.test.ts`. `hasCosts` = rules ≥ 8; new scenes carry `since: 8`.
- Costs (`src/content/campaignCosts.ts`, research R4): after a rolled scene's outcome (not in duels or errands),
  `costWanted` on `failureRun` (rolled failures in a row) gives a cost: a failure that left nothing lasting
  (`leftAMark`) with `failureChance`, a critical failure always (`criticalChance`), or more with `criticalExtra`; heavy
  from `costRun`. Kinds (option `costs`, situation `costs`, `tuning.costs.byKind`): theft, fall, flight, seizure take
  an item (`state.lost`, `Loss.how`: stolen, broken, left, seized; relics only when heavy; gold, then the name when
  nothing fits), ally (attitude), debt (a marks debt), name (town standing, else reputation). Draws
  `${seed}:cost:${index}`; `Entry.cost` tells it with `costLine` (`costs.<kind>.light|heavy|purse`, `{theItem}`).
- Tolls (FR-066): seizure, ally, debt and name costs with gold ≥ `tollPrice` become a `toll` decision (pay / yield,
  no roll, the price on the paying card); `resolveToll` pushes a `toll` entry (`inTown` kept), then `proceedAfter`.
- Recovery scenes (`when.lost`, `recover-*`; `{theLost}` / `{TheLost}`, passed through `peopleFor`'s `item`):
  `{ recover: true }` gives back the most recent lost item. `when` keys must be listed in `WHEN_KEYS` or `fits`
  never sees them. Lost items show as `LostChips` (sheets, words: `campaign.lost.how.*`, French nouns) and as
  "Recover …" leads (`sideQuests` kind `recover`).
- Watch nights (FR-067): `nightFor` (`${seed}:night:${arc}:${act}`; no thief without items, no sleepless companion
  alone) puts `night: { kind, variant }` on the watch entry (`vigil.nights.<kind>.<outcome>[2]`); a thief on a failed
  watch steals; visitor, sleepless and sign ask a `night` decision (two cards, no roll: share/send, sit/rest,
  follow/ignore) before the camp. Stubs `tollCampaign`, `nightCampaign`, `lostCampaign`, `costCampaign`; measured in
  `campaign.costs.sim.test.ts` (82% of failures and 99% of critical failures leave a mark, game overs unchanged).
- The failure run is never shown (page test compares renders).
- Graded costs (maintainer feedback: no threshold the player can feel, nothing certain): `PLOT_RULES = 9`; rules-8
  arcs are recorded in `src/content/__fixtures__/campaigns-021-rules8.json` and keep `costWanted` (heavy from
  `costRun`). `hasGradedCosts` = rules ≥ 9 uses `gradedCostWanted` (`tuning.costs.graded`): each earlier failure in
  the run adds `runStep` to the chance of a cost and `heavyStep` to the chance it is heavy (`heavyCritical` more on a
  critical failure, `criticalChance` < 1), all under a hidden `ceiling` < 1; two draws, cost then weight.

## Campaign spec 021, stage 4: afflictions

- `PLOT_RULES = 10`; rules-9 arcs are recorded in `src/content/__fixtures__/campaigns-021-rules9.json` and replayed
  exactly by `campaign.compat.test.ts`. `hasAfflictions` = rules ≥ 10; new scenes carry `since: 10`.
- `src/content/campaignAfflictions.ts` (research R5): `state.marks.afflictions[member]` = `{ kind, arc, since, deep?,
overcome?, broken? }` (replayed, never stored). Kinds in `CAMPAIGN.afflictions` (`blocks`, `burdens`, `breaks`,
  `overcome`): six phobias, three handicaps (never lifted), three vows, the blood curse, nightmares. Options ask for
  tags (`option.tags`, plus implicit ones from the skill, approach and gold: `tagsOf`, `AFFLICTION_TAGS`).
- Leaders (`leaderFor`, only when someone is afflicted): members the option does not weigh on first (a burden counts
  here), then blocked members, vow-breakers last; a burdened or blocked leader keeps the worse of two rolls. The card
  says why the best-suited member does not lead (`OptionView.blocked` → `blockedLine`, same card shape, no odds).
- Sources, each a draw (`tuning.afflictions`, `${seed}:affliction:<index>[:key]`): critical failure facing a fear,
  critically lost duel exchange (handicap), accepted bargain (vow or blood curse), a death or a defeat (nightmares;
  a nightmare watch night may follow). A broken vow ends, adds discontent and −1 reputation. A kind carried deepens
  once; lifted or broken never returns. Scenes `when.affliction` (kind or family) and `{ overcome: true }` ease a deep
  one, else lift it; a critical failure there may deepen it (`{ affliction }`).
- Rendering: `afflictionLine` after the roll (situation, watch, bargain), `AfflictionChips` on `CompanySheet` and
  `CharacterSheet` (words; "deep" in the hint; overcome / broken), epilogue lines (`carried`, `overcome`, `broken`,
  `{name}`) and titles `overcame:<kind>`. Stubs `afflictedCampaign`, `blockedCampaign`, `overcomeCampaign`;
  simulation `campaign.afflictions.sim.test.ts`.

## Campaign spec 021, stage 5: living towns

- `PLOT_RULES = 11`; rules-10 arcs are recorded in `src/content/__fixtures__/campaigns-021-rules10.json` and replayed
  exactly by `campaign.compat.test.ts`. `hasLivingTowns` = rules ≥ 11; street scenes carry `since: 11`.
- `src/content/campaignTowns.ts` (research R6): towns have `people` (a race or `mixed`), `districts` (covering their
  buildings), `factions` (`CAMPAIGN.factions`: guild, temple, watch, ring, house; some hold a building) and
  `distrusts`. `rulerOf(campaign, place, falls)` draws kind (or nobody), temper, rule and, for people, a name of their
  race (`${seed}:ruler:<name>[:<falls>]`); after a fall, never persecuting. `state.marks.regard` (`people:<race>`,
  `faction:<id>`, `ruler:town:<name>:<falls>`, −2..+2, words hated…honoured) and `marks.falls`, replayed.
- Effects `{ regard: { people: race | 'town', faction: id | kind, ruler: true, by } }` (`'town'` in a mixed town moves
  its standing), `{ ruler: 'fall' }`; a `{ standing }` effect in a town of one people moves that people too
  (`echoStanding`). Conditions `when.ruler` (temper, `any`, `none`), `rule`, `regard`, `kin`, `distrusted`,
  `townFaction` (in `WHEN_KEYS`).
- On entering (`enterTown`): kin / distrust lines on the first stop in that town in the arc (`announce-town-kin`,
  `-town-distrust`, a member named), then guards, the debt collector, else maybe a street scene (`CAMPAIGN.streets`,
  `streetFor`); street and building scenes return to the town and count for the pace. Scenes name `{ruler}` /
  `{Ruler}` and `{faction}` / `{Faction}` (`state.situation` and entries keep `ruler` and `faction`; `peopleFor`).
- `townDecision(state, campaign?)` groups buildings by district (`OptionView.district`) and refuses with `shunned`
  (hated by the townsfolk, a seeded subset) or `faction`; prices use `state.town.factor` (`townPriceFactor`).
- UI: `TownChips` in `ScenePage`'s header (people, ruler with temper and rule in the hint, mood, the people's regard),
  district headings in `DecisionPanel`, `RegardChips` on `CompanySheet`; effect lines `effect.regard.*`,
  `effect.rulerFell`. Stubs `livingTownCampaign(name, regard)`, `streetCampaign(id)`, `streetPlayed()`; simulation
  `campaign.towns.sim.test.ts`.

## Campaign graded rules (maintainer feedback after spec 021 stage 5)

- **Rule for every new campaign mechanic: no threshold, count, cap or certainty the player can feel.** Never write
  "at −2 the shop refuses", "after two failures danger rises", "at most twice", "from day 8". Instead a value raises a
  chance (`rising(value, curve)` in `src/content/campaignGrades.ts`: `step × (value − from)^power`, under a hidden
  `ceiling` < 1), drawn on its own seeded stream; or a threshold is drawn per arc around the tuning (`jittered`).
  Words shown to the player (hated, cold, close…) may have bands; consequences never hang on them alone. Visible game
  structure (bag slots, company of six, skill range, critical bands) is not a threshold.
- `PLOT_RULES = 12`; rules-11 arcs are recorded in `src/content/__fixtures__/campaigns-021-rules11.json` and replayed
  exactly. `state.graded` is set at each arc start (rules ≥ 12) so functions without the campaign can read it; tests
  of the older fixed rules `delete state.graded`. Tuning in `tuning.grades`.
- Graded: town doors (standing → `barred`, people → `shunned`, holder faction → `faction`, per building and per visit,
  `state.town.visit`, `${seed}:door:<visit>:<building>:<source>`; the gate line only when every door refused),
  merchants (hostile / friendly per visit), a warm informant's free rumour, friendly advice in knowledge (by
  attitude), the hunger penalty (from the first day, hidden cap) and starving ailments (daily draw), the villain's
  days and the scheme's stages (drawn per arc: `villainDaysOf`, `pace.at`), the lead's end, the offer to strike
  (`strikeDrawn`: knowledge and recency), the trail going cold, danger after failures (`pace.raised`), debts called
  in, omens coming, mourning before a recruit, bonds (every point counts). Tests in `campaignGrades.test.ts`.

## Campaign infiltration and unfixed marks (maintainer feedback, rules 13)

- `PLOT_RULES = 13`; rules-12 arcs are recorded in `src/content/__fixtures__/campaigns-021-rules12.json` and replayed
  exactly. `hasInfiltration` = rules ≥ 13; `state.rules` is set at each arc start so marks, afflictions and duels can
  read it (tests of older rules `delete state.rules`). New scenes carry `since: 13`.
- Infiltration: after each refused building, `townDecision` lists a `sneak:<building>` row (service `sneak`); it starts
  `town-sneak` in town (`town.sneaking`). `{ sneak: 'in' | 'out' | 'caught', heat }`: in → inside the building
  (`town.building`), out → back to the street, caught → an arrest. `town.heat` adds up; each later step in town may get
  the company spotted (`happens(${seed}:spotted:${index}, heat, grades.spotted)`), which starts an arrest too.
- Arrests (`arrestScene`): cities play `town-arrest-<variant>` (failure → prison), smaller towns `town-chase-<variant>`
  (failure → driven out); the variant (both, fight, talk) is drawn (`${seed}:arrest:${index}`, `arrestWeights`, fight
  more likely under a hostile or persecuting ruler or a hating people, talk under a welcoming one). `{ arrest }`:
  free (slipped), prison (drawn days through `passDays`, a drawn fine, an item seized, standing −1), driven (standing
  −1); every arrest ends with the town left (`town.after`). No ordinary failure cost in these scenes (`isInfiltration`).
- Unfixed: no cap on injuries (the critical-failure chance fades by `injuryFade` per injury carried); afflictions deepen
  again with chance `deepFade ** depth` (`Affliction.depth`, eased level by level); debts are drawn (`lent` grows with
  the arc, `owed` with a drawn interest); duels start from drawn resolves (`duelSpread`, `${seed}:duel:${arc}:resolve`).
  Tests in `campaign.infiltration.test.ts` and `campaignGrades.test.ts`.

## Campaign spec 021, stage 6: hubs (rules 14)

- `PLOT_RULES = 14`; rules-13 arcs are recorded in `src/content/__fixtures__/campaigns-021-rules13.json` and replayed
  exactly. `hasHubs` = rules ≥ 14. Towns 12–17 (hamlets, two-district villages, the capital Highcrown) carry
  `since: 14` and are only offered to new arcs (`newPlace(..., rules)`); `mapSize` draws hamlets as villages and capitals
  as cities on the map.
- Districts: in a town of several districts, `townDecision` first lists the districts (`district:<id>` rows, service
  `district`), then the buildings of the one the company is in (`state.town.district`) and walks to the others. Each
  walk adds `tuning.hubs.districtHours` (`town.hours`); a full day of walking passes a day. Walks are told by
  `towns.walked`; `DecisionPanel` heads them "Choose a district" / "Districts"; the header names the district.
- Incidents (`CAMPAIGN.incidents`, `Situation.districts`): on entering a district (or a town of one district) an
  incident may break out (`${seed}:incident:<index>`, chance by size in `tuning.hubs.incidentChance`); every incident
  has an `auto` "stay" option. Hunt-only agents weigh ×`huntAgents`.
- Lairs in town: villains with `lair: 'town'` may wait in a town (`goToLair`, `${seed}:lair:<arc>`, a known town most
  of the time) when the climax is drawn: `state.lairTown`, `announce-lair-town`; the arc's end moves that town's
  standing (`lairStanding`, `announce-lair-town-won` / `-lost`).
- `townCampaign(name, walk = false)` pins the arc to rules 13 unless `walk` is set (tests of the older flat list).

## Campaign spec 022, stage 1: loot and clues told (rules 15)

- Specs in `specs/022-conversations-consequences/` (later stages: conversations, town talks, harsh defeats).
- `PLOT_RULES = 15`; rules-14 arcs are recorded in `src/content/__fixtures__/campaigns-022-rules14.json` and replayed
  exactly. `hasLoot` = rules ≥ 15.
- Loot (`src/content/campaignLoot.ts`): options with `loot` (`small`, `good`, `rich`) give, on success or better, gold
  within `tuning.loot[size].gold` or an item (chance `item`, a rare arena item with chance `rare`), drawn on
  `${seed}:loot:<index>`; a critical success is one size richer. The item goes to the actor, else a free member with
  room, else is sold for half its price. Applied effect `{ kind: 'loot', size, item?, member?, sold?, gold? }`;
  `lootLine` tells it (locale `loot`, gold in words, never digits).
- Every found clue is told in full right after the outcome (`clueLines`, rendering only, every rules version).
- Effect labels lose their final period inside the chronicle's list. The French agreement test covers more verbs
  (revient, repart, sort…) and placeholders; say it otherwise ("revient avec des forces neuves").

## Campaign spec 022, stage 2: conversations (rules 16)

- `PLOT_RULES = 16`; rules-15 arcs are recorded in `src/content/__fixtures__/campaigns-022-rules15.json` and replayed
  exactly. `hasTalk` = rules ≥ 16. Situations are kept by `since` and `until` (`inRules`): a scene with `until: 16` is
  only drawn in older arcs, its conversation (`since: 16`) in newer ones.
- A conversation is a situation with `talk: true`: its start node's talk option becomes an `auto` option leading to
  `open`; exchanges `open`, `guarded`, `tells` are `dialogue` nodes whose options carry a `reply` kind (ask, flatter,
  press, lie, promise, threaten, offer, silent, leave). Only some replies roll (threaten, lie, press, a deeper question);
  every exchange has a `leave`. Replies never carry a failure cost.
- Mood (`src/content/campaignTalk.ts`, `state.situation.mood`, −2..+2, never shown): a side character's attitude, else
  a stranger's humour drawn on `${seed}:mood:${index}` (`tuning.talk.moods`). `{ mood }` effects; `Result.nextBy`
  routes by `moodWord` (hostile, wary, friendly). A side character leaves a conversation warmer or colder by the sign
  of the mood's change (unless the reply moved the attitude itself).
- Texts: `{person}` / `{Person}` (the side character, else the scene's locale `person`; never after à/de/le…), speaker
  `person`; reply labels are quoted spoken lines (scene's own, else `talk.labels`); `talk.replies` per kind and outcome
  as fallbacks; the journal and chronicles tell a reply as `talk.said` ("Name: “…”"); the page shows it as the
  company's bubble in `OutcomeView` (`said`), no seal when no roll. Cards show the reply kind (`campaign.reply.*`).
- Stubs `talkCampaign(id, at, mood)` (state only) and `talkPlayed()` (played, for page tests). Tests in
  `campaign.talk.test.ts`, `Campaign.talk.test.tsx`; data tests allow four replies per exchange and follow `nextBy`.

## Campaign spec 022, stage 3: conversations in town (rules 17)

- `PLOT_RULES = 17`; rules-16 arcs are recorded in `src/content/__fixtures__/campaigns-022-rules16.json` and replayed
  exactly. `hasTownTalk` = rules ≥ 17. Five town conversations (`talk-guild`, `talk-temple`, `talk-house`,
  `talk-audience`, `talk-market`, `since: 17`) replace one-roll town scenes (`until: 17`) in the same building and
  street lists.
- `isTownTalk` (a talk of kind or place `town`); `townTalkRegard`: the scene's faction, else the ruler (`when.ruler`),
  else the townsfolk. A stranger's opening humour leans on that regard (`tuning.talk.lean ** |regard|` on the cold or
  warm weight, never certain); at the end of a town talk without a side character, a mood that moved may move that
  regard the same way (`${seed}:talk:regard:${index}`, `tuning.talk.regardChance`) unless an outcome already did.

## Campaign spec 022, stage 4: harsh defeats and captives (rules 18)

- `PLOT_RULES = 18`; rules-17 arcs are recorded in `src/content/__fixtures__/campaigns-022-rules17.json` and replayed
  exactly. `hasHarshDefeats` = rules ≥ 18.
- `src/content/campaignDefeat.ts`: on a lost confrontation `closeArc` applies `defeatPlan` (per free member on
  `${seed}:defeat:<arc>:<id>`: death with `rising(severityOf)` — death's door, gravely ill, wounds, injuries —, else
  capture, never the last one free, else an injury; the company may lose an item (seizure) or an ally). A healing
  draught still saves; nobody left free → game over. `tuning.defeat`.
- Captives: status `captured`, `captiveSince`; never back at an arc start. Rescue scenes (`when.captive`, personal,
  ×`rescueWeight`) name the longest held as `{other}`; `{ rescue: true }` frees them (`rescued`, maybe an injury).
  Leads `quest.side.rescue`; never rescued → the epilogue's `captured` fates. Tests `campaign.defeat.test.ts`,
  `campaign.defeat.sim.test.ts`; older game-over guards measure their stage on rules 17.

## Campaign spec 022: content pass (rules 19)

- `PLOT_RULES = 19`; rules-18 arcs are recorded in `src/content/__fixtures__/campaigns-022-rules18.json` and replayed
  exactly. Nineteen more conversations (`since: 19`, their one-roll scenes `until: 19`; thirty in all, seven more in
  town) and loot on 27 more options: `option.lootSince` (19) keeps older arcs from finding it.

## Campaign duel grounds and told clues (maintainer feedback, rules 20)

- `PLOT_RULES = 20`; rules-19 arcs are recorded in `src/content/__fixtures__/campaigns-022-rules19.json` and replayed
  exactly. `hasVariedDuel` = rules ≥ 20: once a confrontation reaches the adversary's feet (`Duel.ground`), each next
  exchange is drawn among the climax's nodes (`groundFor`, `${seed}:duel:<arc>:<exchanges>:ground`, never the node
  just fought on, `beaten` aside); outcomes' `next` and `ending` are ignored there and told with `duel.exchange`.
- `talk-rival-sabotage` (`since: 20`) replaces `cast-rival-sabotage`'s confront option (`until: 20`); the old scene now
  says how the company learns who stole (rendering only).
- Rendering only, every rules version: after a roll, a clue that counted is told by its kind (`campaign.knew.<kind>`);
  a duel exchange that wounds several members adds `duel.everyone.<part>`; lieutenant move lines end on the full name
  (its epithet holds a comma). Places may be plural: `{place}` / `{Place}` is never the subject of a verb outside town
  lines (test).

## Campaign clues that make sense (maintainer feedback, rules 21)

- `PLOT_RULES = 21`; rules-20 arcs are recorded in `src/content/__fixtures__/campaigns-022-rules20.json` and replayed
  exactly. `hasSensibleClues` = rules ≥ 21: `clueModifiers` reads an option's `relies` (the clue kinds that match what
  it does: a climb or a sewer on the way in, a blow on the weakness, a parley on the inside ally or the true plan)
  instead of its older slot-based `clues`. Every climax and boss option with `clues` has `relies` (data test), except
  clue openers (`needs.clue`) and `boss-lieutenant`.

## Campaign spec 023, stage 1: personal quests (rules 22)

- Specs in `specs/023-personal-stories-hidden-hand/` (later stages: camp conversations, the hidden mastermind).
- `PLOT_RULES = 22`; rules-21 arcs are recorded in `src/content/__fixtures__/campaigns-022-rules21.json` and replayed
  exactly. `hasThreads` = rules ≥ 22.
- `src/content/campaignThreads.ts`: each member gets a `Thread` at the arc start or on joining (`threadFor`, stream
  `${seed}:thread:${member}`): kind past / weakness / goal from their depth (a revealed secret never), motif from
  `CAMPAIGN.threads.byFragment` (generic motif without depth), figure and title indexes. `state.threads`, replayed,
  never stored. States dormant → open → resolved / betrayed / abandoned; `threadEnd` adds unfinished (member dead or
  gone, campaign over; a captive's waits).
- Scenes `thread-<kind>-<family>` (meet, step ×2, setback, resolve; `when.thread`, `since: 22`, personal) are drawn
  apart: before each ordinary draw, `drawQuest` (`questDrawn`: `happens(${seed}:quest:${arc}:${situations}`, longest
  sleep, `tuning.threads.chance`)) may give the evening to the member whose quest slept longest (scenes they lived
  weigh ×0.3, `Thread.told`). Quest scenes are asides: no `turn`, no pace (`notePace`, `pacedTurn`), no crossroads
  after them; the ordinary pools skip them. `{ thread }` effects: met (progress 1), advanced (+1, +2 on a critical
  success), stalled, setback (−1, clears `due`); after met/advanced a graded draw (`tuning.threads.resolve`) sets
  `due`, which the resolve scene needs. Its options carry `thread`: resolve (rolled), betray, abandon (auto). Seen
  through: the most used skill grows, discontent eases, a weakness eases a carried nightmare or phobia; betrayed:
  discontent, reputation (or a chance of nightmares for a weakness).
- Texts: `{figure}` / `{Figure}`, `{aim}`, `{past}`, `{flaw}` (`questPeople`, `QuestRef` on the situation and entry;
  never after à/de/le… nor de/que/le…, test); locale `threads` (figures, titles, aims, pasts, flaws, generic,
  sentences, notes per change and kind, epilogue per kind and end, honours). `questText` fills `{name}` too.
- Journal: `questOf(...).personal` (`personalQuestsOf`: title, member, kind, sentence without a phrase when the
  character has none, ending, known, dated notebook; open first, ended in Accomplished); `QuestJournal` lists them and
  swaps the right page for `PersonalQuestPage` (back button). `ThreadChip` on `CompanySheet` and `CharacterSheet`;
  chronicles (`personal` section), `SharedArc`, epilogue line (`${seed}:epilogue:thread:${id}`) and title
  `resolved:<kind>`. Progress, `due` and sleep are never rendered.
- Stubs `threadCampaign(family?)`, `personalCampaign()`; `actCampaign` stops on a scene of the act, not a quest's.
  Tests `campaignThreads.test.ts`, simulation `campaign.threads.sim.test.ts` (97% surface, 32% end in four arcs, a
  fifth of scenes, clues unchanged).

## Campaign spec 023, stage 2: camp conversations (rules 23)

- `PLOT_RULES = 23`; rules-22 arcs are recorded in `src/content/__fixtures__/campaigns-023-rules22.json` and replayed
  exactly. `hasCamp` = rules ≥ 23.
- `src/content/campaignCamp.ts` (research R8–R10): at each vigil and each arc start after the first, `campEvents`
  counts what happened between two free members since `state.campAt` (offence, rescue, grief, quarrel, silence;
  weights `tuning.camp.events`); `campPair` takes the pair with most to say (else the least heard and someone drawn);
  `campDrawn` = `happens(${seed}:camp:${arc}:${act | 'arc'}, 1 + weight, tuning.camp.chance)`; `campKind`
  (disagreement, confidence, reconciliation, rivalry) by events, bond, class and alignment. Own streams: an older
  vigil's talk is untouched.
- A talk is a `talk: true` situation with `camp: <kind>` (`camp-<kind>-<name>`, `since: 23`, never drawn: `drawable`
  skips it), started by `startCamp` with the pair as `actor` (the player's voice) and `other` (answers on the left:
  `DialogueLine.side`), mood from their bond. The vigil entry gets `campTalk` (`vigil.fire` lines) instead of the short
  talk. When it ends, `endCampTalk` moves the pair's bond by the mood's change (else the mood, else `closerChance`),
  then the watch (or the arc's first scene). Effects `{ discontent, who }` (hidden), `{ overcome }` (the pair's carried
  affliction), `{ reveal }` (wakes or moves that member's past quest).
- Stubs `campCampaign(kind?)`, `campPlayed()`, `campTalking()`; tests `campaign.camp.test.ts`,
  `campaign.camp.sim.test.ts` (71% after an event, 33% without), `Campaign.camp.test.tsx`.

## Campaign councils and remarks (maintainer feedback, rules 24)

- `PLOT_RULES = 24`; rules-23 arcs are recorded in `src/content/__fixtures__/campaigns-023-rules23.json` and replayed
  exactly. `hasCouncil` = rules ≥ 24.
- Remarks (rendering only, every rules version): in a camp talk's `tells` (a council's `open`), the member spoken to
  adds a line about the arc (`campRemark`, `${seed}:remark:<index>`, sources from the arc's entries before it: last
  move, clue found, weakness or way in missing, lieutenant, adversary; locale `camp.remarks`). `remarkAt` puts it in
  `renderDecision` (a left bubble and "Name: “…”" in the text) and in `renderEntryScene`.
- Council (`camp: 'council'`, appended to `CAMP_KINDS`): at a vigil, `councilWeight(pace.stale, missing)` is its kind
  weight and adds `draw ×` to the talk's chance (0 before rules 24). `{ hint: 'lead' | 'timing' }` effects
  (`giveHint`): a lead on an unknown clue kind (`state.leads`, clue scenes ×`leadWeight`, reset each arc) or an opinion
  (strike, hurry, search); `hintLine` tells it by the member's class flavour (lore, tracks, people; locale
  `camp.hints`). Stub `councilTalking()`; tests `campaign.council.test.ts`, simulation in `campaign.camp.sim.test.ts`.

## Campaign spec 023, stage 3: the hidden hand (rules 25)

- `PLOT_RULES = 25`; rules-24 arcs are recorded in `src/content/__fixtures__/campaigns-023-rules24.json` and replayed
  exactly. `hasHand` = rules ≥ 25.
- `src/content/campaignHand.ts` (research R12): three masterminds (`Villain.hand`, `since: 25`, each with a last goal
  `Goal.hand`), one per campaign (`handOf`, `${seed}:hand`), never drawn by `drawArc`. `state.hand` (hints, named,
  moves) is replayed, never stored. Traces (`hintDrawn`, `${seed}:hand:hint:<index>:<source>`, fading with what is
  known): beaten or spared lieutenants, clues found, warm conversations (not camp talks), arcs won. Each trace may name
  the hand (`${seed}:hand:name:<index>`, `announce-hand-named`).
- Once named, after each adversary move, `handMove` may act (`tuning.hand.move`): buyAlly, turnTown (a known town's
  standing −1), freeFoe (a beaten lieutenant escapes), agent (villain +1); `announce-hand-<move>` (turnTown lines may
  make `{Place}` a subject: always a town). Each next arc may be the last (`finalDrawn`, `${seed}:hand:final:<n>`):
  its villain is the mastermind (`isFinalArc`, nothing new stored), opened by `announce-hand-final`; its arc end offers
  only `end`, which ends the campaign.
- Words only: `handLines` after the outcome, `QuestJournal` section ("Someone behind them", then "The hidden hand:
  name"), `handEpilogue` (fate by `handFateOf`: overthrown, escaped, triumphant, atLarge, unknown) before the member
  epilogues in the Journal and the chronicles. Locale `hand` (`signs`, `hints`, `epilogue`; `{sign}`, `{Sign}`,
  `{hand}`). Stub `handCampaign(named?)` (state only); tests `campaign.hand.test.ts`, `campaign.hand.sim.test.ts`.

## Campaign rumours that lead somewhere (maintainer feedback, rules 26)

- `PLOT_RULES = 26`; rules-25 arcs are recorded in `src/content/__fixtures__/campaigns-023-rules25.json` and replayed
  exactly. `hasLeadingRumours` = rules ≥ 26.
- A rumour heard (service or `{ rumour }` effect) gets a place (`placeRumour`, `state.rumourPlaces`, a known place of the
  scene's kinds or a new one, `${seed}:rumour:place:<rumour>:<index>`); the next crossroads offers that road (tag
  `campaign.card.rumour`, `OptionView.rumour`), and taking it plays the scene (chance `tuning.rumours.follow`, else
  `announce-rumour-cold`, `${seed}:rumour:follow:<index>`). Placed rumours are side leads (`quest.side.rumour`).
- The tavern may instead give a lead on the adversary (`tuning.rumours.adversary`, `${seed}:rumour:adversary:<index>`):
  a council-style `state.leads` entry, told by `towns.adversaryRumours[kind]` (`effect.hint.lead.heard`).
- The name cost in a town moves standing by one (a heavy one also costs reputation); an effect's `until` skips it from
  that rules version (the audience's `serve` failure no longer takes gold twice).
- The hidden hand is named on `tuning.hand.named` over traces plus arcs played (never at the first arc's end on two
  traces). Tests in `campaign.rumours.test.ts`.

## Campaign spec 024, stage 1: rivals that grow out of the story (rules 27)

- Specs in `specs/024-people-and-story/` (later stages: rival endings in rules 28, introduction cards, longer narration).
- `PLOT_RULES = 27`; rules-26 arcs are recorded in `src/content/__fixtures__/campaigns-024-rules26.json` and replayed
  exactly. `hasStoryRivals(state)` = `state.rules` ≥ 27 (`src/content/campaignRivals.ts`).
- Cast: `castFor(..., rules)` draws the same people; for rules ≥ 27 each rival slot is a hidden rival (stored `rival`,
  chance `tuning.rivals.hidden`, `${seed}:cast:${arc}:hidden:${i}`) or a `stranger` (appended to `CAST_ROLES`).
  `roleOf(state, c)` is the role played now (hidden rival → stranger until unmasked, a grudge → rival); `castFit`,
  `CastList`, advice and the adversary's candidates read it. Hidden rivals start neutral (`startAttitudeOf`).
- Grievances (`state.rivals`, replayed, never shown): attitude drops, broken debts to a side character, and
  `{ grievance, why: affront | race | promise }` effects; after each outcome `noteRivals` draws
  `happens(${seed}:rivalry:<index>:<cast>, grievance, tuning.rivals.become)` (allies × `allyFactor`, traitors never),
  then `announce-rivalry`; a rival warmed up may let go (`ease`, `announce-rival-won`). Reveal scenes
  `cast-rival-unmask-*` (`when.hidden`) unmask hidden rivals (`announce-rival-revealed`). Stranger scenes
  `cast-stranger-*` (`when.cast: ['stranger']`) hold the grievance choices.
- Rival company: `RivalFortune` `glimpsed`; entrances `rv-glimpse-*` (`when.rival: 'none'`) come before `rv-meet-27`
  (`when.rival: 'glimpsed'`; `rv-meet` has `until: 27`); competing scenes need one met. `raceRival` moves its lead after
  rolled journey/discovery/investigation scenes (`tuning.rivals.race`, `announce-rival-ahead` / `-behind`).
- Stranger and glimpse scenes carry `aside: true`: they count for the pace, but `notePace(..., aside)` never makes the
  trail colder (`stale`) for them; their good outcomes may find a clue.
- UI: role "Stranger" / "Inconnu", a turned rival's chip says why (`campaign.rivalry.<why>`). Stub `rivalsCampaign()`;
  tests `campaign.rivals.test.ts` (simulation: a rival grows in about half of four-arc campaigns).

## Campaign spec 024, stage 1b: rival endings (rules 28)

- `PLOT_RULES = 28`; rules-27 arcs are recorded in `src/content/__fixtures__/campaigns-024-rules27.json` and replayed
  exactly. `hasRivalEndings(state)` = `state.rules` ≥ 28 (`src/content/campaignRivals.ts`); new scenes carry `since: 28`.
- At the lair (research R9): when the climax is drawn with the rival company `ahead` (never in the hand's final arc),
  `drawLair` (`${seed}:rival:lair:${arc}`, `tuning.rivals.lair`; "too late" weighs more with each "prepare" and villain
  stage, `beaten` more against a boss) sets `state.rivalLair`: `beaten` (fortune `fallen`, out of the race with
  `outOfRace`, maybe a weakness clue), `standoff` (fortune `behind`) — both wear the duel's foe by `wear` —, `won`
  (the climax is `rv-prize`, `rivalFight: true`: no duel, no costs, no villain or clue odds (`facesAdversary`); won →
  `bittersweet`, lost → `forestalled`, fate from the draw: `fallen` or `escaped` (`rival-lair-fled`)) or `late` (no
  confrontation: ending `late`, reputation −1, `fame` +1). Told by `announce-rival-lair-<outcome>`.
- `ArcEnding` gains `late` and `forestalled` (counted with cold trails and defeats in `campaign.endings`);
  `arcEnds[].rivals` marks a fight against the rivals: `end-rivals-<ending>` lines and `arcEnd.title.<ending>.rivals`.
  Famous rivals (`fame`) may be hailed on entering a town of a later arc (`announce-rival-hailed`, once an arc, chance
  `1 − hailed^fame`).
- Showdowns (R10): `cast-rival-showdown-*` (rivals) and `cast-traitor-showdown` (`when.unmasked`); `{ castFate }`
  effects (`settleCast`): `dead` and `gone` leave the story (`castGone`, never drawn again), `spared` stays, `turned`
  (a traitor, chance `turn`, else `gone`) plays an ally (`roleOf`). `state.rivals.fates`, replayed; `CastList` shows
  the fate in words. Stub `rivalLairCampaign(outcome)` (seeded search), `castFatesCampaign()`; tests
  `campaign.rivalEnds.test.ts`.

## Campaign spec 024, stage 2: introduction cards

- Rendering only (no rules bump). `src/content/campaignIntros.ts`: `meetingsOf(campaign, state)` lists first meetings
  from the history (`at` = history index, `history.length` for the scene on the table): the adversary at its first
  arc's start, lieutenants (`entry.lieutenant`), side characters (`entry.cast`), the mastermind only at
  `announce: 'hand-named'` (or its own arc), one per person (`villain:<id>`, `lt:<id>`, `cast:<id>`, `hand`).
  `introOf` gives words only: look (locale `intros.villains`, `intros.faces[lieutenantFace(id)]`, a side character's
  own `look`), manner, known (`intros.known.<kind | role>`), rumoured (seeded `${seed}:intro:<key>:…`, a side
  character's own rumour); `castRoleShown`: a traitor passes for an ally until unmasked, hidden rivals for strangers.
- `IntroCard` (portrait: painted villain or lieutenant, `NpcPortrait`, else an icon; decorative) and `IntroCards`.
  Shown on the page once the tale is told for people not met before the last choice (`newlyMet`), in the Journal
  under the entry that first names them, in the Encounters tab, in `SharedArc` and under each arc of the chronicles
  (`met`). Never put `{name}` after de/que/le… in `intros` (test).

## Campaign spec 024, stage 3: narration beats

- Rendering only (no rules bump, every rules version). `src/content/campaignBeats.ts` (research R8): when a scene opens
  (the previous decision belongs to another scene), `beatsAt(campaign, state, at, locale)` / `pendingBeats` draw on
  `${seed}:beat:<decision index>` a member's reaction (`presentAt`: the company at that history position, from
  `joined`, `away`, `rejoined`, `death`, `captured`, `left`, `betrayed`, `rescued` effects and arc ends; source trait,
  weakness, else class) and a stake by scene kind; at least one of the two. None in climaxes, bosses, errands or camp
  talks; no stake in conversations or towns.
- Locale `beats` (`trait`, `weakness`, `class` with `{name}`, `stakes` per kind). The page joins setting and reaction
  in one paragraph, then the scene, then the stake; the Journal joins all three above the choice; the chronicles (and
  `SharedArc`) put the reaction after the setting and the stake after the scene. English reactions avoid pronouns for
  the member; French ones never agree with `{name}` (the data tests read every string).

## Campaign playtest fixes (maintainer feedback, rules 29)

- `PLOT_RULES = 29`; rules-28 arcs are recorded in `src/content/__fixtures__/campaigns-024-rules28.json` and replayed
  exactly. `hasSpentClues` = rules ≥ 29: a clue's option played once in a scene (a duel's later ground comes back to its
  node) gives its slot back to the ordinary option (`withClueSlots`).
- Rendering only: a duel exchange that wounds one member says where (`duel.wound.<part>`); an adversary who is not
  losing bargains from strength (`duel.bargain.strong`); the hand's traces never repeat a text (`traceTexts`, four
  texts per kind) and its naming line tells how the name came out; the journal names it without its epithet
  ("Behind them: …"); the sworn enemy's hints no longer tell how to end it nor give a number. Side leads, traces and
  shadows have their own bullets (no "?").
- Town: `storiesWaiting(state, campaign)` gives the buildings whose entry starts a scene (the same draw as entering);
  `DecisionPanel` marks them with "!" (`waiting`). The page only rolls the dice for an entry the choice made
  (leaving a shop after a rolled scene does not roll again).
- French texts never keep English words (data test). Settings shows the build date, commit (Vite `define`
  `__APP_BUILD__`, `src/version.ts`) and the campaign rules version.

## Campaign rival follow-ups (maintainer feedback, rules 30)

- `PLOT_RULES = 30`; rules-29 arcs are recorded in `src/content/__fixtures__/campaigns-024-rules29.json` and replayed
  exactly. `hasRivalSequels(state)` = `state.rules` ≥ 30 (`src/content/campaignRivals.ts`, `tuning.rivals.sequel`).
- Captives: a rival company broken at the lair may be held alive (`heldAtLair`, `${seed}:rival:lair:${arc}:held`; mark
  `held`, told by `announce-rival-lair-held`); the arc's end frees them on a victory or bitter victory (`freed`,
  `announce-rival-freed`), else they stay in chains (`lost`, `announce-rival-captives-lost`). From the next arc a freed
  company is grateful (`gratefulRival`, `when.rival: 'grateful'`): aside scenes `rv-grateful-*` (warning, stores,
  ambush) end on `{ rival: 'repaid' }`; the journal shows the debt (`marks.grateful`), `CastList` says "Owe the
  company" / "In chains", the epilogue `freed`, `repaid` or `lost`.
- Fame: each point makes a rival company likelier to pull ahead on the road (`fameRace`) and to win or be gone at the
  lair (`fameLair`); at an arc's start a famous company met or behind may be in front again (`rivalBack`, graded on
  fame, `${seed}:rival:back:${arc}`, `announce-rival-back-ahead`).
- Spared rivals: when a new arc is drawn, a rival spared earlier may join its cast with the same id, grudge and attitude
  (`returningCast`, `${seed}:cast:${arc}:return`, fading with each return); the arc opens on `announce-rival-returns`
  (any cast id not `c<arc>-…`). Stub `rivalLairCampaign('held')`; tests `campaign.rivalSequels.test.ts`.

## Campaign playtest fixes (rules 31)

- `PLOT_RULES = 31`; rules-30 arcs are recorded in `src/content/__fixtures__/campaigns-024-rules30.json` and replayed
  exactly. `hasPlaytestFixes` = rules ≥ 31.
- Personal quests: `state.questAt` (replayed) marks the last quest scene; right after one, another comes only on a draw
  (`${key}:after` < `tuning.threads.afterQuest`), and `spacedChance` replaces `chance` so as many are told; a scene
  someone else lived in this arc weighs ×0.3. Measured over 150 campaigns: chained quests 33% → 10%, same count.
- Failure costs follow the option's approach (`tuning.costs.byApproach`, crossed with `byKind` when they share a kind;
  an option's or scene's own `costs` still win; a side character in the scene adds `ally`): no "left behind in the
  flight" while pushing a cart. A broken item is gone for good (`unrecovered(state, true)`: no recovery scene, no lead),
  and recovery scenes are detours (`aside` for the pace: the trail does not grow colder).
- Rendering only, every rules version: a lost or taken item is never the subject of a verb (`{theItem}`, `{theLost}`
  may be plural; data test), quest figures are `{theFigure}` / `{TheFigure}` once met (`threads.theFigures`), duel
  prompts of one band take turns (`${seed}:duel:prompt:${arc}`), and ally costs never claim a friendship.
- Playtests: `campaign.playtest.test.ts`; the playtest report lives outside the repo.

## Campaign spec 025: varied quests and camp talks (rules 32)

- Specs in `specs/025-varied-quests-camp/`. `PLOT_RULES = 32`; rules-31 arcs are recorded in
  `src/content/__fixtures__/campaigns-025-rules31.json` and replayed exactly. `hasVariety` = rules ≥ 32 (`varietyOn`
  reads `state.rules`). Tuning `tuning.variety`.
- Personal quests: 39 more scenes (`thread-<kind>-<family>-<n>`, `since: 32`), about a third reserved by `when.classes`,
  `alignments`, `trait` or `weakness`; `drawQuest` weighs fitting ones ×`fitWeight` and scenes already lived in the
  campaign ×`livedWeight` (rules ≥ 32 only), worked out member by member (`questScenesFor`, `QUEST_INDEX` by
  `family|kind`).
- Camp talks: 15 more (`since: 32`), some with `Situation.pair` (classes, alignments, bond close/strained, event);
  `pairFits(pair, actor, other, bond, events)` (`campaignCamp.ts`) filters them in `startCamp`, which weighs a fitting
  pair ×`pairWeight` and a talk already held ×`livedWeight`.
- First arc: `firstArcEase(campaign, state)` (`campaignPace.ts`) softens the cold draw of the first arc while the
  company knows little (`firstArc.base + step × knowledge`, at most 1).
- Traitors: `state.acquainted` (per side character, replayed, `acquaint` wherever `lastSeen` is set). Under rules 32 a
  traitor not yet unmasked passes for an ally in every ally scene, seeks the company out (preferred in `findCast`, its
  scenes ×`traitorMeet`), and an unmasking scene (`unmasks`) needs them met, weighing `rising(acquainted, unmask)`.
- Replay speed: draws read `told` once per draw (`toldNow`, `recent` in `weigher`: looking up `state.told` per scene was
  the hottest line), affliction scenes are refused at once while nobody carries one.
- Tests `campaign.variety.test.ts`; simulation `campaign.variety.sim.test.ts` (rules 31 → 32 over 150 campaigns of four
  arcs: shared quest scenes 93% → 11%, repeated talks 50% → 9%, first arcs cold without a clue 14 → 2, traitors
  unmasked unmet 9 of 15 → none).

## Campaign second playtest (rules 33)

- `PLOT_RULES = 33`; rules-32 arcs are recorded in `src/content/__fixtures__/campaigns-025-rules32.json` and replayed
  exactly. `hasSoundScenes` = rules ≥ 33.
- Duels: each climax has two more nodes with `ground: true` (no outcome texts: told with `duel.exchange`); once at the
  adversary's feet, `groundFor` never returns to the climax's `start` and prefers the least fought-on ground; an early
  end of the approach always arrives on the terminal node first. A missed exchange never breaks the adversary nor makes
  a losing one flee, bargain or surrender; the first exchange never ends the fight.
- Sky: `sceneSky` draws one per scene (`${seed}:sky:${arc}:${turn}:${situations}`) within `Situation.sky`
  (`times`, `weathers`: set it when a scene's text states them, test); none for camp talks, and no weight on replies.
- The same quest scene is never told twice in a row.
- Rendering only, every rules version: a ground already told is not told again; a setting is skipped when the sky and
  place have not changed, and the lines of one sky take turns (as do costs and stakes); a quest's, camp talk's or passed
  scene's exit needs no farewell, and an exit shared by many scenes (`isCommonExit`) gives way to the farewell; camp
  talks end on `vigil.closing`; exchanges of words use `duel.exchangeWords`; `skyCounted` only tells what went the way
  of the outcome; fatigue adds up per member; a cost names the item's owner.
- Tests `campaign.playtest2.test.ts`.

## Campaign spec 026, stage 1: the last act and the epilogue (rules 34)

- Specs in `specs/026-campaign-endings-legacy/`.
  `PLOT_RULES = 34`; rules-33 arcs are recorded in `src/content/__fixtures__/campaigns-026-rules33.json` and replayed
  exactly. `hasLastAct` = rules ≥ 34.
- Last act (`src/content/campaignClosing.ts`): `retire` (or the choice at an arc end, or `end` after the hand's arc) opens
  it instead of ending the campaign; mid-arc it records the reserved choice `CLOSE_CHOICE` (99). `state.closing`
  (`step` farewell → holdings → future, replayed) after `evening-*` announcements (`announce-evening-*`, per voice). The
  farewell is a camp talk (`camp: 'farewell'`, never drawn elsewhere, start `open`, maybe `last`) between `farewellPair`;
  `closing` decisions follow (two to four cards, no roll, `OptionView.about`). `campaign.retired` / `ending: 'retired'`
  come only when it is over: tests play it with `retireThrough`. `ArcEnd` asks to confirm; keys never retire.
- Epilogue: `factsOf(campaign, state)` (`src/content/campaignFacts.ts`, no language) gives typed facts with a chapter and
  a weight (`tuning.closing.weights`, `budget`); `epilogueChapters` (`campaignEpilogue.ts`) words them (locale
  `closing.facts`) by chapters: fall (game over, `aftermathOf`), company, adversaries, people, places, members. Rendering
  only, every rules version. A traitor never unmasked is told as the ally they passed for (`cast.doubt`); hidden rivals
  and discontent are never facts. No line is said twice in an epilogue (`fresh`); a bond is told once per pair.
- UI: `EpilogueView` (page, `Journal`, `SharedArc`); chronicles have `lastAct` and `epilogue` chapters. Stubs
  `closingCampaign(step)`, `finishedCampaign()`, `retireThrough`, `markLines`; tests `campaign.closing.test.ts`,
  `campaign.closing.sim.test.ts` (100 campaigns: under one line in ten shared by two epilogues in a row).

## Campaign spec 026, stage 2: the legacy of finished campaigns (rules 35)

- `PLOT_RULES = 35`; rules-34 arcs are recorded in `src/content/__fixtures__/campaigns-026-rules34.json` and replayed
  exactly. `hasLegacy` = rules ≥ 35.
- `src/content/campaignLegacy.ts`: `tracesOf(campaign, state)` gives what a finished campaign leaves (`Trace`: tale,
  veteran, grave, town, foe; `tone` bright or dark; never a mastermind, never a captive). `Arc.legacy` (stored, at most
  `MAX_TRACES`) keeps the few drawn for an arc (`tracesFor`, `${seed}:legacy:<n>`; never someone in the company or among
  the recruits), so a finished campaign may be deleted. `CampaignContext` reads finished campaigns only when an arc is
  drawn (`WeakMap` per campaign).
- Trace scenes (`trace-<kind>-<name>`, `when.trace: { kind, tone }`, `since: 35`) are told apart like personal quests
  (`isApart`: no turn, no pace, no crossroads after, no failure cost): `drawTrace` before an ordinary draw (graded,
  `tuning.legacy.meet`), `townRemembers` on entering a marked town (which `rememberingTown` may put on the roads).
  `state.traces` is replayed. `legacyFoe` makes an adversary at large likelier in `drawArc`; the arc then opens on
  `announce-legacy-foe`.
- Texts: `{veteran}`, `{fallen}`, `{oldVillain}` (like names), `{oldCompany}`, `{oldQuest}`, `{oldPlace}` (never after
  à/de/le…); `{oldCompany}` may be singular or plural: never the subject of a French verb (test). A former member adds a
  line of their own by alignment (`legacy.voices`, `veteranVoice`), speaker `veteran`.
- UI: `TraceChip` (scene header, Journal, intro card) links to the finished campaign while it is kept; `meetingsOf` has
  the kind `veteran` (portrait, race and class, trait). Links carry traces as a 7th arc element, without the finished
  campaign's id. Stub `traceCampaign(kind)`; tests `campaign.legacy.test.ts`, `campaign.legacy.sim.test.ts` (84% of
  three-arc campaigns meet one, 3% of scenes).

## Campaign spec 026, stage 3: the closed book

- Rendering only (no rules bump). `src/content/campaignBook.ts`: `endingWords(campaign, state)` (a message key
  `campaign.book.end.*`, given `{villain}`) says how a finished campaign ended (the mastermind only when faced, the
  company lost, else how the last arc ended); `arcEndingKey` for each arc. Also the chronicle's subtitle.
- `ClosedBook` replaces the play page when a campaign that is over is opened (`choseAt` undefined); when it ends while
  played, the page tells the epilogue first, then "Close the book" shows it. Cover (company, ending, portraits, quests),
  tabs Epilogue (first), Tale (every arc folded, last act, personal quests; `ChronicleLines`, shared with `SharedArc`),
  Map, People, Company; share and export on the cover, at the foot on a phone. `<Play key={id}>`: nothing of one
  campaign's page is kept for another's.
- `CampaignList` has two headed groups (in progress, finished: ending in words, "Open the book"). Tests
  `campaignBook.test.ts`, `ClosedBook.test.tsx`.

## Campaign third playtest (rules 36)

- `PLOT_RULES = 36`; rules-35 arcs are recorded in `src/content/__fixtures__/campaigns-026-rules35.json` and replayed
  exactly. `hasFreshScenes` = rules ≥ 36: an adversary with a lair in town never draws a climax marked `wild` (tower,
  bridge, chase); an ordinary scene told in the last arcs weighs ×`tuning.variety.recentWeight` (0.04, was 0.3; remedies,
  rescues and recoveries keep 0.3).
- Rendering only, every rules version: the dead and the captives get no scar, affliction or "today" title line
  (`epilogues.titleGone`, `threads.epilogue.<kind>.cut`); the last arc's adversary is always in the epilogue
  (`closing.lastFoe`); aftermath `scattered` when some fell and some were taken; `shownEffects` adds up gold, rations and
  reputation of one sign and drops an ailment told twice; `effect.<kind>.one` for one ration or coin; street scenes end on
  `leavings.street`, a door only closes after a building; errands have their own line (`towns.errand`), `towns.leave` is a
  list; an exit equal to its outcome is not told; a refused bargain neither restarts a scene's setting nor its beats.
- Member reactions take turns (`reactionsOf`, read once per history): trait, weakness and class lines in one order per
  member. Lieutenant faces are dealt in turn (`lieutenantFace`): an adversary's two never look alike.
- `{hand}` holds an epithet: put a comma after it unless punctuation follows. Tests `campaign.playtest3.test.ts`.

## Campaign spec 027, stage 1: a confrontation of their own (rules 37)

- Specs in `specs/027-final-confrontations-relics/` (later stages: preparations seen on the spot, storied relics).
  `PLOT_RULES = 37`; rules-36 arcs are recorded in `src/content/__fixtures__/campaigns-027-rules36.json` and replayed
  exactly. `hasOwnConfrontation` = rules ≥ 37.
- Content: `src/data/content/confrontations.json` (`manners`, `situations` with `villain`, ids `own-<villain>`) and
  `src/data/locales/<locale>/confrontations.json` (`situations`, `villains.duel`, `villains.fates`), merged into
  `CAMPAIGN` / `CAMPAIGN_TEXTS` by `src/content/data.ts`. Nodes `start` (two of its options give way to a known way in
  and weakness), `hall`, `g2`–`g4` (`ground`, with outcome texts of their own) and one `chase`. The five villains with
  a boss kept it until rules 38.
- Drawing (`confrontationOf`, `src/content/campaignLair.ts`): the first time, always the adversary's own; an adversary
  already faced (`facedBefore`) is met in a shared climax not told yet, opened by `announce-face-again`. The company
  first goes to the right kind of place (`goToWildLair`, `announce-lair-wild`, counted as a road by `placeAt`).
- Fighting: `Villain.manner` (people, bargain, place, flight, fury, voices) multiplies action weights
  (`tuning.duel.manners`); action `lair` turns the place on the company. A flight goes to the `chase` node: lost, the
  adversary escapes; won, the fight is over.
- Words: an exchange uses its ground's own outcome text once, then `duel.exchange`; the adversary's own press,
  reinforce, lair, bargain and surrender lines (`OWN_ACTS`, `actedBefore`). `fateLine` tells what became of their work
  after the narrator's last word on an arc (page, Journal, chronicles; every rules version, so it never names the place
  of the fight). Tests `campaign.confrontations.test.ts`; measures in the spec's research.

## Campaign spec 027, stage 2: what was prepared is seen there (rules 38)

- `PLOT_RULES = 38`; rules-37 arcs are recorded in `src/content/__fixtures__/campaigns-027-rules37.json` and replayed
  exactly. `hasPrepared` = rules ≥ 38; tuning `tuning.duel.prepared`.
- All 21 adversaries have an own confrontation (the five boss ones `since: 38`; older arcs keep the boss fight), each
  with a node `way`: opened instead of `start` when the way in is known (`openingNode`), never a ground. The odds of
  `wayIn` count only there, those of `insideAlly` stop once the insider was told (`seenOnTheSpot`).
- `src/content/campaignPrepared.ts`: `tellLieutenants` before the fight (beaten, escaped, present; never one not met);
  `stepIn` between two exchanges, instead of the adversary's action (insider, spared lieutenant, favour, friend, lair
  town; debt, grudge, sworn enemy, hostile town), on `${seed}:prepared:<arc>:<exchanges>`: one resolve, never the end of
  the fight, each kind and person once; helpers may be hurt or die. Masked traitors, hidden rivals, hostages and people
  never met never come.
- Told by `announce: 'prepared'` with `Entry.prepared`, rendered by `preparedLine` (variants take turns; it looks the
  entry up in `state.history` by reference). Texts in `confrontations.json`: `prepared` and `villains.<id>.inside`;
  they must fit any place, and name people by `{helper}`, `{npc}`, `{lieutenant}`, `{foe}` (never after de/que/le…).
- Tests `campaign.prepared.test.ts` (over two confrontations in three show something from before; measures in the
  spec's research).

## Campaign spec 027, stage 3: storied relics (rules 39)

- `PLOT_RULES = 39`; rules-38 arcs are recorded in `src/content/__fixtures__/campaigns-027-rules38.json` and replayed
  exactly. `hasRelics` = rules ≥ 39; tuning `tuning.relics`.
- Content: `src/data/content/relics.json` (twelve `relics`: arena item they look like, skill, adversaries who fear or
  want them; append-only) and `src/data/locales/<locale>/relics.json` (names, look, three pieces, ends, unfinished
  ends, loot lines), merged by `src/content/data.ts`. Scenes `relic-*` (`when.relic`: find, step 1–3, choice, after,
  seen) and `trace-relic-*`, all `aside` and `since: 39`, each with a way out that rolls nothing.
- `src/content/campaignRelics.ts`: `drawRelic` before an ordinary draw (after traces, before personal quests, never
  right after another aside); one open story at a time, nothing found while one is open or lost; a scene tells its
  piece whatever the roll. The choice (keep, give back, destroy, pass on) has four cards, no roll. `syncRelics` after
  every step follows the object: heir, lost, gone (broken), waiting with a captive.
- Relics share the evenings with personal quests: `tuning.threads.relicChance` (rules ≥ 39) gives quests their share back.
- Costs: a light one never takes a relic; a fall seldom breaks one (`breaks`). `relicFears` / `relicWants` step into a
  confrontation (`campaignPrepared.ts`) only once a little is known: what a relic means to an adversary is never told
  before. A relic passed on becomes a trace (`kind: 'relic'`, 10th link element) for a later campaign.
- Texts: `{theRelic}`, `{aRelic}`, `{seeker}` (never after à/de/le…, never agreed with: a relic's gender varies);
  names and pieces come from `CAMPAIGN_TEXTS.relics`. `relicsOf` (journal, `SharedArc`, chronicles, closed book) and
  `ItemChip` tell only the pieces already known.
- Rendering only, every rules version: the shared lines of a duel's exchanges take turns within a fight (`turnOf`).
- Stub `relicCampaign(moment)`; tests `campaign.relics.test.ts`, `campaign.relics.sim.test.ts`; measures in the spec's research (70% of three-arc
  campaigns meet one, 6% of scenes).

## Campaign fourth playtest (rules 40)

- `PLOT_RULES = 40`; rules-39 arcs are recorded in `src/content/__fixtures__/campaigns-027-rules39.json` and replayed
  exactly. `hasFittingEnds` = rules ≥ 40; duels read `state.rules`.
- Duels last: a side brought down may hold on a little, and nobody gives up at the first blow, on draws that fade with
  each exchange (`lasts`, `tuning.duel.lasting`: `foe`, `company`, `yield`). Over 400 campaigns: fights of two
  exchanges or fewer 18% → 5%, as many victories. A won chase always ends in a capture (`taken`).
- `announce-swift` never comes after a preparation or a complete scheme. The people of an arc never share a look or a
  first name (`tellApart` in `castFor`).
- Rendering only, every rules version: a hostage is named with their trade, and told freed or lost once the arc is over
  (locale `hostage`, inside `fateLine`); the journal and the chronicles tell what was asked before a toll, a bargain or
  a surrender (`askedLine`); members of one class share out its reactions (`classLines`); gold found adds up with the
  rest; quest notes take turns over the company; two who parted coldly are never told as closest friends. A
  lieutenant's name must be the same in their clue (test).
- Tests `campaign.playtest4.test.ts`.

## Campaign spec 028, stage 1: a story that holds together (rules 41)

- Specs in `specs/028-a-story-that-holds/` (`editorial-charter.md`: how scenes are written; `sorrowmere.md`: the pilot
  story, `winter.md`, `voices.md`, `orchard.md`, `rust.md`, `mask.md`, `moths.md`,
  `tithe.md`, `reel.md`, `hedges.md`, `salt.md`, `map.md`, `hands.md`,
  `statues.md`, `slates.md`, `coat.md`, `lantern.md` and `choir.md`: the next ones, spoilers). The direction: arcs told by scenes written for them, in one shared world that remembers. Never again a
  scene, a clue or a line "that fits any adversary" in a written story. Never tell a story's secrets in chat or commits.
- `PLOT_RULES = 41`; rules-40 arcs are recorded in `src/content/__fixtures__/campaigns-028-rules40.json` and replayed
  exactly. `hasStories` = rules ≥ 41.
- Content: `src/data/content/stories.json` (`world.people`, `world.places` — append-only, `stories`, their `situations`
  with `story: { id, on?, at?, building?, when?, with?, people? }`, the story's goal) and
  `src/data/locales/<locale>/stories.json`, merged by `src/content/data.ts`. A story arc is known by its goal
  (`storyOf`); nothing new is stored in the campaign. Built by a Python builder kept outside the repo.
- Engine (`src/content/campaignStory.ts`): `storyArc` draws one (`storyShare`, `campaignStoryShare.ts`: 0 in tests, see
  `src/setupTests.ts`; stub `storyCampaign(until, seed)`); `storyTurn` replaces the ordinary draws, `openLeads` the
  crossroads (every road has a reason, `OptionView.lead`, told by `leadLine`), `onTheWay` the encounters, `storyEve` the
  eve, `storyRumour` what is said in town. No random clue, council remark, adversary move or generic scene in such an arc;
  the company's own scenes (quests, camp talks, relics, remedies) stay. `tuning.stories.pace` slows the scheme.
- Ordinary arcs are put away for now (maintainer's call, 2026-12-23): `storyShare.ordinary: false` draws written stories
  only, never the last arc against the hidden hand; arcs already begun are told to their end. With no story left
  (`roadGoesOn`), an arc's end only offers to retire, or to wait for the next story (`arcEnd.noStoryLeft`). Setting it to
  `true` brings everything back; tests and Storybook do. Do not delete the ordinary content without asking.
- World: `state.world[flag]` = the step it happened, kept from arc to arc, replayed. Flags are set by `{ story }` effects,
  by clues (`clue:<story>:<kind>`), scenes (`told:<id>`), lieutenants' fates, the end (`over:`, `won:`, `end:`, `fate:<story>…`)
  and deaths (`dead:<person>`, `gone:<person>`; `lost:<person>` reads both). People are side characters `w-<id>`; world
  places have `Place.name >= STORY_PLACE`. In later arcs `roadBack`, `comeBack` and `townStories` lead back to them
  (scenes `on: 'after'`).
- **Someone dead is never required**: a scene that needs someone names them in `with` / `people` and never comes once they
  are lost; every clue can be learned without any one of them (tests).
- Conditions: `a & !b | c` in `when`, in an option's `if`, and inside texts `[[a? yes:: no]]` (`sift`, may be nested; read
  as the world stood at that entry). `textsFor(campaign, arc, locale)` lays a story's own clues, acts, vigil, duel, towns
  and narrator lines over the shared ones; `sources` says who or what taught each clue (`clueSource`: journal,
  chronicles). A node's `again` lines are told when a duel comes back to a ground.
- Several stories (stages 2 to 18): what a story learned is its own: flags `clue:<story>:<kind>` and
  `act:<story>:hunt`, every other flag set by one story only (test); `Story.clues` lists its clues (an adversary's
  `clues` keep the draws of older arcs), `clueArc` (`campaignClues.ts`) finds a clue's arc; `Story.season` holds the
  season still (always read `seasonNow(campaign, state)`, not `seasonOf`); a story may word the answers to a bargain and
  a surrender. `Story.weathers` limits the skies of the company's own scenes in it, worded by its texts' `settings` (the
  winter story words all of its season's), `Story.oath` makes an accepted bargain a vow and nothing else (`Story.burden`: the affliction it names;
  `Story.debt`: its debt, with no vow or curse drawn on top), and
  `Story.without` names those never told in it (a ferry in a drought): a new such scene that speaks of rain, cold or
  rivers must be added there. An option's label may hold conditions (`entryOption` needs the state). A critical failure in a
  climax always ends at death's door: its text must tell of a grave wound. In the middle of a story a road may lead back to an older one's places (`tuning.stories.back`). Stubs
  `storyCampaign(until, seed, story)`, `playArc`.
- Rules 42 (`hasSoundNights`): a sleepless companion is never the one who watches; the rules 41 fixture
  (`campaigns-028-rules41.json`) guards the arcs before it. An `after` scene that greets the company needs a `when` saying
  it was there.
- A hunt scene waiting in one building of a town is hardly ever met: tell it in the street (`at` without `building`).
  Lines of people who step into the fight and endings (`fates`) are sifted too (`[[…]]`).
- Tests `src/data/stories.test.ts` (sources, three ways per clue, leads, flags somebody sets, parity, no digit),
  `campaign.story.test.ts`, `Campaign.story.test.tsx`; measures in the spec's research.

## Campaign spec 029, stage 1: the last road and the first finale (rules 43)

- Specs in `specs/029-grand-finale/` (`finale.md`, `finale-2.md`: the two finales written, spoilers; more are planned). `PLOT_RULES = 43`; rules-42
  arcs are recorded in `src/content/__fixtures__/campaigns-029-rules42.json` and replayed exactly. `hasFinale` = rules ≥ 43.
- A finale is a written story with `finale: true` whose adversary has `hand: true, finale: true`: never drawn as an ordinary
  story (`FINALES`, `finaleAt`, `finaleArc` in `src/content/campaignFinale.ts`), no letter, no `after` scenes, an `epilogue` of its own in its
  texts (by fact kind, `foe.*`). `HANDS` stays the three sign-holders; `{sign}` / `{Sign}` may be used in a finale's scenes.
- Letters (`state.hand.hints`): `letterFound` at a won story's end, else sent on between two arcs (`letter-brought`, the story's `brought`
  text). With two or more, a graded draw gives `hand.understood` (`letters-compared`), then `hand.road`. Never offer the last road to a
  company that does not know there is somebody (maintainer). `isLetterNews` lines come after the arc's last words.
- `arcEnd` option index 2 is `last` (0 next, 1 retire keep their meaning); it asks to confirm, stays once open, and is always there when no
  other story is left. The finale's own end only offers `end`.
- `finaleFlags` at the opening: `trial:<story>` (up to `tuning.stories.finale.trials` stories told, each with one return scene), `sign:<id>`,
  `sign-named`. A finale's `when` may read any story's flags. A bargain that names one vow uses `Story.burden`, never
  `oath` (which gives any vow). In a duel, options of persuasion are told with `duel.exchangeWords`. Stub `finaleCampaign(there, seed, stories, finale)`; tests
  `campaign.finale.test.ts`, `campaign.finale.sim.test.ts`.

## Campaign replay speed

- `sameShape` (`src/content/data.ts`) gives every situation, option, cost, need and outcome the same fields in the same order
  (`undefined` where missing): about 10% faster replays; never test a content field with `in` or `Object.keys`.
- `replay` only works out the view of the option the next stored choice takes (`nextChoice`): code run while a choice is
  applied must never read the other views of a `situation` decision; the decision a replay ends on is always whole.
- `fits` runs only the checks a scene asks for (`CHECKS`, `checksOf`), once per draw for scenes that ask the same
  (`asksOf`): a new condition of `when` needs its key in `WHEN_KEYS` and its check in `CHECKS` (or `MEMBER_KEYS`), and
  a check may read nothing of the scene that `asksOf` leaves out.

## Campaign art (maintainer feedback)

- Painted once with Cloudflare Workers AI (FLUX.2 klein, prompts kept outside the repo), WebP under `public/images/`:
  `items/<item without item->`, `scenes/<place kind>-<n>`, `buildings/<building>`, `seals/<outcome>`,
  `villains/<villain without villain->`, `lieutenants/<face>`, `camp/camp-<n>`. `src/data/content/artFiles.json` lists
  what exists; `src/content/campaignArt.ts` gives paths or undefined (`itemArt`, `sceneArt` drawn per place,
  `campArt`, `buildingArt`, `sealArt` only once all four exist, `villainArt`, `lieutenantArt` one face per id).
- Shown: the scene header's banner (a camp's at night), the building's vignette or the adversary's portrait at the
  confrontation on the right, item pictures in item chips, building vignettes on town rows, the adversary in the
  journal, painted seals on the outcome and under the dice (the word then stands beside it: `data-seal-word`), and
  lieutenant faces in `CastList`. Every picture is decorative (`alt=""`): the words say the same. The mastermind is never painted before
  its own arc. "The hidden hand" is never written in the game: its lines use its sign or its name.

## Share links (spec 007)

- `<app>/share#c1.<data>` (character) or `#p2.<data>` (party with ties, roles and hook; `#p1.` still read); `data` is base64url JSON of a positional array
  (`specs/007-share-link/data-model.md`), decoded and validated by `src/content/share.ts` before display.
- Enum values are shared as indexes: keep the `as const` objects of `src/types/character.ts` append-only.
- Fragment references are shared as short slugs; a slug that no longer exists is replaced by a fragment of the same
  kind. A new link format gets a new version prefix (`c2.`), and old prefixes keep being read.

## Content and languages

- Characters store fragment ids (`content`); `renderCharacter(character, locale)` turns them into text. Written
  text (AI, or legacy characters) is stored with `textLanguage`/`textSource` and overrides fragments.
- Texts use `{firstName}`-style placeholders and `{{masculine|feminine|non-binary}}` selections. Every text exists
  in every locale with the same placeholders; `src/data/content.test.ts` enforces it.
- French: neutral phrasing for non-binary characters (no "iel", no point médian); narrow no-break space (U+202F)
  before `: ; ! ?` and inside « »; never put `{firstName}` after an elidable word (de, que, le…).
- Story content (maintainer feedback): 16 origins per race, 16 trainings per class, 12 turning points per alignment,
  40 goals, 100 epithets, 44–62 names per list; new ids are appended (old short share slugs still resolve to the first
  match). Never use names from existing settings (Tolkien, Warcraft, Forgotten Realms…).
- Personality (spec 017, `specs/017-character-depth/`): `trait`, `weakness`, `secret` fragments (optional
  `alignments`, `classes`; weaknesses may `excludes` traits and name an arena `flaw`), ids in `ContentRefs`
  (`traitId`…, optional in storage); `src/content/depth.ts` (`pickDepth`, `withDepth` seeded by the character so older
  characters always get the same parts, `keepFitting` after alignment/class rerolls, `rerollDepth`);
  `renderCharacter(...).depth` + `secretKey`; `CharacterDepth` shows them once, the secret not rendered until revealed.
  Character links are written `c2.` (nine refs, optional AI `depthText` element) and `c1.` is still read; party and
  arena payloads accept six or nine refs. AI may write `depth` (validated per part). A weakness's `flaw` is the arena
  flaw on entering the roster and in random loadouts (`weaknessFlaw`).
- French campaign texts never make a participle or adjective agree with `{actor}`, `{other}` or `{villain}` ("est
  allé", "n'est pas resté"): say it otherwise or use `{{actor:m|f|n}}` (test in `src/data/campaign.test.ts`). Errands
  are run by one member: their texts, exits and leavings name `{actor}`, not the company.
- Interface strings go through `useT()` with keys from `src/data/locales/en/ui.json`; never hard-code UI text.

## Theme (spec 005)

- Colours only come from the theme (`src/themes/palette.ts`): use `sx` tokens such as `text.secondary`,
  `race.Elf` or `characterClass.Mage`, never hex values or `theme.palette.*` (CSS variables carry the dark mode).
- `src/themes/palette.test.ts` checks WCAG AA contrast for every token and badge in both modes; keep it green.
- Fonts are self-hosted with `@fontsource` (latin subsets, imported in `src/themes/fonts.ts`).
- Colour mode (light / dark / system) is MUI's `useColorScheme`, stored by MUI (`mui-mode`).
- One notification at a time (`AlertManagerContext`); warnings and errors stay until closed or replaced.

## Locks (spec 003)

- `LockProvider` (inside `CharacterProvider`) holds which properties are locked; values are read from the current
  character with `templateOf`. Generation goes through `generateRandomCharacter(template)`; dice through
  `rerollWithApp(character, property, locked)`, which returns the same object when nothing else fits.
- Saved in `localStorage["locks"]` as `{ version: 1, template }`, parsed field by field by `parseStoredLocks`.

## Direction

- Content without AI should keep growing: more fragments, names and epithets, in both languages.
- New features are specified with Spec Kit before implementation (see below).

## Spec-driven development (Spec Kit)

Spec Kit is initialized in `.specify/`, with skills in `.claude/skills/speckit-*`.
Workflow per feature: `/speckit-specify` → `/speckit-clarify` (optional) → `/speckit-plan` →
`/speckit-tasks` → `/speckit-implement`. Project principles live in `.specify/memory/constitution.md`.
Use it for features; small bug fixes and tooling chores don't need a spec.
