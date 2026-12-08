import { Box, Button, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import React, { FC, useEffect, useRef, useState } from 'react';
import { percentileDice, tensFace } from '../../../content/dice';
import { useT } from '../../../i18n';
import { outcomeToken } from '../../../themes/palette';
import { DISPLAY_FONT } from '../../../themes/themes';
import type { Outcome } from '../../../types/campaign';

/** Milliseconds at normal pace: the tens die stops, then the units die, then the result holds a moment. */
export const DICE_TIMING = {
  tens: 1100,
  units: 2000,
  hold: 900,
  criticalHold: 1300,
};

type DiceRollProps = {
  name: string;
  /** The roll kept (1–100). */
  roll: number;
  /** A cursed member's two rolls: the worse one is kept. */
  rolls?: number[];
  chance: number;
  outcome: Outcome;
  /** Duration factor: 1 at normal speed, more when slow, less when fast. */
  pace?: number;
  onDone: VoidFunction;
};

const shake = keyframes`
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px) rotate(-2deg); }
  40% { transform: translateX(6px) rotate(2deg); }
  60% { transform: translateX(-4px) rotate(-1deg); }
  80% { transform: translateX(4px) rotate(1deg); }
`;

const critical = (outcome: Outcome) =>
  outcome === 'critical-success' || outcome === 'critical-failure';

/** A die face while rolling: a different digit every few frames. */
const tumbling = (elapsed: number, salt: number) =>
  Math.floor(
    Math.abs(Math.sin(Math.floor(elapsed / 70) * 12.9898 + salt)) * 10,
  ) % 10;

type DieProps = {
  face: string;
  label: string;
  rolling: boolean;
  elapsed: number;
  salt: number;
  tens?: boolean;
};

const Die: FC<DieProps> = ({ face, label, rolling, elapsed, salt, tens }) => (
  <Box
    role="img"
    aria-label={rolling ? label : `${label}: ${face}`}
    sx={{
      position: 'relative',
      width: { xs: 64, sm: 76 },
      height: { xs: 64, sm: 76 },
      transform: rolling
        ? `rotate(${(elapsed * 0.9 + salt * 90) % 360}deg) translateY(${-Math.abs(Math.sin(elapsed / 180 + salt)) * 14}px)`
        : 'none',
      transition: rolling ? 'none' : 'transform 120ms ease-out',
    }}
  >
    <Box
      sx={{
        position: 'absolute',
        inset: 0,
        clipPath: 'polygon(50% 0, 100% 38%, 82% 100%, 18% 100%, 0 38%)',
        bgcolor: tens ? 'primary.main' : 'text.primary',
      }}
    />
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        pt: 1.5,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: DISPLAY_FONT,
        fontWeight: 700,
        fontSize: { xs: 22, sm: 26 },
        color: tens ? 'primary.contrastText' : 'background.paper',
      }}
    >
      {face}
    </Box>
  </Box>
);

/** One pair of percentile dice for a roll. */
const Pair: FC<{
  roll: number;
  elapsed: number;
  stops: { tens: number; units: number };
  salt: number;
  struck?: boolean;
}> = ({ roll, elapsed, stops, salt, struck }) => {
  const t = useT();
  const { tens, units } = percentileDice(roll);
  const tensRolling = elapsed < stops.tens;
  const unitsRolling = elapsed < stops.units;
  return (
    <Box
      sx={{
        display: 'flex',
        gap: { xs: 2, sm: 3 },
        opacity: struck && !unitsRolling ? 0.45 : 1,
        transition: 'opacity 300ms',
      }}
    >
      <Die
        tens
        label={t('campaign.dice.tensDie')}
        face={tensFace(tensRolling ? tumbling(elapsed, salt) * 10 : tens)}
        rolling={tensRolling}
        elapsed={elapsed}
        salt={salt}
      />
      <Die
        label={t('campaign.dice.unitsDie')}
        face={String(unitsRolling ? tumbling(elapsed, salt + 7) : units)}
        rolling={unitsRolling}
        elapsed={elapsed}
        salt={salt + 1}
      />
    </Box>
  );
};

