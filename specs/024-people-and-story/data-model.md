# Data model: People and story (stage 1)

All new state is replayed from the campaign's choices, never stored. Only `Arc.cast` (already stored) may now hold the
role `stranger`.

## CastRole (types/campaign.ts)

`'ally' | 'merchant' | 'informant' | 'rival' | 'traitor' | 'stranger'`; `CAST_ROLES` appends `stranger`
(append only: links store the index). Storage and link decoding accept it.

## CampaignState.rivals (new, rules ≥ 27)

```ts
rivals?: {
  grievances: Record<string, number>;          // cast id → hidden grievance (never rendered)
  rivalries: Record<string, Rivalry>;          // cast id → active or ended rivalry
};
type Rivalry = {
  why: 'hostile' | 'debt' | 'affront' | 'race' | 'promise' | 'hidden';
  since: number;                               // entry index
  ended?: number;                              // won back (entry index)
};
```

Validation: grievance ≥ 0; a traitor never has a rivalry; `why: 'hidden'` only for a stored `rival` revealed.

## Effects and conditions

- Effect `{ grievance: number; why: 'affront' | 'race' | 'promise' }` (on the scene's side character).
- Applied effects `{ kind: 'rivalry'; cast; why }`, `{ kind: 'rivalWon'; cast }`, `{ kind: 'rivalRevealed'; cast }`.
- `when.hidden: true` (in `WHEN_KEYS`): the scene's rival must be an unrevealed hidden rival.
- `when.rival: 'glimpsed'`: a rival company glimpsed, not yet met.
- `RivalFortune` adds `'glimpsed'` (before `met`).

## Announcements

`rivalry`, `rival-revealed`, `rival-won`, `rival-ahead`, `rival-behind` (every voice; `{npc}` / `{rival}`).

## Tuning (`tuning.rivals`)

`hidden` (chance a rival slot is a hidden rival), `become` (`Rising`), `allyFactor`, `ease` (`Rising` on friendliness),
`race` (chance per race-relevant scene), source weights per `why`.

## State transitions

Side character: met → (grievance grows) → rival (told) → won back (told) ; hidden rival: stranger → revealed rival.
Rival company: glimpsed → met → ahead / behind → beaten.
