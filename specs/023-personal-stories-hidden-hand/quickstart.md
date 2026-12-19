# Quickstart: validate stage 1 (personal quests)

## Prerequisites

```bash
npm ci
```

## Automated checks

```bash
npm run test:run
```

- `src/content/campaignThreads.test.ts`:
  - same threads for the same seed;
  - every member gets a thread, recruits on joining;
  - progress and the resolution draw are graded (never certain);
  - ends apply their gift or mark;
  - death, capture and leaving end a thread as unfinished.
- `src/content/campaign.threads.sim.test.ts` measures SC-001 over seeded campaigns of four arcs or more: ≥ 80% of
  members see their thread surface, ≥ 30% of threads end before the campaign does.
- `src/data/campaign.test.ts` checks the content contract ([contracts/thread-content.md](./contracts/thread-content.md)):
  every fragment mapped, families present for every kind, resolve scenes' three choices, en/fr parity, French rules,
  no digits.
- `src/content/campaign.compat.test.ts` replays rules-21 arcs exactly (`campaigns-022-rules21.json`).
- Page tests:
  - the journal shows a met thread as a personal quest; selecting it opens its page with sentence, known facts and
    notebook; an ended one moves to the accomplished quests with its ending;
  - the sheet shows a `ThreadChip` after an end;
  - no rendered page contains a thread's progress (renders compared with progress changed).

```bash
npm run typecheck
```

```bash
npm run lint
```

## Manual check

```bash
npm start
```

1. Start a campaign with three members or more. Play until a scene names one member with someone or something from
   their past, weakness or goal.
2. Open the journal: the thread is a personal quest under the quest in progress. Select it: its page shows the
   sentence, what is known and a notebook of its scenes, with no step or count.
3. Keep playing across arcs until a resolution scene offers to see it through, betray it or let it go. Choose one and
   check the line after the outcome and the chip on the member's sheet.
4. Retire the campaign: the epilogue tells every member's thread end, including threads never met (unfinished).
5. Repeat on a phone-sized window and in dark mode.
