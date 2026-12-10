import { Box, Button, Typography } from '@mui/material';
import DialogueView, { type SpokenLine } from '../dialogueView/DialogueView';
import React, { FC, useEffect, useRef, useState } from 'react';
import { reducedMotion, useTypewriter } from '../../../hooks/useTypewriter';
import { useT } from '../../../i18n';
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
}> = ({ line, step, instant, onDone }) => {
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
        ...(line.narrator && {
          fontStyle: 'italic',
          color: 'text.secondary',
          borderLeft: 3,
          borderColor: 'secondary.main',
          pl: 1.5,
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
            width: 1,
            height: 1,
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
