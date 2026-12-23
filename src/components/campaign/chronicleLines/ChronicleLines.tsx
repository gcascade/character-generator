import { Typography } from '@mui/material';
import React, { FC } from 'react';
import type { ChronicleLine } from '../../../content/campaignChronicle';

/** Lines of a chronicle, read on a page: acts and choices stand out, the narrator speaks in italics. */
const ChronicleLines: FC<{ lines: ChronicleLine[] }> = ({ lines }) =>
  lines.map((line, i) => (
    <Typography
      key={i}
      variant={line.kind === 'choice' ? 'body2' : 'body1'}
      sx={{
        maxWidth: '72ch',
        whiteSpace: 'pre-line',
        fontWeight: line.kind === 'choice' || line.kind === 'act' ? 600 : 400,
        fontStyle: line.kind === 'narrator' ? 'italic' : 'normal',
        color: line.kind === 'narrator' ? 'text.secondary' : 'text.primary',
      }}
    >
      {line.text}
    </Typography>
  ));

export default ChronicleLines;
