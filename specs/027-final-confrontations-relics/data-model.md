# Data model (stage 1)

- `Situation.villain?: string` — the only adversary this confrontation belongs to (`kind: 'climax'`, `since: 37`,
  `places: [kind]` = where the lair stands).
- `Situation.nodes[n].chase?: true` — the node played when the adversary flees (also `ground`).
- `Villain.manner?: 'people' | 'bargain' | 'place' | 'flight' | 'fury' | 'voices'`.
- `tuning.duel.manners: Record<manner, Partial<Record<DuelAction, number>>>` — multipliers; `actionWeights` gain `lair`.
- `DuelAction` gains `lair`.
- `Announcement` gains `duel-lair`, `lair-wild`, `face-again`.
- Texts: `villains.<id>.duel` = `{ press[], reinforce[], lair[], bargain, surrender }`, `villains.<id>.fates` =
  `Partial<Record<VillainFate, string>>`.
- Nothing is added to stored campaigns or links: everything is replayed.
