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

# Data model (stage 2)

- `SceneNode.way`: the node a known way in opens on (never drawn as a ground).
- `Announcement` `prepared`, with `Entry.prepared = { id, risk?, grudge? }` (`PreparedId`: beaten, escaped, present, inside, spared, favour, friend, townHelp, debt, grudge, sworn, townHarm) and the entry's `lieutenant`, `cast`, `creditor`, `swornBy` or `place`.
- `Duel.prepared` (kinds told in this fight), `Duel.involved` (people already part of it), `situation.arrived` (the way in was used).
- Texts: `villains.<id>.inside`, `prepared.<id>`, `prepared.grudge.<why>`, `prepared.trades.<occupation>`, `prepared.risk.<hurt | dead>`.
- Nothing new is stored: all of it is replayed. A friend may die (`castFate: dead`).
