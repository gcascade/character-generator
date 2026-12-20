import { createSvgIcon } from '@mui/material';
import React from 'react';

const circle = (r: number) =>
  `M${12 - r} 12a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/** A wax seal with a knot pressed in it: the mark left by whoever stands behind the adversaries. */
const SealIcon = createSvgIcon(
  <path
    fillRule="evenodd"
    d={`M12 2L14.66 3.82L17.88 3.91L18.96 6.95L21.51 8.91L20.6 12L21.51 15.09L18.96 17.05L17.88 20.09L14.66 20.18L12 22L9.34 20.18L6.12 20.09L5.04 17.05L2.49 15.09L3.4 12L2.49 8.91L5.04 6.95L6.12 3.91L9.34 3.82Z${circle(6.6)}${circle(5.4)}${circle(2.6)}${circle(1.4)}`}
  />,
  'Seal',
);

export default SealIcon;
