import { introStubs } from '@Test/stubs/Campaign.stubs';
import { render, screen } from '@testing-library/react';
import React from 'react';
import IntroCard from './IntroCard';

describe('IntroCard (spec 024 stage 2)', () => {
  const intros = introStubs();

  it('introduces the adversary in words: name, epithet, look, what is known and said', () => {
    const { villain } = intros;
    render(<IntroCard intro={villain} />);
    expect(
      screen.getByRole('heading', { name: villain.name }),
    ).toBeInTheDocument();
    expect(screen.getByText('The adversary')).toBeInTheDocument();
    expect(screen.getByText(villain.title)).toBeInTheDocument();
    expect(screen.getByText(villain.look)).toBeInTheDocument();
    expect(screen.getByText(villain.known)).toBeInTheDocument();
    expect(
      screen.getByText(`Word has it: ${villain.rumoured}`),
    ).toBeInTheDocument();
    expect(screen.queryByText(/\d/)).not.toBeInTheDocument();
  });

  it('shows a side character with their role and portrait, the picture being decorative', () => {
    const { cast, npc } = intros;
    const { container } = render(<IntroCard intro={cast} npc={npc} />);
    expect(screen.getByText('Merchant')).toBeInTheDocument();
    expect(screen.getByText('Met on the road')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: cast.name })).toHaveAttribute(
      'data-intro',
      'cast',
    );
    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('names a lieutenant as the adversary’s', () => {
    render(<IntroCard intro={intros.lieutenant} />);
    expect(screen.getByText("In the adversary's service")).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: intros.lieutenant.name }),
    ).toBeInTheDocument();
  });
});
