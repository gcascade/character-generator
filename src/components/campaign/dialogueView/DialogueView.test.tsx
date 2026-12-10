import { render, screen } from '@testing-library/react';
import React from 'react';
import { eiraKragnir } from '../../../../test/stubs/Character.stubs';
import { brennaThistledown } from '../../../../test/stubs/Npc.stubs';
import DialogueView, { type SpokenLine } from './DialogueView';

const lines: SpokenLine[] = [
  {
    speaker: 'npc',
    name: 'Brenna',
    text: '« Mangez d’abord. »',
    npc: brennaThistledown,
  },
  {
    speaker: 'actor',
    name: 'Eira',
    text: '« Ils demandent où nous dormons ? »',
    member: 'm1',
    character: eiraKragnir,
  },
  { speaker: 'lieutenant', name: 'Pell Ashgrove', text: '“Sit.”' },
];

describe('DialogueView (spec 020 stage 4)', () => {
  it('names each speaker, the people met on the left and the company on the right', () => {
    render(<DialogueView lines={lines} />);
    expect(screen.getByText('Brenna')).toBeInTheDocument();
    expect(screen.getByText('Eira')).toBeInTheDocument();
    const sides = screen
      .getAllByRole('listitem')
      .map((li) => li.getAttribute('data-side'));
    expect(sides).toEqual(['left', 'right', 'left']);
  });

  it('keeps the French quotes with their narrow spaces', () => {
    render(<DialogueView lines={lines} />);
    expect(screen.getByText('« Mangez d’abord. »')).toBeInTheDocument();
  });

  it('shows an initial for a speaker without a portrait or an emblem', () => {
    render(<DialogueView lines={lines} />);
    expect(screen.getByText('P')).toBeInTheDocument();
  });

  it('types the lines in order', () => {
    render(<DialogueView lines={lines} shown={5} />);
    expect(screen.queryByText('Eira')).not.toBeInTheDocument();
  });
});
