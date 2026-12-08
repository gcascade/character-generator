import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import CampaignRecord from './CampaignRecord';

describe('CampaignRecord (spec 018 stage 5)', () => {
  it('shows arcs, titles, scars and where the character fell', async () => {
    render(
      <CampaignRecord
        record={{
          arcs: 5,
          won: 2,
          titles: ['bane:villain-lantern-widow', 'veteran'],
          scars: ['leg', 'head'],
          fell: {
            name: 'The Ashen Road',
            goalId: 'goal-x',
            place: { kind: 'forest', name: 1 },
          },
        }}
      />,
    );
    expect(screen.getByText('Arcs: 5, won: 2')).toBeInTheDocument();
    expect(screen.getByText(/Vessaline Crowe/)).toBeInTheDocument();
    await userEvent.hover(screen.getByText('Veteran of five roads'));
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Lived through five arcs',
    );
    expect(
      screen.getByText('Scars: wounded leg, head wound'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Fell in The Ashen Road, at the Hollowbark Forest'),
    ).toBeInTheDocument();
  });

  it('shows nothing for a character who never lived an arc', () => {
    const { container } = render(
      <CampaignRecord record={{ arcs: 0, won: 0, titles: [], scars: [] }} />,
    );
    expect(container).toBeEmptyDOMElement();
    render(<CampaignRecord />);
  });
});
