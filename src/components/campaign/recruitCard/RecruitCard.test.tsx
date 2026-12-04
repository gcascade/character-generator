import { eiraKragnir } from '@Test/stubs/Character.stubs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { vi } from 'vitest';
import RecruitCard from './RecruitCard';

describe('RecruitCard (spec 018 stage 4)', () => {
  it('introduces the newcomer and gives the two answers', async () => {
    const onChoose = vi.fn();
    render(
      <RecruitCard character={eiraKragnir} collection onChoose={onChoose} />,
    );
    expect(
      screen.getByRole('heading', { name: 'A newcomer' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Eira')).toBeInTheDocument();
    expect(screen.getByText(/Neutral Evil/)).toBeInTheDocument();
    expect(screen.getByText('From My collection')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Welcome Eira' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Go on without Eira' }),
    );
    expect(onChoose.mock.calls).toEqual([[0], [1]]);
  });

  it('says nothing about My collection for a stranger', () => {
    render(<RecruitCard character={eiraKragnir} onChoose={() => {}} />);
    expect(screen.queryByText('From My collection')).not.toBeInTheDocument();
  });
});
