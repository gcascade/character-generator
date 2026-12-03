import { render, screen, within } from '@testing-library/react';
import React from 'react';
import CardGrid from './CardGrid';

describe('CardGrid', () => {
  it('puts each card in a list item', () => {
    render(
      <CardGrid label="Cards">
        <article>One</article>
        <article>Two</article>
      </CardGrid>,
    );
    const list = screen.getByRole('list', { name: 'Cards' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getByText('Two')).toBeInTheDocument();
  });
});