/**
 * The roll told with suspense (maintainer feedback): two percentile dice tumble, the tens die stops first, then the
 * units die; criticals shake and glow. A click, a key or "Skip" ends it at once.
 */
const DiceRoll: FC<DiceRollProps> = ({
  name,
  roll,
  rolls,
  chance,
  outcome,
  pace = 1,
  onDone,
}) => {
  const t = useT();
  const stops = {
    tens: DICE_TIMING.tens * pace,
    units: DICE_TIMING.units * pace,
  };
  const end =
    stops.units +
    (critical(outcome) ? DICE_TIMING.criticalHold : DICE_TIMING.hold) * pace;
  const [elapsed, setElapsed] = useState(0);
  const done = useRef(onDone);
  const finished = useRef(false);
  useEffect(() => {
    done.current = onDone;
  });

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    done.current();
  };

  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const passed = now - start;
      setElapsed(passed);
      if (passed >= end) finish();
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [end]);

  const settled = elapsed >= stops.units;
  const { tens } = percentileDice(roll);
  const kept = rolls && (rolls[0] === roll ? 0 : 1);
  const skip = () => {
    setElapsed(end);
    finish();
  };

  return (
    <Box
      role="status"
      aria-busy={!settled}
      onClick={skip}
      onKeyDown={(event) => {
        if (['Enter', ' ', 'Escape'].includes(event.key)) {
          event.preventDefault();
          skip();
        }
      }}
      sx={{ display: 'grid', justifyItems: 'center', gap: 1.5, py: 1 }}
    >
      <Typography
        variant="body2"
        sx={{ fontStyle: 'italic', color: 'text.secondary' }}
      >
        {t('campaign.dice.rolling', { name })}
      </Typography>
      {rolls && (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {t('campaign.dice.cursed')}
        </Typography>
      )}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: { xs: 3, sm: 5 },
          minHeight: 96,
          alignItems: 'center',
        }}
      >
        {(rolls ?? [roll]).map((value, i) => (
          <Pair
            key={i}
            roll={value}
            elapsed={elapsed}
            stops={stops}
            salt={i * 3 + 1}
            struck={rolls && i !== kept}
          />
        ))}
      </Box>
      <Box
        sx={{
          minHeight: 64,
          display: 'grid',
          justifyItems: 'center',
          gap: 0.75,
        }}
      >
        {!settled && (
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {elapsed >= stops.tens && !rolls
              ? `${t('campaign.dice.tens', { tens: tensFace(tens) })} ${t('campaign.dice.needs', { chance })}`
              : t('campaign.dice.needs', { chance })}
          </Typography>
        )}
        {settled && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              color: outcomeToken(outcome),
              ...(critical(outcome) && {
                animation: `${shake} 500ms ease-in-out`,
                filter: 'drop-shadow(0 0 10px currentColor)',
              }),
            }}
          >
            <Typography
              component="span"
              aria-label={t('campaign.dice.result', {
                name,
                roll,
                outcome: t(`campaign.outcome.${outcome}`),
              })}
              sx={{
                fontFamily: DISPLAY_FONT,
                fontWeight: 700,
                fontSize: 40,
                lineHeight: 1,
              }}
            >
              {roll}
            </Typography>
            <Box
              component="span"
              aria-hidden
              sx={{
                px: 1,
                py: 0.25,
                borderRadius: 1,
                bgcolor: outcomeToken(outcome),
                color: 'badgeText.main',
                fontWeight: 700,
              }}
            >
              {t(`campaign.outcome.${outcome}`)}
            </Box>
          </Box>
        )}
      </Box>
      <Button
        size="small"
        onClick={(event) => {
          event.stopPropagation();
          skip();
        }}
      >
        {t('campaign.dice.skip')}
      </Button>
    </Box>
  );
};

export default DiceRoll;
