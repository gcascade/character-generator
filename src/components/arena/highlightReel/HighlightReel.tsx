import { Replay as ReplayIcon } from '@mui/icons-material';
import { Box, Button } from '@mui/material';
import React, { FC, useEffect, useState } from 'react';
import { useT } from '../../../i18n';
import type { ArenaSetup, EventResult } from '../../../types/arena';
import RoundView from '../roundView/RoundView';

type HighlightReelProps = {
  setup: ArenaSetup;
  moments: EventResult[];
  /** Characters typed per tick, and the pause between moments. */
  typeStep?: number;
  pauseMs?: number;
  /** Inside the summary, under its own heading. */
  embedded?: boolean;
};

/** The best moments of the match, replayed one by one (maintainer feedback). */
const HighlightReel: FC<HighlightReelProps> = ({
  setup,
  moments,
  typeStep,
  pauseMs = 900,
  embedded = false,
}) => {
  const t = useT();
  const [shown, setShown] = useState(1);
  const [typed, setTyped] = useState(0);
  // Each replay remounts the lines, so they type themselves again.
  const [play, setPlay] = useState(0);
  // Once a moment has typed itself, a pause, then the next one.
  useEffect(() => {
    if (typed < shown || shown >= moments.length) return;
    const timer = setTimeout(() => setShown((n) => n + 1), pauseMs);
    return () => clearTimeout(timer);
  }, [typed, shown, moments.length, pauseMs]);
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
      <RoundView
        key={play}
        round={{ number: 0, phase: 'day', events: moments, after: {} }}
        setup={setup}
        title={t('arena.highlights')}
        hideTitle={embedded}
        showRolls={false}
        visible={shown}
        typing
        onTyped={() => setTyped(shown)}
        typeStep={typeStep}
      />
      {shown >= moments.length && typed >= shown && (
        <Box>
          <Button
            startIcon={<ReplayIcon />}
            onClick={() => {
              setTyped(0);
              setShown(1);
              setPlay((n) => n + 1);
            }}
          >
            {t('arena.replayHighlights')}
          </Button>
        </Box>
      )}
    </Box>
  );
};

export default HighlightReel;
