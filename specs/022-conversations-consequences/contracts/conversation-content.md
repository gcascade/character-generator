# Contract: conversation content

A conversation situation:

```json
{
  "id": "talk-hermit",
  "kind": "investigation",
  "talk": true,
  "since": 16,
  "when": { "cast": ["informant"] },
  "start": "open",
  "nodes": {
    "open": {
      "dialogue": true,
      "options": [
        {
          "id": "ask",
          "reply": "ask",
          "approach": "talk",
          "difficulty": 0,
          "outcomes": {
            "auto": {
              "effects": [],
              "nextBy": {
                "hostile": "shut",
                "wary": "probe",
                "friendly": "tell"
              }
            }
          }
        },
        {
          "id": "lie",
          "reply": "lie",
          "approach": "trick",
          "skill": "deception",
          "difficulty": -5,
          "outcomes": {
            "success": { "effects": [], "next": "tell" },
            "failure": { "effects": [{ "attitude": -1 }], "next": "shut" },
            "critical-success": { "effects": [{ "clue": "any" }] },
            "critical-failure": { "effects": [{ "attitude": -2 }] }
          }
        },
        {
          "id": "leave",
          "reply": "leave",
          "approach": "talk",
          "difficulty": 0,
          "outcomes": { "auto": { "effects": [] } }
        }
      ]
    }
  }
}
```

Rules checked by `src/data/campaign.test.ts`:

- every node of a `talk` situation offers a `leave` reply (or is an ending node with one reply);
- every path from `start` ends (no cycle without an exit), and every result without `next`/`nextBy` names an end
  (`talk.ends.*`) through its effects;
- each node has a locale `dialogue` whose first line is the other person's; replies have locale `replies` text;
- same placeholders in en and fr; French rules as for other scenes.
