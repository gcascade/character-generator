import { Box, Button, Typography } from '@mui/material';
import { keyframes } from '@mui/material/styles';
import React, { FC, useEffect, useRef, useState } from 'react';
import { sealArt } from '../../../content/campaignArt';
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

/** A d10 seen face on: a kite with its facets; the number sits on the front face. */
const KITE = '50,3 97,41 50,97 3,41';
const FACETS =
  'M50 3 L28 56 L50 72 L72 56 Z M3 41 L28 56 M97 41 L72 56 M50 72 L50 97';

const Die: FC<DieProps> = ({ face, label, rolling, elapsed, salt, tens }) => {
  // While rolling, the die tumbles in from the side of the tray and bounces.
  const travel = rolling ? Math.max(0, 1 - elapsed / 900) : 0;
  const bounce = rolling ? Math.abs(Math.sin(elapsed / 150 + salt)) * 12 : 0;
  const spin = rolling ? (elapsed * 0.8 + salt * 70) % 360 : 0;
  return (
    <Box
      role="img"
      aria-label={rolling ? label : `${label}: ${face}`}
      sx={{
        position: 'relative',
        width: { xs: 66, sm: 80 },
        height: { xs: 66, sm: 80 },
        color: tens ? 'primary.main' : 'campaign.onBar',
        transform: rolling
          ? `translate(${-travel * 120}px, ${-bounce}px) rotate(${spin}deg)`
          : 'none',
        transition: rolling ? 'none' : 'transform 160ms ease-out',
        filter:
          'drop-shadow(0 4px 3px color-mix(in srgb, black 45%, transparent))',
      }}
    >
      <Box
        component="svg"
        viewBox="0 0 100 100"
        aria-hidden
        sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      >
        <polygon points={KITE} fill="currentColor" />
        <path
          d={FACETS}
          fill="none"
          stroke="color-mix(in srgb, black 30%, transparent)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <polygon
          points={KITE}
          fill="none"
          stroke="color-mix(in srgb, white 35%, transparent)"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </Box>
      <Box
        aria-hidden
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: '34%',
          textAlign: 'center',
          fontFamily: DISPLAY_FONT,
          fontWeight: 700,
          fontSize: { xs: 18, sm: 22 },
          lineHeight: 1,
          color: tens ? 'primary.contrastText' : 'campaign.bar',
        }}
      >
        {face}
      </Box>
    </Box>
  );
};

/**
 * The scale under the dice: 1 to 100, the span that succeeds, the critical ends; once the dice have stopped, a mark
 * where the roll fell. Drawn only, the words above say the same.
 */
const Scale: FC<{ chance: number; roll?: number; outcome: Outcome }> = ({
  chance,
  roll,
  outcome,
}) => (
  <Box
    aria-hidden
    sx={{
      position: 'relative',
      width: '100%',
      maxWidth: 360,
      height: 10,
      borderRadius: 5,
      bgcolor: 'color-mix(in srgb, currentColor 18%, transparent)',
    }}
  >
    <Box
      sx={{
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: `${chance}%`,
        borderRadius: 5,
        bgcolor: outcomeToken('success'),
        opacity: 0.85,
      }}
    />
    <Box
      sx={{
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: '10%',
        borderRadius: '5px 0 0 5px',
        bgcolor: outcomeToken('critical-success'),
      }}
    />
    <Box
      sx={{
        position: 'absolute',
        right: 0,
        top: 0,
        bottom: 0,
        width: '10%',
        borderRadius: '0 5px 5px 0',
        bgcolor: outcomeToken('critical-failure'),
      }}
    />
    {roll !== undefined && (
      <Box
        sx={{
          position: 'absolute',
          left: `${roll}%`,
          top: -6,
          width: 4,
          height: 22,
          ml: '-2px',
          borderRadius: 2,
          bgcolor: 'currentColor',
          boxShadow: '0 0 0 2px var(--mui-palette-campaign-bar)',
          ...(critical(outcome) && {
            animation: `${shake} 500ms ease-in-out`,
          }),
        }}
      />
    )}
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
  const painted = sealArt(outcome);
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
      sx={{ display: 'grid', gap: 1.5, cursor: 'pointer' }}
    >
      {/* The tray: dark leather, a rim of light, the dice and the scale. */}
      <Box
        sx={{
          display: 'grid',
          justifyItems: 'center',
          gap: 1.5,
          px: { xs: 2, sm: 3 },
          py: 2,
          borderRadius: 2,
          bgcolor: 'campaign.bar',
          color: 'campaign.onBar',
          boxShadow:
            'inset 0 2px 10px color-mix(in srgb, black 55%, transparent), inset 0 0 0 1px color-mix(in srgb, var(--mui-palette-campaign-onBar) 18%, transparent)',
          overflow: 'hidden',
        }}
      >
        <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
          {t('campaign.dice.rolling', { name })}
        </Typography>
        {rolls && (
          <Typography variant="caption">{t('campaign.dice.cursed')}</Typography>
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
        <Scale
          chance={chance}
          roll={settled ? roll : undefined}
          outcome={outcome}
        />
        <Typography variant="body2" sx={{ minHeight: '1.5em' }}>
          {elapsed >= stops.tens && !settled && !rolls
            ? `${t('campaign.dice.tens', { tens: tensFace(tens) })} ${t('campaign.dice.needs', { chance })}`
            : t('campaign.dice.needs', { chance })}
        </Typography>
      </Box>
      <Box
        sx={{
          minHeight: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
        }}
      >
        {settled && (
          <>
            {/* A Box: the theme's responsive Typography sizes would shrink the number. */}
            <Box
              component="span"
              aria-label={t('campaign.dice.result', {
                name,
                roll,
                outcome: t(`campaign.outcome.${outcome}`),
              })}
              sx={{
                fontFamily: DISPLAY_FONT,
                fontWeight: 700,
                fontSize: 44,
                lineHeight: 1,
                color: outcomeToken(outcome),
              }}
            >
              {roll}
            </Box>
            {/* The same wax seal as the outcome that follows. */}
            <Box
              component="span"
              aria-hidden
              sx={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                textAlign: 'center',
                p: 0.5,
                bgcolor: outcomeToken(outcome),
                color: 'badgeText.main',
                fontFamily: DISPLAY_FONT,
                fontWeight: 700,
                fontSize: '0.55rem',
                lineHeight: 1.05,
                textTransform: 'uppercase',
                transform: 'rotate(-8deg)',
                boxShadow:
                  'inset 0 -4px 8px color-mix(in srgb, currentColor 25%, transparent), 0 2px 4px color-mix(in srgb, var(--mui-palette-text-primary) 35%, transparent)',
                ...(critical(outcome) && {
                  animation: `${shake} 500ms ease-in-out`,
                  filter: 'drop-shadow(0 0 10px currentColor)',
                }),
                // Painted seals, once all four exist: the word moves beside the seal.
                ...(painted && {
                  backgroundImage: `url(${painted})`,
                  backgroundSize: '125%',
                  backgroundPosition: 'center',
                  color: 'transparent',
                }),
              }}
            >
              {t(`campaign.outcome.${outcome}`)}
            </Box>
            {painted && (
              <Box
                component="span"
                aria-hidden
                data-seal-word
                sx={{
                  fontFamily: DISPLAY_FONT,
                  fontWeight: 700,
                  color: outcomeToken(outcome),
                }}
              >
                {t(`campaign.outcome.${outcome}`)}
              </Box>
            )}
          </>
        )}
      </Box>
      <Button
        size="small"
        sx={{ justifySelf: 'center' }}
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
