# UI Contract: Campaign Mode

## Routes

- `/campaign`: the list of campaigns (`CampaignList`) and "New campaign".
- `/campaign/new`: `PartyComposer`, then "Start the campaign".
- `/campaign/:id`: the play view.
- `/campaign#g1.<data>`: a shared arc, read-only.
- Navigation: "Campaign" / "Campagne" between Arena and My collection.

## PartyComposer

- Six places. Each holds a saved character (picked from a searchable list of My collection), a drawn one, or nothing.
- "Fill at random" draws the empty places, respecting the alignment rule. "Load a party" fills from a saved party.
  "Save as a party" saves to My collection.
- `PartyBalance` updates live.
- "Start" needs at least one member.

## Play view

- **Header**: the arc's title, villain and goal; the date (day and season). Never a chapter number, an arc length or a
  count of remaining steps.
- **Actions**: export (Markdown, HTML), share the arc, retire the company (with confirmation, then the epilogue).
- **`CompanySheet`** (folded on phones), per member:
  - portrait, status (free, away, captured…), wounds, ailments and dire states (`HintChip`);
  - fatigue and hunger, items with their passives and level, skill progress, and the secret if revealed;
  - for the company: gold, supplies (as days of food) and reputation.
- **`TaleView`**: the current text typed line by line (`useTypewriter`, playback speed and voice as in the arena),
  with the portraits of the actor and the cast involved beside it.
- **`DecisionPanel`**: 2–3 option buttons. Each shows:
  - the approach, the acting member, the skill and the chance of success or better;
  - its cost (gold, days, supplies), and the members it would offend (alignment clash);
  - a `ChanceBreakdown`: base, difficulty, wound, ailment, dire state, fatigue, hunger, weakness, trait, item,
    passive, season;
  - when unavailable, it is disabled and gives its reason.

  Crossroads options show the destination's kind, its travel time and a danger hint. Town options list the buildings
  and "send someone on an errand"; services show their prices.
- **`OutcomeView`**:
  - who acted, the roll, the outcome (critical success, success, failure, critical failure) with its own colour and
    icon;
  - the told outcome, then the consequences as chips (gold, supplies, days, wound, dire state, item, attitude, bond,
    capture, death, progress, rumour);
  - then the next decision of the same situation, or the story moving on. Announced with `aria-live="polite"`.
- **`BossFight`**: a `TaleView` and `DecisionPanel` with the boss's portrait or emblem, and a sentence on how the
  fight is going (never a gauge with numbers).
- **`RecruitOffer`**: the newcomer's card, the reason, and "Welcome" / "Decline".
- **`CastPanel`**: side characters met, with their role and attitude; a generated one can be saved to My collection.
- **`Journal`**: the arc's entries, folded, readable at any time.
- **Arc end**: the ending text, then "Next arc" or "Retire the company".
- **Game over and retirement**: the epilogue, one paragraph per member.
- Keyboard: every action is a button.

## Character pages

- `CampaignRecord` next to `ArenaRecord`: arcs played and won, titles, scars, and a fall.
