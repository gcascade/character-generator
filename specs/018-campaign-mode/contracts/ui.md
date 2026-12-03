# UI Contract: Campaign Mode

## Routes

- `/campaign`: the list of campaigns (`CampaignList`) and "New campaign".
- `/campaign/new`: `PartyComposer`, then "Start the campaign".
- `/campaign/:id`: the play view.
- `/campaign#g1.<data>`: a shared arc, read-only.
- Navigation: "Campaign" / "Campagne" between Arena and My collection.

## PartyComposer

- Six places. Each holds a saved character (picked from a searchable list of My collection) or a drawn one, or is empty.
- "Fill at random" draws the empty places, respecting the alignment rule. "Load a party" fills from a saved party.
  "Save as a party" saves to My collection.
- `PartyBalance` updates live.
- "Start" is disabled with fewer than one member.

## Play view

- Header: the arc's title, villain and goal (no chapter number, no length, FR-006e). Actions: export (Markdown, HTML), share the arc,
  retire the company.
- `CompanySheet` (folded on phones): each member's portrait, status, wounds, ailments (`HintChip`), items with their
  passives, skill progress, and revealed secret.
- `ChapterView`: the scene text, then 2–3 option buttons. Each button shows the approach, the acting member, the skill
  and its chance, and opens a `ChanceBreakdown` (base, difficulty, wound, ailment, weakness, trait, item, passive).
  An unavailable option is disabled and gives its reason.
- `BossFight`: the boss intro, a description of how the fight is going (no step counter), then the enemy move and its answers (same buttons
  as `ChapterView`).
- `OutcomeView`: who acted, the roll against the chance, and the band. Then the told outcome and the consequences as
  chips (gold, reputation, wound, item, attitude, capture, death, progress), followed by "Next chapter".
- `RecruitOffer`: the newcomer's card, the reason, and "Welcome" / "Decline".
- `CastPanel`: side characters met so far, with their role and attitude. A generated one has "Save to My collection".
- Ending: the arc's ending text. Then "Next arc" (after a victory or bittersweet ending), or the game-over screen with
  the company's fate.
- Reduced motion and keyboard: every action is a button. The outcome is announced (`aria-live="polite"`).

## Character pages

- `CampaignRecord` next to `ArenaRecord`: arcs played and won, titles, scars, and a fall.
