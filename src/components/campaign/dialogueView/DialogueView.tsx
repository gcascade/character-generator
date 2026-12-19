import { Avatar, Box, Typography } from '@mui/material';
import React, { FC } from 'react';
import type { DialogueLine } from '../../../content/campaignText';
import type { Character } from '../../../types/character';
import type { Npc } from '../../../types/npc';
import PortraitStack from '../../arena/portraitStack/PortraitStack';
import RaceEmblem from '../../character/raceEmblem/RaceEmblem';

/** A dialogue line with who speaks it: a member's character, or a side character met. */
export type SpokenLine = DialogueLine & { character?: Character; npc?: Npc };

type DialogueViewProps = {
  lines: SpokenLine[];
  /** How many characters are typed so far (the whole dialogue when left out). */
  shown?: number;
  onClick?: VoidFunction;
};

const SIZE = 44;

/** The speaker's face: a portrait, the side character's emblem, or an initial. */
const Face: FC<{ line: SpokenLine }> = ({ line }) => {
  if (line.character)
    return <PortraitStack characters={[line.character]} size={SIZE} />;
  if (line.npc)
    return (
      <RaceEmblem
        race={line.npc.race}
        occupation={line.npc.occupation}
        gender={line.npc.gender}
        height={SIZE}
        width={SIZE}
      />
    );
  return (
    <Avatar
      sx={{
        width: SIZE,
        height: SIZE,
        bgcolor: 'secondary.main',
        color: 'secondary.contrastText',
      }}
    >
      {line.name.charAt(0)}
    </Avatar>
  );
};

/**
 * A scene told as speech (spec 020 stage 4): bubbles on alternating sides, the people met on the left and the company
 * on the right, each with a face and a name. The plain scene text stays for screen readers (the tale gives it).
 */
const DialogueView: FC<DialogueViewProps> = ({ lines, shown, onClick }) => {
  const limit = shown ?? Infinity;
  // Where each line starts in the typed text.
  const starts = lines.map((_, i) =>
    lines.slice(0, i).reduce((n, l) => n + l.text.length, 0),
  );
  return (
    <Box
      component="ol"
      onClick={onClick}
      sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.5 }}
    >
      {lines.map((line, i) => {
        const typed = line.text.slice(0, Math.max(0, limit - starts[i]));
        if (!typed && i > 0) return null;
        const ours =
          line.side !== 'left' &&
          (line.speaker === 'actor' || line.speaker === 'other');
        return (
          <Box
            component="li"
            key={i}
            data-side={ours ? 'right' : 'left'}
            sx={{
              display: 'flex',
              flexDirection: ours ? 'row-reverse' : 'row',
              alignItems: 'flex-end',
              gap: 1,
            }}
          >
            <Face line={line} />
            <Box
              sx={{
                maxWidth: '75%',
                px: 1.5,
                py: 1,
                borderRadius: 2,
                border: 1,
                borderColor: ours ? 'secondary.main' : 'divider',
                bgcolor: 'background.paper',
              }}
            >
              <Typography
                variant="caption"
                component="p"
                sx={{ fontWeight: 600, color: 'text.secondary', m: 0 }}
              >
                {line.name}
              </Typography>
              <Typography variant="story" component="p" sx={{ m: 0 }}>
                {typed}
              </Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
};

export default DialogueView;
