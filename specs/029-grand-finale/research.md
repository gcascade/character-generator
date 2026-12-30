# Research: the grand finale, stage 1

## R1. A finale is a written story

- **Decision**: `Story.finale: true`; its villain has `hand: true, finale: true` (so everything that already leaves a mastermind out of
  ordinary draws, traces and legacies leaves this one out too), and `HANDS` (the three signs) keeps the old three only.
- **Rationale**: the campaign's sign (`handOf`) is drawn from the seed and already shown on letters; it must not change. A finale fits any
  of the three signs: its texts read `sign:<id>`.
- **Alternatives**: the old last arc told by generic scenes (put away in spec 028: "0 coherence"); a separate engine (duplicates pace, roads,
  duel).

## R2. Letters

- **Decision** (rules ≥ 43): a story's end leaves its letter with `tuning.finale.found`, without fading, only when the company stood in the
  adversary's place at the end (won, bitter); otherwise somebody of that story sends it on, between two later arcs (`letter-brought`, a
  graded draw on how many are missing). Letters of arcs told under older rules may be brought too.
- **Rationale**: a simulation of 48 long campaigns under rules 42 left many with one letter or none after several arcs.

## R3. Knowing that there is somebody

- **Decision**: `understood` is drawn at an arc's end over the letters beyond the first (`rising`), never with fewer than two; told by
  an announcement which lays the letters side by side, kept in the journal. The older naming (`hand-named`) is not drawn any more.
- **Rationale**: maintainer: "to decide to go to the finale there must be enough clues to know that there is a problem".

## R4. The last road

- **Decision**: a third option of `arcEnd`, `last`, index 2 (0 and 1 keep their meaning in stored campaigns), drawn from the understanding on,
  likelier with letters and time; once offered it stays. It asks to confirm, like retiring. When no other story is left it is always there,
  even in campaigns waiting at their end under older rules; whatever is missing (letters, understanding) is then told as the finale opens.

## R5. Which finale

- **Decision**: `finaleOf` draws among the written ones on `${seed}:finale:<n>`, weighing down those the player's finished campaigns already
  told (`toldBefore`). With one written, it is that one.

## R6. Pace and end

- **Decision**: `tuning.finale.pace` multiplies the scheme's clock and ceiling; `paceStep` never returns `cold` there; its end leads to the
  last evening like the old last arc.

## R7. Places and people of the campaign's stories

- **Decision**: at the opening, a few of the stories told (`tuning.finale.returns`, drawn) are remembered as `trial:<story>`; each has one scene
  in the finale at one of its places, with somebody who cannot have died, told differently whether that story was won.
- **Rationale**: every told story at once would drown the finale in long campaigns.

## R8. Measures

- Over 100 seeded campaigns of six stories each (random player): the last road is offered to 69 of the 95 that survive (two before the third
  story, most from the fourth to the sixth), never with fewer than two letters. `campaign.finale.sim.test.ts` keeps thirty of them.
- Over 60 campaigns of four stories followed by the finale: 58 reach it; 36 end well or at a price, 18 in a defeat, two in an escape, two lose
  the whole company. Between nine and thirty-three of its own scenes are told in one play; all eighteen returns are met.
- One scene is only seen in campaigns begun under older rules (the hand's name was already known then).

## R9. The second finale: measures and findings

- Content only: no rules bump. An arc against a mastermind is known by its goal, and no finished or running campaign can already hold the new
  one. Which of the two finales comes stays drawn by R5; nothing tells the player beforehand.
- Over 200 campaigns of three stories followed by it: all reach it; 126 end well or at a price (63%), 61 in a defeat, nine in an escape, four
  lose the whole company. About fifteen of its scenes are told in one play, two or three clues of five are found, and two plays share about
  half of their scenes (SC-007 asks for a third of difference). All eighteen returns are met.
- One opening is only seen once the sign's name is known, like in the first finale: rare after three stories.
- The first finale's bargain words a vow of truth, while `Story.oath` gives any vow: it now names it with `burden`. An accepted bargain in a
  finale already played may show another vow; nothing comes after it.
- Rendering only, every rules version: in a duel, an option of persuasion is told with the exchanges of words, whatever its approach (a question
  used to be answered by a torn page).
