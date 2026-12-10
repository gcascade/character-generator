import { Box, Button, Typography } from '@mui/material';
import DialogueView, { type SpokenLine } from '../dialogueView/DialogueView';
import React, { FC, useEffect, useRef, useState } from 'react';
import { reducedMotion, useTypewriter } from '../../../hooks/useTypewriter';
import { useT } from '../../../i18n';
import { DISPLAY_FONT } from '../../../themes/themes';
import type { Character } from '../../../types/character';
import PortraitStack from '../../arena/portraitStack/PortraitStack';

export type TaleLine = {
  text: string;
  /** A narrator's line, set apart from the scene. */
  narrator?: boolean;
  /** Spec 020 stage 3: the company leaving a scene, set off by a dashed rule. */
  leaving?: boolean;
  /** Spec 020 stage 4: the scene told as speech bubbles; `text` stays for screen readers. */
  dialogue?: SpokenLine[];
};

type TaleViewProps = {
  lines: TaleLine[];
  /** Who the scene is about (portraits beside the text). */
  characters?: Character[];
  /** Characters per tick (playback speed). */
  step?: number;
  /** Everything is told: the decision can be taken. */
  onDone?: VoidFunction;
};

const Line: FC<{
  line: TaleLine;
  step?: number;
  instant: boolean;
  onDone: VoidFunction;
  /** Stage 6: the scene's first paragraph opens on a drop cap. */
  initial?: boolean;
}> = ({ line, step, instant, onDone, initial }) => {
  const length = line.dialogue
    ? line.dialogue.reduce((n, l) => n + l.text.length, 0)
    : line.text.length;
  const { shown, skip } = useTypewriter(length, !instant, onDone, step);
  if (line.dialogue)
    return <DialogueView lines={line.dialogue} shown={shown} onClick={skip} />;
  return (
    <Typography
      variant={line.narrator ? 'body1' : 'story'}
      component="p"
      onClick={skip}
      sx={{
        m: 0,
        // Stage 6: the narrator speaks from a dark bubble.
        ...(line.narrator && {
          fontStyle: 'italic',
          bgcolor: 'campaign.bar',
          color: 'campaign.onBar',
          borderRadius: 2,
          px: 2,
          py: 1,
          boxShadow: 1,
          justifySelf: 'start',
          maxWidth: '52rem',
        }),
        ...(initial && {
          '&::first-letter': {
            float: 'left',
            fontFamily: DISPLAY_FONT,
            fontSize: '3.4em',
            lineHeight: 0.85,
            pr: 1,
            pt: 0.5,
            color: 'primary.main',
          },
        }),
        ...(line.leaving && {
          borderTop: 1,
          borderTopStyle: 'dashed',
          borderColor: 'divider',
          pt: 1.5,
        }),
      }}
    >
      {line.text.slice(0, shown)}
    </Typography>
  );
};

/**
 * The current scene told line by line, as the arena's narrator does
 * (spec 018 US1g). Reduced motion shows it at once.
 */
const TaleView: FC<TaleViewProps> = ({
  lines,
  characters = [],
  step,
  onDone,
}) => {
  const t = useT();
  const [instant, setInstant] = useState(reducedMotion);
  const [told, setTold] = useState(0);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  const finished = instant || told >= lines.length;
  useEffect(() => {
    if (finished) done.current?.();
  }, [finished]);

  const visible = instant ? lines : lines.slice(0, told + 1);
  // The first plain paragraph of a scene (not a narrator's line, a leaving or speech).
  const initial = lines.findIndex(
    (l) => !l.narrator && !l.leaving && !l.dialogue && l.text.length > 80,
  );
  return (
    <Box
      component="section"
      aria-label={t('campaign.tale')}
      sx={{
        display: 'grid',
        gridTemplateColumns: characters.length ? 'auto 1fr' : '1fr',
        gap: 2,
      }}
    >
      {characters.length > 0 && (
        <PortraitStack characters={characters} size={56} />
      )}
      <Box sx={{ display: 'grid', gap: 1.5, minWidth: 0 }}>
        {/* Screen readers get the whole text at once. */}
        <Box
          sx={{
            position: 'absolute',
            width: '1px',
            height: '1px',
            overflow: 'hidden',
            clip: 'rect(0 0 0 0)',
          }}
        >
          {lines.map((line) => line.text).join(' ')}
        </Box>
        <Box aria-hidden sx={{ display: 'grid', gap: 1.5 }}>
          {visible.map((line, i) => (
            <Line
              key={`${i}-${instant}`}
              initial={i === initial}
              line={line}
              step={step}
              instant={instant}
              onDone={() => setTold((n) => Math.max(n, i + 1))}
            />
          ))}
        </Box>
        {!finished && (
          <Button
            size="small"
            onClick={() => setInstant(true)}
            sx={{ justifySelf: 'start' }}
          >
            {t('campaign.showAll')}
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default TaleView;
