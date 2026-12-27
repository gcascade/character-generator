# Data model: the grand finale, stage 1

| Entity                 | Field                      | Meaning                                                              |
| ---------------------- | -------------------------- | -------------------------------------------------------------------- |
| `Villain`              | `finale?: true`            | faced only in a finale; with `hand`, never drawn for an ordinary arc |
| `Story`                | `finale?: true`            | never told as an ordinary arc                                        |
| `CampaignState.hand`   | `hints[].arc`              | the arc whose letter it is (unchanged)                               |
|                        | `understood?: number`      | step at which the letters were compared                              |
|                        | `road?: number`            | step from which the last road is offered                             |
| `Entry` (announcement) | `letter-brought` + `story` | a letter sent on by somebody of an earlier story                     |
|                        | `letters-compared`         | the understanding                                                    |
| `StoryTexts`           | `brought`                  | who sends that story's letter on                                     |
| world flags            | `trial:<story>`            | this story is visited again in the finale                            |
|                        | `sign:<hand>`              | the campaign's sign, set as a finale opens                           |

Nothing new is stored: all of it is replayed. A finale's arc is `{ villainId, goalId, rules }` like any other.
