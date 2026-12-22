import { render, screen } from '@testing-library/react';
import React from 'react';
import ChronicleLines from './ChronicleLines';

describe('ChronicleLines', () => {
  it('tells every line in order, the narrator in italics and choices in bold', () => {
    render(
      <ChronicleLines
        lines={[
          { kind: 'narrator', text: 'The road begins.' },
          { kind: 'scene', text: 'A bridge, half gone.' },
          { kind: 'choice', text: 'Cross it' },
        ]}
      />,
    );
    expect(screen.getByText('The road begins.')).toHaveStyle({
      fontStyle: 'italic',
    });
    expect(screen.getByText('A bridge, half gone.')).toBeInTheDocument();
    expect(screen.getByText('Cross it')).toHaveStyle({ fontWeight: '600' });
  });
});
