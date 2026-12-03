import { Box } from '@mui/material';
import React, { FC, ReactNode } from 'react';

type CardGridProps = { children: ReactNode; label?: string };

/**
 * The grid shared by the tabs of the collection page: same columns, gaps and
 * width everywhere, so switching tabs never shifts the cards.
 */
const CardGrid: FC<CardGridProps> = ({ children, label }) => (
  <Box
    component="ul"
    aria-label={label}
    sx={{
      listStyle: 'none',
      p: 0,
      m: 0,
      mx: 'auto',
      mt: 3,
      maxWidth: 1400,
      display: 'grid',
      gridTemplateColumns: {
        xs: 'minmax(0, 1fr)',
        sm: 'repeat(2, minmax(0, 1fr))',
        lg: 'repeat(3, minmax(0, 1fr))',
        xl: 'repeat(4, minmax(0, 1fr))',
      },
      gap: 2.5,
      '& > li': { display: 'flex', flexDirection: 'column', minWidth: 0 },
      '& > li > *': { flexGrow: 1 },
    }}
  >
    {React.Children.map(children, (child) => (
      <li>{child}</li>
    ))}
  </Box>
);

export default CardGrid;
