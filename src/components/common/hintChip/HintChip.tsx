import { Chip, type ChipProps, Tooltip } from '@mui/material';
import React, { FC } from 'react';

type HintChipProps = {
  label: string;
  hint: string;
  color?: ChipProps['color'];
  icon?: ChipProps['icon'];
  variant?: ChipProps['variant'];
};

/** A small chip that explains itself on hover, focus or tap. */
const HintChip: FC<HintChipProps> = ({ label, hint, color, icon, variant }) => (
  <Tooltip title={hint} enterTouchDelay={0} arrow>
    <Chip
      size="small"
      label={label}
      tabIndex={0}
      aria-description={hint}
      {...(color && { color })}
      {...(icon && { icon })}
      {...(variant && { variant })}
    />
  </Tooltip>
);

export default HintChip;
